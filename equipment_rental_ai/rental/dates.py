"""Date & duration understanding for rental queries (pure Python, no external libs)."""
import re
from datetime import date, timedelta

_MN = ["january", "february", "march", "april", "may", "june", "july",
       "august", "september", "october", "november", "december"]
MONTHS = {}
for _i, _n in enumerate(_MN, 1):
    MONTHS[_n] = _i
    MONTHS[_n[:3]] = _i
MONTHS["sept"] = 9
MON = "(?:" + "|".join(sorted(MONTHS, key=len, reverse=True)) + ")"
WEEKDAYS = {"monday": 0, "tuesday": 1, "wednesday": 2, "thursday": 3,
            "friday": 4, "saturday": 5, "sunday": 6}
NUM_WORDS = {"one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
             "seven": 7, "eight": 8, "nine": 9, "ten": 10}
ORD = r"(?:st|nd|rd|th)?"
SEP = r"(?:to|-|–|till|until|through|thru)"


def _resolve(month, day, today, year=None):
    """Build a date; if year is missing choose the next occurrence (not in the past)."""
    try:
        d = date(year or today.year, month, day)
        if year is None and d < today:
            d = date(today.year + 1, month, day)
        return d
    except ValueError:
        return None


def parse_duration(text):
    t = text.lower()
    words = "|".join(NUM_WORDS)
    m = re.search(rf"\b(\d{{1,2}}|{words})[\s-]*(days?|nights?|weeks?|naal|naatkal|days\s*ku|day\s*ku)\b", t)
    if m:
        n = int(m.group(1)) if m.group(1).isdigit() else NUM_WORDS[m.group(1)]
        return n * (7 if m.group(2).startswith("week") else 1)
    if re.search(r"\b(?:a\s+week|oru\s+vaaram|one\s+week)\b", t):
        return 7
    if re.search(r"\b(?:oru|1)\s*naal\b", t):
        return 1
    if re.search(r"\b(?:rendu|2)\s*naal\b", t):
        return 2
    if re.search(r"\b(?:moonu|3)\s*naal\b", t):
        return 3
    return None


def parse_dates(text, today=None):
    """Return {'start': date|None, 'end': date|None, 'days': int|None}."""
    today = today or date.today()
    t = " " + text.lower() + " "
    found = []

    def take(rx, fn):
        nonlocal t
        for m in list(re.finditer(rx, t)):
            ds = fn(m)
            if ds and all(ds):
                found.extend((m.start(), d) for d in ds)
                t = t[:m.start()] + " " * (m.end() - m.start()) + t[m.end():]

    nxt = lambda wd, force: today + timedelta(days=((wd - today.weekday()) % 7) or (7 if force else 0))
    take(rf"\b({MON})\.?\s+(\d{{1,2}}){ORD}\s*{SEP}\s*(\d{{1,2}}){ORD}\b(?!\s*{MON})",
         lambda m: [_resolve(MONTHS[m[1]], int(m[2]), today), _resolve(MONTHS[m[1]], int(m[3]), today)])
    take(rf"\b(\d{{1,2}}){ORD}\s*{SEP}\s*(\d{{1,2}}){ORD}\s+(?:of\s+)?({MON})\b",
         lambda m: [_resolve(MONTHS[m[3]], int(m[1]), today), _resolve(MONTHS[m[3]], int(m[2]), today)])
    take(r"\b(\d{4})-(\d{2})-(\d{2})\b",
         lambda m: [_resolve(int(m[2]), int(m[3]), today, int(m[1]))])
    take(rf"\b({MON})\.?\s+(\d{{1,2}}){ORD}(?:,?\s+(\d{{4}}))?\b",
         lambda m: [_resolve(MONTHS[m[1]], int(m[2]), today, int(m[3]) if m[3] else None)])
    take(rf"\b(\d{{1,2}}){ORD}\s+(?:of\s+)?({MON})\b(?:,?\s+(\d{{4}}))?",
         lambda m: [_resolve(MONTHS[m[2]], int(m[1]), today, int(m[3]) if m[3] else None)])
    take(r"\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?\b(?!\s*(?:days?|weeks?|gb|tb|hours?))",
         lambda m: [_resolve(int(m[2]), int(m[1]), today,
                             (int(m[3]) + 2000 if m[3] and len(m[3]) == 2 else int(m[3])) if m[3] else None)])
    take(r"\b(?:day after tomorrow|marunaal|maru\s*naal)\b", lambda m: [today + timedelta(days=2)])
    take(r"\b(?:tomorrow|naalaikku|naalai|நாளை)\b", lambda m: [today + timedelta(days=1)])
    take(r"\b(?:today|tonight|iniku|inraiku|இன்று)\b", lambda m: [today])
    take(r"\b(?:this\s+|coming\s+|vara\s+|indha\s+)?weekend\b",
         lambda m: [nxt(5, False), nxt(5, False) + timedelta(days=1)])
    take(rf"\b(?:(next|this|coming)\s+)?({'|'.join(WEEKDAYS)})\b",
         lambda m: [nxt(WEEKDAYS[m[2]], m[1] != "this")])

    dates = [d for _, d in sorted(found, key=lambda x: x[0])]
    dur = parse_duration(text)
    start = end = days = None
    if len(dates) >= 2:
        start, end = dates[0], dates[1]
        if end < start:
            start, end = end, start
        days = (end - start).days + 1
    elif len(dates) == 1:
        start = dates[0]
        if dur:
            end, days = start + timedelta(days=dur - 1), dur
    else:
        days = dur
    return {"start": start, "end": end, "days": days}
