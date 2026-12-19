"""Rule-based NLP pipeline:  text -> normalise -> entity extraction -> intent detection.

Supports English + Tamil / Tanglish. Everything is regex/keyword based so it
runs offline with zero dependencies.
"""
import re
from .dates import parse_dates

EMAIL_RE = re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+")
PHONE_RE = re.compile(r"(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}(?!\d)")
BOOKING_RE = re.compile(r"\bBK-?(\d{6})\b", re.I)


def _term_rx(terms):
    """Latin terms need word boundaries (+ optional plural s); Tamil terms are substring matched."""
    parts = []
    for t in terms:
        if any(ord(c) > 127 for c in t):
            parts.append(re.escape(t))
        else:
            parts.append(rf"(?<![a-z0-9]){re.escape(t)}s?(?![a-z0-9])")
    return re.compile("|".join(parts), re.I)


CATEGORY_TERMS = {
    "laptop": ["laptop", "notebook", "macbook", "ultrabook", "lappy", "thinkpad", "computer", "கணினி", "லேப்டாப்", "மடிக்கணினி"],
    "smartphone": ["smartphone", "phone", "mobile", "iphone", "android", "cellphone", "ipad", "tablet", "tab", "மொபைல்", "போன்", "கைபேசி", "ஐபேட்"],
    "headphones": ["headphone", "earphone", "earbud", "headset", "airpod", "ஹெட்போன்"],
    "camera": ["camera", "dslr", "mirrorless", "gopro", "drone", "gimbal", "insta360", "action cam", "கேமரா", "டிரோன்", "ட்ரோன்", "கெமரா"],
    "gaming": ["console", "ps5", "playstation", "xbox", "nintendo", "switch", "steam deck", "rog ally",
               "gaming device", "vr headset", "vr", "psvr", "vision pro", "கேமிங்", "வீடியோ கேம்"],
    "projector": ["projector", "beamer", "screen", "ப்ரொஜெக்டர்", "திரையரங்கம்", "புரொஜக்டர்"],
    "audio": ["speaker", "microphone", "mic", "soundbar", "studio light", "light", "ஸ்பீக்கர்", "மைக்", "ஒலிவாங்கி", "ஒலிபெருக்கி"],
}
CATEGORY_RX = {k: _term_rx(v) for k, v in CATEGORY_TERMS.items()}

BRAND_ALIASES = {
    "apple": ["iphone", "macbook", "airpods", "mac", "ipad", "vision pro"], "sony": ["ps5", "playstation", "fx3", "a7"],
    "microsoft": ["xbox"], "google": ["pixel"], "samsung": ["galaxy"],
    "meta": ["quest", "oculus"], "valve": ["steam deck"], "nintendo": ["switch"],
    "gopro": ["hero"], "blue": ["yeti"], "canon": ["eos", "rebel", "powershot"],
    "dji": ["mavic", "mini", "drone", "mic", "rs", "ronin", "osmo"],
    "insta360": ["x4", "action cam", "360"],
    "shure": ["sm7b", "sm58"],
    "rode": ["wireless pro", "wireless go"],
    "godox": ["sl60", "studio light"],
    "benq": ["tk700"], "xgimi": ["horizon"],
    "bose": ["quietcomfort"], "sennheiser": ["mkh"],
    "asus": ["rog", "zephyrus", "ally"],
    "lenovo": ["thinkpad", "legion"],
}

USE_CASES = {
    "coding": r"coding|programming|developer|development|code|software",
    "gaming": r"gaming|games?|gamer|esports",
    "editing": r"editing|rendering|premiere|photoshop|graphic design",
    "photography": r"photograph(?:y|er)|photos?|portrait|shoot(?:ing)?|wedding",
    "vlog": r"vlog(?:ging)?|youtube|content creation|reels?|instagram",
    "video": r"videos?|filming|filmmaking|shoot(?:ing)?",
    "travel": r"travel(?:l?ing)?|trip|vacation|holiday|trek(?:king)?|tour|portable|flight",
    "office": r"office|work from home|wfh|business|documents?",
    "student": r"students?|college|school|study|assignments?|exams?",
    "presentation": r"presentations?|seminar|conference|lecture|classroom|training",
    "movie": r"movies?|home theat(?:er|re)|film night|netflix",
    "party": r"party|parties|celebration|birthday|dj",
    "events": r"events?|concert|stage|live show|fest",
    "podcast": r"podcasts?|recording|streaming|voice ?over|interview",
    "music": r"music|songs?|listening",
    "calls": r"calls?|zoom|online meetings?|webinar",
}
USE_CASE_RX = {k: re.compile(rf"(?<![a-z]){v}(?![a-z])") for k, v in USE_CASES.items()}

SPEC_TERMS = {
    "4k": (r"\b4k\b", ["4k"]), "8k": (r"\b8k\b", ["8k"]), "oled": (r"\boled\b", ["oled"]),
    "rtx": (r"\brtx\b", ["rtx"]), "noise cancelling": (r"noise[- ]cancel\w*|\banc\b", ["noise cancelling"]),
    "wireless": (r"\bwireless\b", ["wireless", "bluetooth"]), "bluetooth": (r"\bbluetooth\b", ["bluetooth"]),
    "full frame": (r"full[- ]frame", ["full-frame"]), "mirrorless": (r"\bmirrorless\b", ["mirrorless"]),
    "dslr": (r"\bdslr\b", ["dslr"]), "hdmi": (r"\bhdmi\b", ["hdmi"]), "xlr": (r"\bxlr\b", ["xlr"]),
    "usb": (r"\busb\b", ["usb"]),
}

_CUR = r"(?<![a-z])(?:₹|rs\.?|inr|rupees?)"
_NUM = r"(\d[\d,]*(?:\.\d+)?)\s*(k)?"
_KW = r"(?:under|below|less than|within|upto|up to|max(?:imum)?|budget(?: of| is)?|around|about|at most|not more than|<=?)"
_NEG = r"(?!\s*(?:days?|weeks?|nights?|gb|tb|hours?|hrs?|mp|inch|kg|units?|pcs))"
BUDGET_RX = [
    re.compile(rf"{_KW}\s*(?:{_CUR})?\s*{_NUM}{_NEG}", re.I),
    re.compile(rf"{_CUR}\s*{_NUM}", re.I),
    re.compile(rf"(?<![\d.,]){_NUM}\s*{_CUR}(?![a-z])", re.I),
    re.compile(rf"(?<![\d.,]){_NUM}\s*(?:/\s*day|per\s*day|a\s*day|daily)", re.I),
]

_R = lambda p: re.compile(p, re.I)
INTENT_RULES = {
    "reset": [(_R(r"\b(start over|reset|new search|restart|forget (?:it|that)|clear)\b"), 3)],
    "cancel_booking": [
        (_R(r"\bcancel\b.*\b(?:booking|order|reservation|bk-?\d{6})\b"), 7),
        (_R(r"\b(cancel\s*pannanum|cancel\s*pannunga|order\s*cancel|cancel\s*panna|cancel\s*panlama)\b"), 5),
        (_R(r"\b(refund\s*varuma|kaasu\s*thirumba|money\s*return|refund\s*policy|payment\s*return)\b"), 5),
        (_R(r"ரத்து|பணம்\s*திரும்ப"), 5),
    ],
    "check_booking": [
        (_R(r"\b(my booking|booking status|check (?:my )?booking|track|my\s*orders?)\b"), 3),
        (_R(r"\b(naan\s*book\s*pannatha|booking\s*history|history\s*kaatu|my\s*bookings|booked\s*items)\b"), 4),
        (_R(r"முன்பதிவு\s*விவரம்|என்\s*முன்பதிவு"), 4),
        (BOOKING_RE, 3),
    ],
    "ask_offers": [
        (_R(r"\b(offers?|promo|promos|promotions?|coupons?|discounts?|deals?|vouchers?)\b"), 4),
        (_R(r"\b(offer\s*irukka|discount\s*kedaikuma|promo\s*code|any\s*offer|deals\s*irukka)\b"), 5),
        (_R(r"ஆஃபர்|தள்ளுபடி|டிஸ்கவுண்ட்"), 5),
    ],
    "greeting": [
        (_R(r"^\s*(?:hi+|hai+|hello+|hlo+|hey+|hola|vanakkam|வணக்கம்|good (?:morning|afternoon|evening)|gm|ga|ge|bro|machan|machi|namaste)(?:\s+(?:there|bot|assistant|bro|sir|mam|machi|machan|friend))?\W*$"), 3)
    ],
    "thanks": [
        (_R(r"^\s*(?:thanks?|thank\s*you|thx|tysm|nandri|romba\s*nandri|super|awesome|nice|great|நன்றி|ரொம்ப\s*நன்றி)(?:\s+(?:so\s+much|a\s+lot|bro|assistant|bot))?\W*$"), 4)
    ],
    "goodbye": [
        (_R(r"^\s*(?:bye+|goodbye|good\s*night|see\s*you|take\s*care|tata|poitu\s*varen|பை|போயிட்டு\s*வரேன்)(?:\s+(?:bro|bot|assistant))?\W*$"), 4)
    ],
    "smalltalk": [
        (_R(r"\b(how\s+are\s+you|how\s*r\s*u|how\s+do\s+you\s+do|epdi\s+iruka|epdi\s+irukeenga|eppadi\s+irukka|eppadi\s+irukeenga|what(?:'s|\s+is)\s+your\s+name|who\s+are\s+you|un\s+peyar\s+enna|nee\s+yaaru|are\s+you\s+(?:a\s+bot|ai|human|real)|good\s+night)\b"), 4),
        (_R(r"எப்படி\s*இருக்க|உன்\s*பெயர்\s*என்ன|நீ\s*யார்"), 4),
    ],
    "ask_faq": [
        (_R(r"\b(security\s*deposit|deposit|advance\s*panam|advance|token\s*amount)\b"), 4),
        (_R(r"\b(document|documents|id\s*proof|kyc|identity|verification|aadhar|aadhaar|pan\s*card|driving\s*licen[sc]e|passport)\b"), 4),
        (_R(r"\b(return\s*guarantee|theft|non\s*return|safe|100%\s*return|thiruttu|thiruda|safety|security\s*system)\b"), 4),
        (_R(r"\b(return\s*aaguma|return\s*panla\s*na|namburathu|epdi\s*namburathu|fraud|cheat|police|fir|agreement)\b"), 4),
        (_R(r"\b(delivery|deliver|shipping|pickup|pick\s*up|doorstep|courier|transport)\b"), 4),
        (_R(r"\b(damage|break|broken|scratch|repair|insurance|warranty|liquid\s*spill)\b"), 4),
        (_R(r"\b(payment|upi|gpay|phonepe|paytm|cash\s*on\s*delivery|cod|credit\s*card|debit\s*card)\b"), 4),
        (_R(r"\b(how\s+to\s+book|booking\s+process|steps\s+to\s+rent|rental\s+process|epdi\s*book\s*panrathu|epdi\s*rent)\b"), 4),
        (_R(r"\b(cancellation\s*policy|refund\s*policy|refund\s*kedaikuma|cancel\s*panlama)\b"), 4),
        (_R(r"\b(extend|extension|duration|min\s*days|max\s*days|how\s*many\s*days|dates\s*extend|late\s*fee|penalty|fine|how\s+to\s+return|return\s*process)\b"), 4),
        (_R(r"\b(contact|support|phone\s*number|email|call|helpdesk|office|store\s*location|address|chennai|bengaluru|bangalore|hyderabad|mumbai|branch|location|timings?|working\s*hours|open)\b"), 4),
        (_R(r"\b(deposit\s*irukka|id\s*thevaya|documents\s*enna|enna\s*id|delivery\s*irukka|delivery\s*charge|enga\s*iruku|enga\s*irukku)\b"), 4),
    ],
    "ask_item": [
        (_R(r"\b(how\s+much\s+(?:is|does|for)|what\s+is\s+the\s+price|price\s+of|rate\s+of|cost\s+of|price|rate|cost)\b"), 3),
        (_R(r"\b(specs?\b|specifications?|features?|details\s+of|ram\s+of|display\s+of|about|explain)\b"), 3),
        (_R(r"\b(evlo|evalo|evalavu|rate\s*enna|price\s*enna|specs\s*enna|irukka|iruka|vila|vilai|rent\s*evlo|cost\s*evlo)\b"), 3),
        (_R(r"\b(is\s+(?:it|there)\s+available|do\s+you\s+have|in\s+stock|kedaikuma)\b"), 2),
        (_R(r"விலை|மதிப்பு|விவரங்கள்|இருக்கா"), 3),
    ],
    "manual_booking": [
        (_R(r"\b(manual\s*booking|manually|manual\s*ah|manual\s*form|wizard)\b"), 4),
        (_R(r"\b(manual\s*ah\s*book|manual\s*booking\s*pandrathu)\b"), 4),
    ],
    "help": [(_R(r"\b(help|what can you (?:do|rent)|how (?:do|does|to)|categories|what do you have)\b"), 2)],
    "compare": [(_R(r"\b(compare|comparison|versus|vs\.?|difference|which (?:is|one is) better)\b"), 3)],
    "select_option": [(_R(r"\b(i(?:'ll| will)? (?:take|choose|select|pick|go with)|select|choose|book (?:the|this|that|option))\b"), 2)],
    "confirm": [(_R(r"^\s*(?:yes|y|yeah|yep|yup|sure|ok(?:ay)?|confirm(?:ed)?|correct|go ahead|proceed|done|aama|aam|sari|seri|kandippa|ஆம்|சரி)\b"), 3)],
    "deny": [(_R(r"^\s*(?:no|nope|nah|cancel|stop|not now|illa|illai|vendam|venaam|இல்லை|வேண்டாம்)\b"), 3)],
    "book_equipment": [
        (_R(r"\b(book|reserve|rent|hire|borrow|lease)\b"), 2),
        (_R(r"\b(book\s*pannanum|book\s*pannunga|rent\s*kudunga|rent\s*edukanum|vaadagaiku\s*venum|vadagaiku\s*venum)\b"), 3.5),
        (_R(r"வாடகை|புக்|முன்பதிவு\s*செய்ய|\b(?:book\s*panna|rent\s*eduka|rent\s*panlama|vaadagai|vadagai)\b"), 2.5)
    ],
    "search_equipment": [
        (_R(r"\b(need|want|looking for|find|search|show|suggest|recommend|available|require|get me|any|list)\b"), 1.5),
        (_R(r"\b(eduka\s*poren|kedaikuma|paakanum|show\s*pannu|list\s*pannu)\b"), 2.5),
        (_R(r"வேண்டும்|வேணும்|தேவை|லிஸ்ட்|\b(?:venum|vendum|theva|thevai|kudunga|kudu|kaatu|sollu)\b"), 2.5)
    ],
}
PRIORITY = list(INTENT_RULES)


def _extract_budget(text):
    """Return (budget dict|None, text-with-budget-removed)."""
    for rx in BUDGET_RX:
        m = rx.search(text)
        if not m:
            continue
        amount = float(m.group(1).replace(",", "")) * (1000 if m.group(2) else 1)
        after, before = text[m.end():m.end() + 14].lower(), text[max(0, m.start() - 10):m.start()].lower()
        basis = "per_day"
        if re.match(r"\s*(?:total|in total|overall)", after) or "total" in before:
            basis = "total"
        return {"amount": int(amount), "basis": basis}, text[:m.start()] + " " + text[m.end():]
    return None, text


def extract_entities(text, brands=(), today=None):
    ent = {}
    work = text
    if (m := EMAIL_RE.search(work)):
        ent["email"] = m.group(0)
        work = work.replace(m.group(0), " ")
    if (m := BOOKING_RE.search(work)):
        ent["booking_id"] = "BK" + m.group(1)
        work = work.replace(m.group(0), " ")
    if (m := PHONE_RE.search(work)):
        ent["phone"] = re.sub(r"\D", "", m.group(0))[-10:]
        work = work.replace(m.group(0), " ")

    budget, work = _extract_budget(work)
    if budget:
        ent["budget"] = budget
    low = work.lower()

    # Category matching
    best = None
    for cat, rx in CATEGORY_RX.items():
        if (m := rx.search(low)) and (best is None or m.start() < best[0]):
            best = (m.start(), cat, m.group(0))
    if best:
        ent["category"] = best[1]
        if best[1] == "audio":
            ent["subtype"] = "microphone" if re.search(r"mic", best[2]) else "speaker"

    # Brands matching
    hits = []
    for b in brands:
        names = [b.lower()] + BRAND_ALIASES.get(b.lower(), [])
        for n in names:
            if (m := re.search(rf"(?<![a-z0-9]){re.escape(n)}(?![a-z0-9])", low)):
                hits.append((m.start(), b))
                break
    if hits:
        ent["brands"] = [b for _, b in sorted(hits)]

    uc = [k for k, rx in USE_CASE_RX.items() if rx.search(low)]
    if uc:
        ent["use_cases"] = uc
    if (m := re.search(r"(\d{1,3})\s*gb\s*(?:of\s*)?ram|ram\s*(?:of\s*)?(\d{1,3})\s*gb", low)):
        ent["min_ram"] = int(m.group(1) or m.group(2))
    terms = [k for k, (rx, _) in SPEC_TERMS.items() if re.search(rx, low)]
    if terms:
        ent["terms"] = terms

    d = parse_dates(work, today)
    if d["start"]:
        ent["start"] = d["start"].isoformat()
    if d["end"]:
        ent["end"] = d["end"].isoformat()
    if d["days"]:
        ent["days"] = d["days"]

    # "Show all" / "Available list" detection
    if re.search(r"\b(all|available\s*list|full\s*list|everything|list\s*all|show\s*all|ellam|ella|ellathaiyum|irukura\s*ellam)\b", low) or \
       any(t in low for t in ("எல்லா", "முழு", "அனைத்து")):
        ent["show_all"] = True

    # Option selection
    words = low.split()
    if (m := re.fullmatch(r"\s*(?:option\s*|number\s*|no\.?\s*|#\s*)?(\d)\s*[.!]?\s*", low)) or \
       (m := re.search(r"\b(?:option|number|choice|no\.|#)\s*(\d)\b", low)):
        ent["choice_index"] = int(m.group(1))
    elif (m := re.search(r"\b(first|1st|second|2nd|third|3rd|fourth|4th|fifth|5th)\b", low)) and \
            (len(words) <= 4 or re.search(r"\b(one|option|choice)\b", low)):
        ent["choice_index"] = {"first": 1, "1st": 1, "second": 2, "2nd": 2, "third": 3,
                               "3rd": 3, "fourth": 4, "4th": 4, "fifth": 5, "5th": 5}[m.group(1)]
    if re.search(r"\b(cheapest|cheaper|lowest (?:price|cost)|least expensive|budget[- ]friendly|affordable)\b", low):
        ent["prefer"] = "cheapest"
    elif re.search(r"\b(best|top[- ]rated|highest rated|premium|most powerful|recommended)\b", low):
        ent["prefer"] = "best"
    if re.search(r"\?|^(?:what|how|why|when|where|which|can|could|is|are|do|does|tell\s+me|explain|describe|show\s+me|evlo|evalo|enna|epdi|irukka|iruka)\b", low.strip()) or \
       any(t in low for t in ("என்ன", "எப்படி", "எவ்வளவு", "எங்க", "இருக்கா")):
        ent["is_question"] = True
    return ent


def detect_intent(text, ent):
    low = text.strip()
    scores = {k: 0.0 for k in INTENT_RULES}
    for intent, rules in INTENT_RULES.items():
        for rx, w in rules:
            if rx.search(low):
                scores[intent] += w
    if "choice_index" in ent:
        scores["select_option"] += 3
    if any(k in ent for k in ("category", "brands", "budget", "use_cases")):
        scores["search_equipment"] += 1
    ranked = sorted(PRIORITY, key=lambda k: (-scores[k], PRIORITY.index(k)))
    top, second = ranked[0], ranked[1]
    if scores[top] == 0:
        if any(k in ent for k in ("start", "end", "days")):
            return "provide_dates", 0.7, scores
        if any(k in ent for k in ("email", "phone")):
            return "provide_details", 0.7, scores
        return "fallback", 0.3, scores
    conf = round(scores[top] / (scores[top] + scores[second] + 0.5), 2)
    if top in ("search_equipment", "book_equipment"):
        top = "book_equipment" if scores["book_equipment"] > scores["search_equipment"] else "search_equipment"
    return top, conf, scores


def detect_language(text):
    """Detect whether user text is in Tamil script (ta), Tanglish (tanglish), or English (en)."""
    if re.search(r"[\u0B80-\u0BFF]", text):
        return "ta"
    low = text.lower()
    tanglish_markers = {
        "vanakkam", "nandri", "venum", "venuma", "iruka", "irukka", "irukku", "iruku", "kedaikuma", "kedakuma",
        "panrathu", "pandrathu", "panna", "pannu", "pannanum", "pannunga", "panni",
        "sollu", "sollunga", "evlo", "evalo", "evalavu", "enna", "epdi", "eppadi", "eppo", "enga",
        "yaaru", "yaru", "ethu", "edhu", "romba", "kudukka", "eduka", "kudu", "vachuko",
        "nalla", "kudunga", "illana", "keta", "ketaalum", "ketalum", "varanum", "neraiya", "parunga",
        "vaadagai", "vaadagaiku", "vadagaiku", "thanglish", "varuma", "varum", "pesunalum",
        "keka", "matingala", "aprom", "podu", "ethula", "vila", "vilai", "kaatu", "kaattu",
        "ellam", "ella", "ellathaiyum", "oru", "rendu", "moonu", "naal", "naatkal", "vaaram",
        "iniku", "naalai", "naalaikku", "sari", "seri", "aama", "illa", "illai", "vendam",
        "theriyuma", "mudiyuma", "theriyala", "puriyala", "machi", "machan", "poitu", "varen"
    }
    words = set(re.findall(r"[a-z]+", low))
    if words & tanglish_markers:
        return "tanglish"
    return "en"


def parse(text, brands=(), today=None):
    """Full NLP pipeline result (JSON-serialisable)."""
    ent = extract_entities(text, brands, today)
    intent, conf, scores = detect_intent(text, ent)
    lang = detect_language(text)
    return {"text": text, "intent": intent, "confidence": conf, "language": lang,
            "scores": {k: v for k, v in scores.items() if v}, "entities": ent}

