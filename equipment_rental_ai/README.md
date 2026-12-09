# AI-Powered Multi-Equipment Rental and Booking Assistant
*(Conversational AI Agent for Equipment Search, Recommendation and Booking)*

Python + Flask + SQLite. One app, **two ways to book**:

1. **AI Chatbot** – natural language → intent + entity extraction → search → availability → recommendation → comparison → booking.
2. **Manual UI** – Category → Equipment → Date → Duration → User details → Book.

Categories: 💻 Laptops · 📱 Smartphones · 🎧 Headphones · 📷 Cameras · 🎮 Gaming · 📽️ Projectors · 🎤 Speakers/Mics (40 sample items in `data/equipment.json`).

## Quick start
```bash
python -m venv venv && source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py            # open http://127.0.0.1:5000
python cli.py            # or chat in the terminal (prints NLP output per message)
python -m unittest discover -s tests
```

## AI / NLP pipeline (`rental/nlp.py`)
```
User query → normalise → Entity extraction → Intent detection → Search → Availability → Recommend → Compare → Booking
```
Example: *"I need a Canon camera from September 28 to October 2 under ₹2000/day"*

| Extracted | Value |
|---|---|
| Intent | `search_equipment` (0.83) |
| Category | camera |
| Brand | Canon |
| Dates | 2026-09-28 → 2026-10-02 (5 days) |
| Budget | ₹2000 per day |

Entities: category (+ mic/speaker subtype), brand (+aliases like *iPhone→Apple*, *PS5→Sony*), budget (per-day / total, `2k`, `₹`, `Rs`), dates
(`Sep 28 to Oct 2`, `28/09/2026`, `tomorrow`, `next friday`, `this weekend`, `for 3 days`, `2 weeks`), use-case (coding, gaming, photography, podcast…),
RAM (`16GB RAM`), feature keywords (4K, OLED, noise cancelling…), option choice (`2`, `second one`, `cheapest`), contact details (phone/email), booking IDs.
Intents: search/book, compare, select option, confirm, deny, reset, help, greeting, check/cancel booking.
Tamil / Tanglish words (லேப்டாப், வேணும், aama, sari…) are supported.

**Recommendation score** = rating + 3×use-case match + feature match + budget-fit/value. If nothing matches, filters are relaxed step by step
(RAM → budget → brand → features) and the bot tells the user. If everything is booked, it suggests the next free date.

## Chatbot dialogue flow (`rental/chatbot.py`)
`idle → awaiting_selection → awaiting_dates → awaiting_details → awaiting_confirm → booked`
Dates/duration given in the first sentence are reused, so the bot only asks what is missing.

## Project structure
```
app.py                 Flask routes (chat API, manual API, UI)
cli.py                 Terminal chatbot
rental/nlp.py          Intent detection + entity extraction
rental/dates.py        Date & duration parser (no external libs)
rental/recommender.py  Filtering, availability, ranking, relaxation
rental/chatbot.py      Dialogue manager (state machine)
rental/service.py      Booking rules/validation (shared by chat + manual)
rental/db.py           SQLite bookings, atomic double-booking protection
rental/catalog.py      Catalogue loader
data/equipment.json    Sample catalogue (regenerate: python tools/build_catalog.py)
templates/ static/     Web UI (AI Chat tab + Manual Booking wizard)
tests/                 Unit tests
```

## REST API
`POST /api/chat {session_id,message}` · `POST /api/nlp {text}` · `GET /api/categories` · `GET /api/equipment?category=&start=&end=`
· `GET /api/availability?item_id=&start=&days=` · `POST /api/book` · `GET /api/booking/<id>` · `POST /api/booking/<id>/cancel`

## Notes / extension ideas
* Availability = stock − overlapping confirmed bookings. Rental days are inclusive (Sep 28 → Oct 2 = 5 days, max 30).
* Prices/specs are sample data. Swap `nlp.py` for spaCy or an LLM (Claude API) for free-form understanding – the dialogue manager only needs `intent` + `entities`.
* Ideas: payments, user login, deposits, delivery slots, admin dashboard, email/SMS confirmation.
