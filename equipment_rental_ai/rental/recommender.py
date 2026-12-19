"""Search -> availability check -> rank -> recommend (with human-readable reasons)."""
import re
from datetime import date, timedelta
from .nlp import SPEC_TERMS


def inr(n):
    return f"₹{n:,.0f}"


def _first_int(s):
    m = re.search(r"\d+", s or "")
    return int(m.group(0)) if m else 0


class Recommender:
    def __init__(self, catalog):
        self.c = catalog

    # -- filtering ---------------------------------------------------------------
    def _filter(self, f, nd, start, end, check_avail=True):
        cap = None
        if f.get("budget"):
            b = f["budget"]
            cap = b["amount"] if b["basis"] == "per_day" else (b["amount"] / nd if nd else None)
        out = []
        for it in self.c.items:
            if it["category"] != f.get("category"):
                continue
            if f.get("subtype") and it["subtype"] != f["subtype"]:
                continue
            if f.get("brands") and it["brand"] not in f["brands"]:
                continue
            if cap is not None and it["price_per_day"] > cap:
                continue
            if f.get("min_ram") and _first_int(it["specs"].get("RAM") or it["specs"].get("RAM / Storage")) < f["min_ram"]:
                continue
            free = self.c.units_free(it, start, end) if check_avail else it["stock"]
            if check_avail and free <= 0:
                continue
            out.append((it, free))
        return out

    # -- scoring -----------------------------------------------------------------
    def _score(self, it, f, top_price):
        s, why = it["rating"], []
        uc = [u for u in f.get("use_cases", []) if u in it["tags"]]
        if uc:
            s += 3 * len(uc)
            why.append("great for " + ", ".join(uc))
        blob = (it["name"] + " " + " ".join(it["specs"].values())).lower()
        for term in f.get("terms", []):
            if any(n in blob for n in SPEC_TERMS[term][1]):
                s += 1.5
                why.append(f"has {term}")
        if f.get("budget"):
            why.append("within your budget")
            s += 0.5 * it["price_per_day"] / max(top_price, 1)  # spend budget on capability
        else:
            s -= it["price_per_day"] / max(top_price, 1)         # otherwise favour value
        if it["rating"] >= 4.6:
            why.append(f"top rated ({it['rating']}★)")
        return s, why

    def card(self, it, free, nd, why=None):
        d = {k: it[k] for k in ("id", "name", "brand", "category", "price_per_day", "rating", "tags", "specs")}
        d.update(image=it.get("image", ""), available=free, days=nd, total=it["price_per_day"] * nd if nd else None, reasons=why or [])
        return d

    # -- public API --------------------------------------------------------------
    def recommend(self, f, start=None, end=None, days=None, limit=3):
        nd = days or ((end - start).days + 1 if start and end else None)
        s_iso = start.isoformat() if start else None
        e_iso = end.isoformat() if end else None
        relax = [(None, None),
                 ("min_ram", "I couldn't find that RAM size, so I relaxed it."),
                 ("budget", "Nothing fits your budget exactly, so these are the closest options."),
                 ("brands", "I couldn't find that brand available, so I widened the search."),
                 ("terms", "No exact match for the requested features; showing the closest options.")]
        active, notes, cands = dict(f), [], []
        for key, note in relax:
            if key:
                if key not in active:
                    continue
                active.pop(key)
                notes.append(note)
            cands = self._filter(active, nd, s_iso, e_iso)
            if cands:
                break
        if not cands:
            existing = self._filter(f, nd, None, None, check_avail=False) or \
                       self._filter({k: v for k, v in f.items() if k in ("category", "subtype")}, nd, None, None, False)
            res = {"status": "unavailable" if existing and s_iso else "none", "items": [], "notes": notes}
            if res["status"] == "unavailable" and nd:
                it = existing[0][0]
                nxt = self.next_available(it, start, nd)
                if nxt:
                    res["suggestion"] = {"item": it["name"], "start": nxt.isoformat()}
            return res
        top_price = max(i["price_per_day"] for i, _ in cands)
        scored = []
        for it, free in cands:
            sc, why = self._score(it, active, top_price)
            scored.append((sc, it, free, why))
        if f.get("prefer") == "cheapest":
            scored.sort(key=lambda x: (x[1]["price_per_day"], -x[0]))
        else:
            scored.sort(key=lambda x: -x[0])
        actual_limit = None if f.get("show_all") else limit
        cards = [self.card(it, free, nd, why) for _, it, free, why in (scored if actual_limit is None else scored[:actual_limit])]
        return {"status": "ok", "items": cards, "notes": notes, "total_matches": len(cands)}

    def next_available(self, item, start, nd, horizon=30):
        for off in range(1, horizon + 1):
            s = start + timedelta(days=off)
            e = s + timedelta(days=nd - 1)
            if self.c.units_free(item, s.isoformat(), e.isoformat()) > 0:
                return s
        return None
