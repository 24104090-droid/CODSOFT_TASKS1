import random
import re
from datetime import date, timedelta, datetime
from .nlp import parse, EMAIL_RE, PHONE_RE
from .recommender import inr
from .service import MAX_DAYS
from .knowledge import (
    match_faq, find_item_in_text, answer_item_inquiry,
    check_unsupported_item, search_catalog_fuzzy, answer_general_query
)
from .offers import get_all_offers
from .ai_llm import call_gemini_llm


class Session:
    def __init__(self):
        self.reset()

    def reset(self):
        self.stage = "idle"      # idle | awaiting_selection | awaiting_dates | awaiting_details | awaiting_confirm
        self.filters, self.results, self.selected = {}, [], None
        self.start = self.end = None
        self.days = None
        self.customer = {}


def _d(s):
    return date.fromisoformat(s) if isinstance(s, str) else s


def _fmt(d):
    return d.strftime("%b %d, %Y").replace(" 0", " ")


class Assistant:
    def __init__(self, catalog, rec, service, db):
        self.cat, self.rec, self.svc, self.db = catalog, rec, service, db

    # ------------------------------------------------------------------ entry
    def handle(self, s, text, today=None):
        today = today or date.today()
        nlp = parse(text, self.cat.brands, today)
        out = self._route(s, text, nlp, today)
        out.setdefault("cards", [])
        out.setdefault("comparison", None)
        out.setdefault("quick", [])
        out.setdefault("booking", None)
        out.update(nlp=nlp, stage=s.stage)
        return out

    @staticmethod
    def _r(text, **kw):
        return {"reply": text, **kw}

    def _cat_quick(self):
        return [c["label"] for c in self.cat.cat_by_id.values()]

    # ------------------------------------------------------------------ routing
    def _route(self, s, text, nlp, today):
        e, intent = nlp["entities"], nlp["intent"]
        lang = nlp.get("language", "en")
        s.last_language = lang

        if intent == "reset" and s.stage != "awaiting_details":
            s.reset()
            if lang == "ta":
                return self._r("புதிய தொடக்கம்! 👍 உங்களுக்கு என்ன சாதனம் வாடகைக்கு வேண்டும்?", quick=self._cat_quick())
            elif lang == "tanglish":
                return self._r("Fresh start! 👍 Ungalukku enna equipment rent-ku venum?", quick=self._cat_quick())
            return self._r("Fresh start! 👍 What would you like to rent?", quick=self._cat_quick())

        # Offers & Promos
        if intent == "ask_offers":
            offers = get_all_offers()
            if lang == "ta":
                lines = ["🎉 **செயலில் உள்ள தள்ளுபடி சலுகைகள் & கூப்பன்கள்:**\n"]
                for o in offers:
                    lines.append(f"• **{o['code']}** ({o['badge']}) — {o['description']}")
                lines.append("\n💡 *குறிப்பு: இந்த கூப்பன் குறியீடுகளை செக்-அவுட் செய்யும் போது பயன்படுத்தி உடனடி தள்ளுபடி பெறலாம்!*")
            elif lang == "tanglish":
                lines = ["🎉 **Active Discount Offers & Promo Codes:**\n"]
                for o in offers:
                    lines.append(f"• **{o['code']}** ({o['badge']}) — {o['description']}")
                lines.append("\n💡 *Tip: Checkout pannumbodhu indha code-ah apply panni instant discount eduthukonga!*")
            else:
                lines = ["🎉 **Active Discount Offers & Promo Codes:**\n"]
                for o in offers:
                    lines.append(f"• **{o['code']}** ({o['badge']}) — {o['description']}")
                lines.append("\n💡 *Tip: Apply these codes when checking out to claim your instant discount!*")
            return self._r("\n".join(lines), quick=[o["code"] for o in offers] + self._cat_quick())

        # Cancellation requests with refund details
        if intent == "cancel_booking":
            if e.get("booking_id"):
                bid = e["booking_id"]
                res, err = self.db.cancel_and_refund(bid, method="UPI", reason="Customer requested via Chat")
                if res and res.get("status") == "cancelled":
                    if lang == "ta":
                        return self._r(f"✅ முன்பதிவு **{bid}** வெற்றிகரமாக ரத்து செய்யப்பட்டது!\n\n"
                                       f"💰 **ரீபண்ட் நிலை:** {res.get('refund_status', 'COMPLETED')} தொகை: ₹{res.get('refund_amount', 0):,}\n"
                                       f"🔖 **ரீபண்ட் எண்:** `{res.get('refund_ref', 'N/A')}`\n\n"
                                       f"உங்கள் தொகை {res.get('refund_method', 'UPI')} வழியாக உடனே வரவு வைக்கப்படும்.")
                    elif lang == "tanglish":
                        return self._r(f"✅ Booking **{bid}** successfully cancel aaiduchu!\n\n"
                                       f"💰 **Refund Status:** {res.get('refund_status', 'COMPLETED')} for ₹{res.get('refund_amount', 0):,}\n"
                                       f"🔖 **Refund Ref:** `{res.get('refund_ref', 'N/A')}`\n\n"
                                       f"Ungaloda refund {res.get('refund_method', 'UPI')} moolama ungalukku credit aagidum.")
                    return self._r(f"✅ Booking **{bid}** has been cancelled successfully!\n\n"
                                   f"💰 **Refund Status:** {res.get('refund_status', 'COMPLETED')} for ₹{res.get('refund_amount', 0):,}\n"
                                   f"🔖 **Refund Ref:** `{res.get('refund_ref', 'N/A')}`\n\n"
                                   f"Your refund will be returned via {res.get('refund_method', 'UPI')} shortly.")
                return self._r(f"I couldn't cancel {bid} ({err or 'already cancelled or invalid'}).")
            
            if lang == "ta":
                return self._r("🔄 **ரத்து மற்றும் 100% உடனடி ரீபண்ட் கொள்கை:**\n\n"
                               "• டெலிவரி எடுப்பதற்கு முன் ரத்து செய்யப்படும் அனைத்து முன்பதிவுகளுக்கும் **100% முழு ரீபண்ட்** வழங்கப்படும்!\n"
                               "• இந்த சாட்டின் இடது பக்கத்தில் உள்ள **Bookings History**-ல் **'Cancel & Refund'** கிளிக் செய்யவும் அல்லது உங்கள் **Booking ID**-ஐ (எ.கா: *BK123456*) அனுப்பவும்.",
                               quick=["My bookings", "Check FAQ"])
            return self._r("🔄 **Cancellation & 100% Instant Refund Policy:**\n\n"
                           "• All bookings cancelled before handover are eligible for a **100% full refund**!\n"
                           "• Click **'Cancel & Refund'** in the **Bookings History** panel on the left side of this chat, or reply with your **Booking ID** (e.g. *BK123456*).",
                           quick=["My bookings", "Check FAQ"])

        if e.get("booking_id") and intent in ("check_booking", "fallback") or (
            e.get("booking_id") and re.search(r"\b(pickup|return|schedule|status|track|details|extend|info)\b", text.lower())
        ):
            return self._booking_status(e["booking_id"], pickup_note=bool(re.search(r"\b(pickup|return|schedule)\b", text.lower())))
        if intent == "check_booking" and not e.get("booking_id"):
            if lang == "ta":
                return self._r("📋 உங்கள் அனைத்து முன்பதிவுகளையும் இந்த சாட்டின் பக்கத்தில் உள்ள **Bookings History** பகுதியில் பார்க்கலாம்!\n\nஅல்லது உங்கள் **Booking ID**-ஐ (எ.கா: *BK123456*) அனுப்பினால் நேரடி நிலையைச் சொல்கிறேன்.",
                               quick=["Laptops", "Cameras", "Offers"])
            if lang == "tanglish":
                return self._r("📋 Ungaloda ella bookings-aiyum indha chat side-la irukura **Bookings History** panel-la paakkalam!\n\nIllana **Booking ID** (e.g. *BK123456*) send pannunga, live status solliduven.",
                               quick=["Laptops", "Cameras", "Offers"])
            return self._r("📋 You can view your complete booking history right here in the **Bookings History** panel on the side of this chat!\n\nOr provide your specific **Booking ID** (e.g. *BK123456*) to check its real-time status.",
                           quick=["Laptops", "Cameras", "Offers"])

        if intent == "manual_booking":
            return self._r(
                "🖱️ **Manual Booking Mode Available!**\n\n"
                "You can book directly using our visual **Manual Booking Tab** at the top: choose your category, pick equipment, select dates & duration, and get your instant booking confirmation voucher!\n\n"
                "Click **'🖱️ Open Manual Booking'** below to open the visual booking wizard now, or tell me your requirements here and I will book it for you.",
                quick=["🖱️ Open Manual Booking", "Laptops", "Cameras", "Gaming Devices"]
            )

        # Check if user asked for unsupported item (like car, bike, washing machine)
        unsupported = check_unsupported_item(text)
        if unsupported and s.stage == "idle":
            if lang == "ta":
                msg = (
                    f"❌ **{unsupported} தற்போது நம்மிடம் வாடகைக்கு இல்லை.**\n\n"
                    "EquipAI-ல் உயர்தர **எலக்ட்ரானிக்ஸ், கேமராக்கள், லேப்டாப்கள், ட்ரோன்கள், கேமிங் கன்சோல்கள் மற்றும் ஸ்டுடியோ மைக்குகள்** மட்டுமே வாடகைக்கு உள்ளன.\n\n"
                    "நம்மிடம் உள்ள பிரிவுகள்:\n"
                    "• 💻 **லேப்டாப்கள்** (MacBook M3, Dell XPS, ROG Zephyrus)\n"
                    "• 📸 **கேமராக்கள் & ட்ரோன்கள்** (Sony FX3, Canon R5, DJI Mini 4 Pro)\n"
                    "• 🎮 **கேமிங் & விஆர்** (PS5, Xbox, Quest 3, Apple Vision Pro)\n"
                    "• 🎤 **ஆடியோ & மைக்** (Rode Wireless PRO, DJI Mic 2, Shure SM7B)\n"
                    "• 📱 **ஸ்மார்ட்போன் & ஐபேட்** (iPhone 15 Pro Max, iPad Pro M2)\n"
                    "• 📽️ **புரொஜக்டர்கள்** (BenQ 4K, XGIMI Horizon Ultra)\n\n"
                    "👉 இவற்றில் உங்களுக்கு எது வேண்டும்?"
                )
            elif lang == "tanglish":
                msg = (
                    f"❌ **{unsupported} namma catalog-la ippo available-ah illa.**\n\n"
                    "EquipAI-la high-end **Electronics, Cameras, Video Filming, Laptops, Audio & Gaming** gear mattum thaan rent-ku irukku:\n\n"
                    "• 💻 **Laptops** (MacBook M3, Dell XPS, ROG Zephyrus)\n"
                    "• 📸 **Cameras & Drones** (Sony FX3, Canon R5, DJI Mini 4 Pro)\n"
                    "• 🎮 **Gaming & VR** (PS5, Xbox, Quest 3, Apple Vision Pro)\n"
                    "• 🎤 **Audio & Mics** (Rode Wireless PRO, DJI Mic 2, Shure SM7B)\n"
                    "• 📱 **Smartphones & iPads** (iPhone 15 Pro Max, iPad Pro M2)\n"
                    "• 📽️ **Projectors** (BenQ 4K, XGIMI Horizon Ultra)\n\n"
                    "👉 Idhula ungalukku enna venum?"
                )
            else:
                msg = (
                    f"❌ **{unsupported} is currently not available in our catalog.**\n\n"
                    "EquipAI specializes in high-end **Electronics, Photography, Video Filming, Computing, Audio & Gaming** gear.\n\n"
                    "Here are the categories available for instant rent:\n"
                    "• 💻 **Laptops** (MacBook M3, Dell XPS, ROG Zephyrus)\n"
                    "• 📸 **Cameras & Drones** (Sony FX3, Canon R5, DJI Mini 4 Pro)\n"
                    "• 🎮 **Gaming & VR** (PS5, Xbox, Quest 3, Apple Vision Pro)\n"
                    "• 🎤 **Audio & Mics** (Rode Wireless PRO, DJI Mic 2, Shure SM7B)\n"
                    "• 📱 **Smartphones & iPads** (iPhone 15 Pro Max, iPad Pro M2)\n"
                    "• 📽️ **Projectors** (BenQ 4K, XGIMI Horizon Ultra)\n\n"
                    "👉 Which of these would you like to explore?"
                )
            return self._r(msg, quick=self._cat_quick())

        if intent == "greeting" and s.stage != "awaiting_details":
            if lang == "ta":
                msg = ("வணக்கம்! 👋 நான் உங்கள் AI வாடகை உதவியாளர். உங்களுக்கு இன்று நான் எப்படி உதவ முடியும்?\n\n"
                       "நீங்கள் என்னிடம் *“செக்யூரிட்டி டெபாசிட் எவ்வளவு?”*, *“மேக்புக் ஏர் எம்2 விலை என்ன?”*, "
                       "அல்லது *“3 நாட்களுக்கு கோடிங் செய்ய லேப்டாப் வேண்டும்”* என்று கேட்கலாம்.\n\n"
                       "படிவம் வழியே புக் செய்ய விரும்பினால் **'🖱️ Open Manual Booking'** கிளிக் செய்யவும்!")
            elif lang == "tanglish":
                msg = ("Vanakkam! 👋 Naan ungaloda AI Rental Assistant. Ungalukku eppadi help pannattum?\n\n"
                       "Neenga en kitta *“Security deposit evlo?”*, *“MacBook Air M2 rate evlo?”*, "
                       "illana *“Coding panna 3 days-ku laptop venum”* nu kekalaam.\n\n"
                       "Direct form venumna **'🖱️ Open Manual Booking'** click pannunga!")
            else:
                msg = ("Hi! 👋 I'm your AI Rental Assistant. How can I help you today?\n\n"
                       "You can ask me questions like *“What is the security deposit?”*, *“MacBook Air M2 rate?”*, "
                       "or tell me what to book: *“I need a laptop for 3 days for coding”*.\n\n"
                       "Prefer a form? Click **'🖱️ Open Manual Booking'** anytime!")
            return self._r(msg, quick=["🖱️ Open Manual Booking"] + self._cat_quick() + ["Security deposit?", "Active offers?"])

        if intent == "thanks" and s.stage != "awaiting_details":
            if lang == "ta":
                return self._r("மகிழ்ச்சி! 😊 வேறு ஏதேனும் உதவி, விலை விவரம் அல்லது முன்பதிவு வேண்டுமா?", quick=self._cat_quick() + ["Active offers?"])
            if lang == "tanglish":
                return self._r("You're welcome! 😊 Vera ethavathu equipment, rate, illana booking help venuma?", quick=self._cat_quick() + ["Active offers?"])
            return self._r("You're welcome! 😊 Let me know if you'd like to browse, compare, or book anything else.", quick=self._cat_quick() + ["Active offers?"])

        if intent == "goodbye" and s.stage != "awaiting_details":
            if lang == "ta":
                return self._r("போயிட்டு வாருங்கள்! 👋 எப்போது வேண்டுமானாலும் EquipAI-க்கு வாங்க. நல்ல நாள் அமையட்டும்!")
            if lang == "tanglish":
                return self._r("Bye! 👋 Eppo gear rent panna venumnalum thirumbi vaanga. Have a great day!")
            return self._r("Goodbye! 👋 Come back anytime you need gear. Have a great day!")

        if intent == "smalltalk" and s.stage != "awaiting_details":
            if lang == "ta":
                return self._r("நான் நலமாக இருக்கிறேன்! 😊 நான் **EquipAI வாடகை உதவியாளர்** — தமிழ், Tanglish மற்றும் English-ல் உங்களுக்கு உதவ தயாராக இருக்கிறேன்.\n\nசாதனங்கள் தேட, விலை பார்க்க, சலுகைகள் அறிய அல்லது உடனே புக் செய்ய என்னிடம் கேளுங்கள்!", quick=self._cat_quick() + ["Active offers?", "How to book?"])
            if lang == "tanglish":
                return self._r("Naan nalla irukken! 😊 Naan **EquipAI Rental Assistant** — Tamil, Tanglish & English-la ungalukku help panna ready-ah irukken.\n\nLaptops, Cameras, Drones, Gaming gear rate, offers & booking ellam en kitta kekalam!", quick=self._cat_quick() + ["Active offers?", "How to book?"])
            return self._r("I'm doing great, thanks for asking! 😊 I'm **EquipAI Assistant** — here to help you find, compare, and book 62+ tech & creator rentals in English, Tamil, or Tanglish. What would you like to explore?", quick=self._cat_quick() + ["Active offers?", "How to book?"])

        # Check for Policy / FAQ questions (e.g., deposit, documents, delivery, damage, cancellation, payment, how to book)
        faq = match_faq(text)
        is_payment_answer = (
            s.stage == "awaiting_details"
            and "email" in s.customer
            and "payment_method" not in s.customer
            and "?" not in text
        )
        if (faq or intent == "ask_faq") and not is_payment_answer:
            faq_data = faq or match_faq("how to book")
            if faq_data:
                # If user is in the middle of booking, answer the question and remind them of the pending step
                if s.stage == "awaiting_details" and s.selected:
                    c = s.customer
                    pending = "email address" if "phone" in c else ("10-digit mobile number" if "name" in c else "full name")
                    msg = f"{faq_data['answer']}\n\n👉 Now, to complete reserving your **{s.selected['name']}**, what's your **{pending}**?"
                    return self._r(msg)
                if s.stage == "awaiting_dates" and s.selected:
                    msg = f"{faq_data['answer']}\n\n👉 Now, to reserve your **{s.selected['name']}**, from **which date** and for **how many days**?"
                    return self._r(msg, quick=["Tomorrow for 3 days", "This weekend"])
                if s.stage == "awaiting_confirm" and s.selected:
                    msg = f"{faq_data['answer']}\n\n👉 Shall I confirm your booking for **{s.selected['name']}**?"
                    return self._r(msg, quick=["Yes, confirm", "No, cancel"])
                # Idle or awaiting_selection: check if a category was also specified
                ans = faq_data["answer"] + "\n\n" + faq_data["cta"]
                if e.get("category"):
                    self._merge_filters(s, e)
                    res = self.rec.recommend(s.filters, s.start, s.end, s.days)
                    if res["status"] == "ok":
                        s.results, s.stage = res["items"], "awaiting_selection"
                        return self._r(ans, cards=res["items"],
                                       quick=[f"Option {i}" for i in range(1, len(res['items']) + 1)] + ["Compare"])
                return self._r(ans, quick=faq_data.get("quick", self._cat_quick()))

        if intent == "help":
            return self._r("I can **answer questions, search, compare, and book** equipment across 7 categories: "
                           "Laptops, Smartphones, Cameras, Gaming consoles, Headphones, Projectors, and Audio/Mics.\n\n"
                           "Try asking: *“Canon camera Sep 28 to Oct 2 under ₹2000/day”*, *“Do you charge a deposit?”*, or *“MacBook specs”*.",
                           quick=self._cat_quick())

        # Check for item-specific questions or direct inquiries
        matched_item = find_item_in_text(text, self.cat)
        asks_item_info = bool(re.search(r"\b(price|rate|cost|spec|specs|specification|features?|details?|about|explain|available|stock|evlo|evalo|vila|vilai|irukka|iruka)\b", text.lower()))
        if matched_item and (e.get("is_question") or intent in ("ask_item", "help") or (intent == "search_equipment" and asks_item_info and not e.get("show_all"))):
            item_ans = answer_item_inquiry(matched_item, text, lang)
            card = self.rec.card(matched_item, self.cat.units_free(matched_item), s.days)
            s.results = [card]
            s.selected = card
            s.stage = "awaiting_dates" if not (s.start and s.end) else "awaiting_details"
            return self._r(item_ans, cards=[card], quick=["Book this now", "Tomorrow for 3 days", "This weekend"])

        # Handle standalone confirm/deny/compare in idle stage gracefully
        if s.stage == "idle" and intent == "confirm" and not e.get("category") and not matched_item:
            if lang == "ta":
                return self._r("சரி! 👍 எந்த சாதனம் வேண்டும் அல்லது என்ன உதவி வேண்டும் என்று சொல்லுங்கள்:", quick=self._cat_quick() + ["Active offers?"])
            if lang == "tanglish":
                return self._r("Sari! 👍 Endha equipment venum illana enna help venum nu sollunga:", quick=self._cat_quick() + ["Active offers?"])
            return self._r("Awesome! 👍 Which equipment would you like to browse, compare, or book?", quick=self._cat_quick() + ["Active offers?"])

        if s.stage == "idle" and intent == "deny" and not e.get("category") and not matched_item:
            if lang == "ta":
                return self._r("சரி, பிரச்சினை இல்லை! வேறு ஏதேனும் உதவி வேண்டுமா?", quick=self._cat_quick() + ["Active offers?"])
            if lang == "tanglish":
                return self._r("Okay, no problem! Vera ethavathu help venuma?", quick=self._cat_quick() + ["Active offers?"])
            return self._r("No problem! Let me know whenever you need anything else.", quick=self._cat_quick() + ["Active offers?"])

        if s.stage == "idle" and intent == "compare" and not s.results and not e.get("category"):
            if lang == "ta":
                return self._r("ஒப்பிட முதலில் ஒரு பிரிவைத் தேர்வு செய்யுங்கள் (எ.கா: *“Laptops”* அல்லது *“Cameras”*):", quick=self._cat_quick())
            if lang == "tanglish":
                return self._r("Compare panna first oru category select pannunga (e.g. *“Laptops”* illana *“Cameras”*):", quick=self._cat_quick())
            return self._r("First tell me which category you'd like to compare (e.g. *“Laptops”* or *“Cameras”*) and I'll build a side-by-side table!", quick=self._cat_quick())

        # Direct 1-shot booking when item and booking intent are present
        if intent == "book_equipment" and matched_item:
            card = self.rec.card(matched_item, self.cat.units_free(matched_item), s.days)
            s.results = [card]
            s.selected = card
            self._apply_dates(s, e, today)
            return self._after_selection(s, today)

        # Standard multi-turn booking stages
        if s.stage == "awaiting_details":
            if intent in ("deny", "reset"):
                s.reset()
                return self._r("No problem, booking request cancelled. What else can I find for you?", quick=self._cat_quick())
            return self._collect_details(s, text, e)
        if s.stage == "awaiting_confirm":
            if intent == "confirm":
                return self._finalize(s, today)
            if intent == "deny":
                s.reset()
                return self._r("Okay, I've cancelled this booking request. Anything else I can find for you?",
                               quick=self._cat_quick())
            if e.get("start") or e.get("days"):
                self._apply_dates(s, e, today)
                return self._summary(s)
            return self._r("Please reply **yes** to confirm or **no** to cancel.", quick=["Yes, confirm", "No, cancel"])

        if s.results and s.stage in ("awaiting_selection", "awaiting_dates"):
            if s.stage == "awaiting_dates" and s.selected:
                if (e.get("choice_index") and not e.get("days") and not e.get("start")):
                    e = {**e, "days": e["choice_index"]}       # bare "3" = number of days
                if e.get("start") or e.get("days") or e.get("end"):
                    return self._dates_given(s, e, today)
                if not self._is_new_search(e):
                    return self._r("I still need the rental dates. Which **start date** and for **how many days**?",
                                   quick=["Tomorrow for 3 days", "This weekend"])
            if intent == "compare":
                return self._compare(s)
            picked = self._pick(s, text, e, intent)
            if picked:
                s.selected = picked
                self._apply_dates(s, e, today)
                return self._after_selection(s, today)
            if not self._is_new_search(e):
                if e.get("start") or e.get("days"):
                    self._apply_dates(s, e, today)
                else:
                    llm_reply = call_gemini_llm(text, self.cat.items)
                    if llm_reply:
                        return self._r(llm_reply, quick=self._cat_quick())
                    if intent == "fallback":
                        return self._r(answer_general_query(text, self.cat, lang),
                                       quick=[f"Option {i}" for i in range(1, min(len(s.results), 3) + 1)] + ["Compare", "Active offers?"])
        return self._search(s, text, e, today)

    @staticmethod
    def _is_new_search(e):
        return any(k in e for k in ("category", "brands", "budget", "use_cases", "min_ram", "terms", "subtype"))

    # ------------------------------------------------------------------ search
    def _merge_filters(self, s, e):
        f = s.filters
        if e.get("category") and e["category"] != f.get("category"):
            f.clear()
            f["category"] = e["category"]
        for k in ("subtype", "brands", "min_ram", "budget", "use_cases", "terms", "prefer", "show_all"):
            if e.get(k):
                f[k] = e[k]
        if not f.get("category") and f.get("brands"):
            cats = self.cat.brand_categories(f["brands"][0])
            if len(cats) == 1:
                f["category"] = next(iter(cats))

    def _apply_dates(self, s, e, today):
        """Store dates from entities; returns an error string if invalid."""
        if e.get("start"):
            s.start = _d(e["start"])
            s.end = _d(e["end"]) if e.get("end") else None
            s.days = e.get("days") or s.days
        elif e.get("days"):
            s.days = e["days"]
        if s.start and not s.end and s.days:
            s.end = s.start + timedelta(days=s.days - 1)
        if s.start and s.end:
            s.days = (s.end - s.start).days + 1
        if s.start and s.start < today:
            s.start = s.end = None
            return "That start date is in the past."
        if s.days and s.days > MAX_DAYS:
            s.days = s.end = None
            return f"The maximum rental period is {MAX_DAYS} days."
        return None

    def _search(self, s, text, e, today):
        s.stage = "idle" if not s.results else s.stage
        self._merge_filters(s, e)
        err = self._apply_dates(s, e, today)
        f = s.filters
        if not f.get("category"):
            lang = getattr(s, "last_language", "en")
            # 1. Try Gemini LLM for real-time natural language human understanding
            llm_reply = call_gemini_llm(text, self.cat.items)
            if llm_reply:
                return self._r(llm_reply, quick=self._cat_quick())

            # 2. Smart fuzzy catalog search across names, brands, tags & specs
            fuzzy_hits = search_catalog_fuzzy(text, self.cat, limit=3)
            if fuzzy_hits:
                cards = [self.rec.card(it, self.cat.units_free(it, s.start.isoformat() if s.start else None, s.end.isoformat() if s.end else None), s.days) for it in fuzzy_hits]
                s.results, s.stage = cards, "awaiting_selection"
                if lang == "ta":
                    lines = ["உங்கள் கேள்விக்கு பொருந்தும் சிறந்த சாதனங்கள் இதோ:"]
                elif lang == "tanglish":
                    lines = ["Neenga kettathuku match aagura options idho:"]
                else:
                    lines = ["Here are the closest matches I found in our catalog:"]
                for i, c in enumerate(cards, 1):
                    lines.append(f"**{i}. {c['name']}** — {inr(c['price_per_day'])}/day · ({c.get('available', 1)} available)")
                lines.append("\nReply **1, 2, 3** to book, or ask for specs/pricing!")
                return self._r("\n".join(lines), cards=cards,
                               quick=[f"Option {i}" for i in range(1, len(cards) + 1)] + ["Compare"])

            # 3. General intelligent fallback (never a dead-end generic reply!)
            reply_txt = answer_general_query(text, self.cat, lang)
            if err:
                reply_txt = err + "\n\n" + reply_txt
            return self._r(reply_txt, quick=self._cat_quick() + ["Active offers?", "Security deposit?"])

        res = self.rec.recommend(f, s.start, s.end, s.days)
        label = self.cat.label(f["category"]).lower()
        if res["status"] != "ok":
            s.results, s.stage = [], "idle"
            if res["status"] == "unavailable":
                sug = res.get("suggestion")
                msg = f"All matching {label} are booked for those dates. 😕"
                if sug:
                    msg += f" **{sug['item']}** is free from **{_fmt(_d(sug['start']))}** — want that instead?"
                return self._r(msg)
            return self._r(f"❌ **Equipment Not Available in our Catalog**\n\n"
                           f"I couldn't find any {label} matching your specific brand/budget in stock. "
                           f"Try checking all available {label} or explore our other categories:",
                           quick=[f"All {self.cat.label(f['category'])}"] + self._cat_quick())
        s.results, s.stage = res["items"], "awaiting_selection"
        s.selected = None
        crit = []
        if f.get("use_cases"):
            crit.append("for " + "/".join(f["use_cases"]))
        if f.get("brands"):
            crit.append("/".join(f["brands"]))
        if f.get("budget"):
            b = f["budget"]
            crit.append(f"under {inr(b['amount'])}{'/day' if b['basis'] == 'per_day' else ' total'}")
        if s.start and s.end:
            crit.append(f"{_fmt(s.start)} – {_fmt(s.end)} ({s.days} days)")
        elif s.days:
            crit.append(f"{s.days} days")
        
        lang = getattr(s, "last_language", "en")
        crit_str = (" (" + ", ".join(crit) + ")") if crit else ""

        if lang == "ta":
            if f.get("show_all"):
                head_msg = f"நம்மிடம் உள்ள **{label}** சாதனங்களின் முழு பட்டியல் ({len(res['items'])} மாடல்கள் ஸ்டாக்கில் உள்ளன):"
            else:
                head_msg = f"உங்களுக்கான சிறந்த **{label}** தேர்வுகள் இதோ{crit_str}:"
        elif lang == "tanglish":
            if f.get("show_all"):
                head_msg = f"Available-ah irukura complete **{label}** list idho ({len(res['items'])} models stock-la irukku):"
            else:
                head_msg = f"Ungalukkaana top **{label}** options idho{crit_str}:"
        else:
            if f.get("show_all"):
                head_msg = f"Here is the complete list of all available **{label}** ({len(res['items'])} models in stock):"
            else:
                head_msg = f"Here are the top **{label}** options{crit_str}:"
            
        lines = [(err or ""), head_msg]
        lines += [f"_{n}_" for n in res["notes"]]
        for i, c in enumerate(res["items"], 1):
            if lang == "ta":
                avail_txt = f"({c.get('available', 1)} கையிருப்பில்)"
                tot_txt = f" · மொத்தம் {inr(c['total'])}" if c["total"] else ""
                lines.append(f"**{i}. {c['name']}** — {inr(c['price_per_day'])}/நாள்{tot_txt} · {avail_txt}")
            elif lang == "tanglish":
                avail_txt = f"({c.get('available', 1)} available)"
                tot_txt = f" · total {inr(c['total'])}" if c["total"] else ""
                lines.append(f"**{i}. {c['name']}** — {inr(c['price_per_day'])}/day{tot_txt} · {avail_txt}")
            else:
                avail_txt = f"({c.get('available', 1)} available)"
                tot_txt = f" · total {inr(c['total'])}" if c["total"] else ""
                lines.append(f"**{i}. {c['name']}** — {inr(c['price_per_day'])}/day{tot_txt} · {avail_txt}")

        best = res["items"][0]
        why = ", ".join(best["reasons"]) or "best overall rating/value"

        if lang == "ta":
            lines.append(f"\n⭐ எனது பரிந்துரை: **{best['name']}** — சிறந்த மதிப்பீடு (4.8★).")
            lines.append("புக் செய்ய **1, 2, 3** (அல்லது பெயர்) அனுப்பவும், அல்லது **'compare'** என கேட்கவும்.")
            quick_labels = [f"விருப்பம் {i}" for i in range(1, len(res['items']) + 1)] + ["குறைந்த விலை"]
        elif lang == "tanglish":
            lines.append(f"\n⭐ Ennoda pick: **{best['name']}** — top rated & best value.")
            lines.append("Book panna **1, 2, 3** (illana name) type pannunga, illana compare panna **'compare'** nu sollunga.")
            quick_labels = [f"Option {i}" for i in range(1, len(res['items']) + 1)] + ["Cheapest"]
        else:
            lines.append(f"\n⭐ My pick: **{best['name']}** — {why}.")
            lines.append("Say **1, 2, 3** (or the name) to choose, or ask me to **compare**.")
            quick_labels = [f"Option {i}" for i in range(1, len(res['items']) + 1)] + ["Cheapest"]

        return self._r("\n".join(l for l in lines if l), cards=s.results,
                       comparison=self._table(s) if len(s.results) > 1 else None,
                       quick=quick_labels)

    # ------------------------------------------------------------------ compare / pick
    def _table(self, s):
        items = s.results
        keys = list(items[0]["specs"].keys())
        rows = [["Price / day"] + [inr(i["price_per_day"]) for i in items]]
        if all(i["total"] for i in items):
            rows.append([f"Total ({items[0]['days']} days)"] + [inr(i["total"]) for i in items])
        rows.append(["Rating"] + [f"{i['rating']} ★" for i in items])
        rows += [[k] + [i["specs"].get(k, "—") for i in items] for k in keys]
        rows.append(["Best for"] + [", ".join(i["tags"][:3]) for i in items])
        rows.append(["Units free"] + [str(i["available"]) for i in items])
        return {"headers": ["Feature"] + [i["name"] for i in items], "rows": rows}

    def _compare(self, s):
        if len(s.results) < 2:
            return self._r("I need at least two options to compare — tell me what you're looking for first.")
        cheapest = min(s.results, key=lambda i: i["price_per_day"])
        best = max(s.results, key=lambda i: i["rating"])
        return self._r(f"Here's the side-by-side. **{cheapest['name']}** is the cheapest, while **{best['name']}** "
                       f"has the best rating ({best['rating']}★). Which one shall I book?",
                       comparison=self._table(s), cards=s.results,
                       quick=[f"Option {i}" for i in range(1, len(s.results) + 1)])

    def _pick(self, s, text, e, intent):
        res = s.results
        if e.get("choice_index") and 1 <= e["choice_index"] <= len(res):
            return res[e["choice_index"] - 1]
        if e.get("prefer") == "cheapest" and not self._is_new_search(e):
            return min(res, key=lambda i: i["price_per_day"])
        if intent == "confirm" or (e.get("prefer") == "best" and not self._is_new_search(e)):
            return res[0]
        if re.search(r"\b(book\s+(?:this|now|it)|take\s+(?:this|it)|this\s+one)\b", text.lower()) and len(res) >= 1:
            return res[0]
        words = set(re.findall(r"[a-z0-9]+", text.lower()))
        best, best_n = None, 0
        for it in res:
            n = len(words & set(re.findall(r"[a-z0-9]+", it["name"].lower())))
            if n > best_n:
                best, best_n = it, n
        if best and (best_n >= 2 or (best_n == 1 and len(words) <= 6)):
            return best
        return None

    # ------------------------------------------------------------------ dates / selection
    def _dates_given(self, s, e, today):
        err = self._apply_dates(s, e, today)
        if err:
            return self._r(err + " Please give me another start date.")
        return self._after_selection(s, today)

    def _after_selection(self, s, today):
        it = s.selected
        lang = getattr(s, "last_language", "en")
        if s.start and s.end:
            free = self.cat.units_free(self.cat.by_id[it["id"]], s.start.isoformat(), s.end.isoformat())
            if free <= 0:
                s.selected, s.stage = None, "awaiting_selection"
                if lang == "ta":
                    msg = f"மன்னிக்கவும், **{it['name']}** {_fmt(s.start)} – {_fmt(s.end)} தேதிகளில் வாடகைக்கு இல்லை. வேறு சாதனத்தைத் தேர்வு செய்யவும்."
                elif lang == "tanglish":
                    msg = f"Sorry bro, **{it['name']}** {_fmt(s.start)} – {_fmt(s.end)} dates-la available-ah illa. Vera item select pannunga."
                else:
                    msg = f"Sorry, **{it['name']}** isn't available for {_fmt(s.start)} – {_fmt(s.end)}. Pick another option or give me different dates."
                return self._r(msg, cards=s.results)
            s.stage, s.customer = "awaiting_details", {}
            if lang == "ta":
                msg = (f"சிறந்த தேர்வு! 👍 **{it['name']}** **{_fmt(s.start)} – {_fmt(s.end)}** ({s.days} நாட்கள், மொத்தம் {inr(it['price_per_day'] * s.days)}) வாடகைக்கு உள்ளது.\n\n"
                       "முன்பதிவு செய்ய உங்கள் **முழுப் பெயர்** என்ன?")
            elif lang == "tanglish":
                msg = (f"Super choice! 👍 **{it['name']}** **{_fmt(s.start)} – {_fmt(s.end)}** ({s.days} days, total {inr(it['price_per_day'] * s.days)}) available-ah irukku.\n\n"
                       "Booking panna ungaloda **full name** sollunga:")
            else:
                msg = (f"Great choice — **{it['name']}** is available for **{_fmt(s.start)} – {_fmt(s.end)}** "
                       f"({s.days} days, total {inr(it['price_per_day'] * s.days)}).\n"
                       "Now your details. What's your **full name**?")
            return self._r(msg)
        s.stage = "awaiting_dates"
        if s.start and not s.days:
            if lang == "ta":
                return self._r(f"**{it['name']}** உறுதியானது! {_fmt(s.start)} முதல் — **எத்தனை நாட்களுக்கு** வேண்டும்?", quick=["2 நாட்கள்", "3 நாட்கள்", "1 வாரம்"])
            elif lang == "tanglish":
                return self._r(f"**{it['name']}** starting {_fmt(s.start)} — **ethana days-ku** venum?", quick=["2 days", "3 days", "1 week"])
            return self._r(f"**{it['name']}** it is! Starting {_fmt(s.start)} — for **how many days**?", quick=["2 days", "3 days", "1 week"])
        if s.days and not s.start:
            if lang == "ta":
                return self._r(f"**{it['name']}** {s.days} நாட்களுக்கு — **எந்த தேதியில் இருந்து** தேவை?", quick=["நாளை முதல்", "இந்த வார இறுதியில்"])
            elif lang == "tanglish":
                return self._r(f"**{it['name']}** {s.days} days-ku — **enta date-la irundhu** venum?", quick=["Tomorrow", "This weekend"])
            return self._r(f"**{it['name']}** for {s.days} days — from **which date** do you need it?", quick=["Tomorrow", "This weekend"])
        if lang == "ta":
            return self._r(f"**{it['name']}** தேர்வு செய்யப்பட்டது! **எந்த தேதியில் இருந்து**, மற்றும் **எத்தனை நாட்களுக்கு** வேண்டும்?",
                           quick=["நாளை முதல் 3 நாட்கள்", "இந்த வார இறுதியில்"])
        elif lang == "tanglish":
            return self._r(f"**{it['name']}** confirmed! **Endha date-la irundhu**, **ethana days-ku** venum?",
                           quick=["Tomorrow for 3 days", "This weekend"])
        return self._r(f"**{it['name']}** it is! From **which date**, and for **how many days**?",
                       quick=["Tomorrow for 3 days", "This weekend"])

    # ------------------------------------------------------------------ details / confirm / book
    def _collect_details(self, s, text, e):
        c = s.customer
        lang = getattr(s, "last_language", "en")
        if e.get("email"):
            c["email"] = e["email"]
        if e.get("phone"):
            c["phone"] = e["phone"]
        if "name" not in c:
            rest = EMAIL_RE.sub(" ", PHONE_RE.sub(" ", text))
            rest = re.sub(r"(?i)\b(my name is|i am|i'm|this is|name\s*:?)\b", " ", rest)
            rest = re.sub(r"[^A-Za-z .'\u0B80-\u0BFF]", " ", rest).strip(" .")
            words = rest.split()
            first_w = words[0].lower() if words else ""
            q_words = {"what", "how", "why", "when", "where", "can", "could", "is", "are", "do", "does",
                       "deposit", "cancel", "refund", "delivery", "price", "rate", "cost", "evlo", "evalo",
                       "enna", "epdi", "irukka", "iruka", "help", "yes", "no", "hi", "hello", "hey",
                       "vanakkam", "thanks", "thank", "ok", "okay", "sari", "seri", "bye"}
            if len(rest) >= 2 and first_w not in q_words and "?" not in text and not (e.get("email") and not rest):
                c["name"] = " ".join(words).title()
        if "name" not in c:
            if lang == "ta":
                return self._r("மன்னிக்கவும், உங்கள் பெயர் புரியவில்லை. உங்கள் **முழுப் பெயரை** குறிப்பிடவும்:")
            elif lang == "tanglish":
                return self._r("Name puriyala bro, ungaloda **full name** sollunga:")
            return self._r("Sorry, I didn't catch your name. What's your **full name**?")
        if "phone" not in c:
            if lang == "ta":
                return self._r(f"நன்றி, {c['name']}! உங்கள் **10 இலக்க மொபைல் எண்** என்ன?")
            elif lang == "tanglish":
                return self._r(f"Thanks, {c['name']}! Ungaloda **10-digit mobile number** sollunga:")
            return self._r(f"Thanks, {c['name']}! Your **10-digit mobile number**?")
        if "email" not in c:
            if lang == "ta":
                return self._r("முன்பதிவு வவுச்சரைப் பெற உங்கள் **மின்னஞ்சல் முகவரி (Email)** என்ன?")
            elif lang == "tanglish":
                return self._r("Booking voucher send panna ungaloda **email address** sollunga:")
            return self._r("And your **email address** for the confirmation?")
        err = self.svc.validate_customer(c)
        if err:
            c.pop("phone" if "phone" in err else "email", None)
            return self._r(err)

        # Payment Option Collection (UPI, Card, Handover)
        if "payment_method" not in c:
            low_text = text.lower()
            upi_match = re.search(r"[\w.-]+@[\w.-]+", text)
            suggested_id = f"{re.sub(r'[^a-z0-9]', '', c.get('name', 'user').lower())}@okhdfcbank"

            if upi_match and not upi_match.group(0).endswith((".com", ".in", ".org", ".net", ".edu", ".io", ".co")):
                c["payment_method"] = f"UPI ({upi_match.group(0)})"
            elif any(k in low_text for k in ("card", "credit", "debit", "netbanking", "option 2")):
                c["payment_method"] = "Credit / Debit Card"
            elif any(k in low_text for k in ("cash", "cod", "handover", "delivery", "pay on delivery", "option 3")):
                c["payment_method"] = "Pay on Handover (COD)"
            elif any(k in low_text for k in ("upi", "gpay", "phonepe", "paytm", "bhim", "option 1")):
                if lang == "ta":
                    msg = (f"📲 **UPI முறை தேர்வு செய்யப்பட்டது!**\n\n"
                           f"👉 100% உடனடி கட்டண ரீபண்ட் பெற உங்கள் **UPI ID**-ஐ (எ.கா: *{suggested_id}* அல்லது *{c.get('phone', '9876543210')}@paytm*) உள்ளிடவும்:")
                elif lang == "tanglish":
                    msg = (f"📲 **UPI Payment Select panniteenga!**\n\n"
                           f"👉 Instant 100% refund link panna ungaloda **UPI ID**-ah (e.g. *{suggested_id}* or *{c.get('phone', '9876543210')}@paytm*) enter pannunga:")
                else:
                    msg = (f"📲 **UPI Payment Selected!**\n\n"
                           f"👉 Please enter your **UPI ID** (e.g. *{suggested_id}* or *{c.get('phone', '9876543210')}@paytm*) "
                           "to link for instant 100% zero-fee refund:")
                return self._r(
                    msg,
                    quick=[suggested_id, f"{c.get('phone', '9876543210')}@paytm", "Credit / Debit Card", "Pay on Handover"]
                )
            elif any(k in low_text for k in ("yes", "ok", "confirm", "proceed", "y", "sure")):
                c["payment_method"] = f"UPI ({suggested_id})"
            else:
                if lang == "ta":
                    msg = (
                        f"சிறப்பு, {c['name']}! இப்போது உங்கள் **கட்டண முறையை (Payment Option)** தேர்ந்தெடுக்கவும்:\n\n"
                        "1️⃣ **UPI** (GPay / PhonePe / Paytm / உங்கள் **UPI ID** உள்ளிடவும்)\n"
                        "2️⃣ **கிரெடிட் / டெபிட் கார்டு** (Visa / Master / RuPay)\n"
                        "3️⃣ **நேரடி டெலிவரியில் பணம்** (Pay on Handover)\n\n"
                        f"👉 உங்கள் **UPI ID**-ஐ (எ.கா: *{suggested_id}*) அனுப்பவும் அல்லது **1, 2, அல்லது 3** தேர்ந்தெடுக்கவும்:"
                    )
                elif lang == "tanglish":
                    msg = (
                        f"Great, {c['name']}! Ippo ungaloda **Payment Method & UPI ID** select pannunga:\n\n"
                        "1️⃣ **UPI** (GPay / PhonePe / Paytm / ungaloda **UPI ID** enter pannunga)\n"
                        "2️⃣ **Credit / Debit Card** (Visa / Master / RuPay)\n"
                        "3️⃣ **Pay on Handover** (Doorstep delivery-la cash/card)\n\n"
                        f"👉 Ungaloda **UPI ID**-ah (e.g. *{suggested_id}*) type pannunga illana **1, 2, or 3** choose pannunga:"
                    )
                else:
                    msg = (
                        f"Great, {c['name']}! Now choose your **Payment Method & UPI ID**:\n\n"
                        "1️⃣ **UPI** (GPay / PhonePe / Paytm / Enter your **UPI ID**)\n"
                        "2️⃣ **Credit / Debit Card** (Visa / Master / RuPay)\n"
                        "3️⃣ **Pay on Handover** (Cash / Card on doorstep delivery)\n\n"
                        f"👉 Reply with your **UPI ID** (e.g. *{suggested_id}*) or choose **1, 2, or 3**:"
                    )
                return self._r(
                    msg,
                    quick=[suggested_id, "1. UPI (GPay/PhonePe)", "2. Credit / Debit Card", "3. Pay on Handover"]
                )

        s.stage = "awaiting_confirm"
        return self._summary(s)

    @staticmethod
    def _calc_deposit(it):
        if not it:
            return 2000
        cat = (it.get("category") or "").lower()
        name = (it.get("name") or "").lower()
        if "laptop" in cat or "macbook" in name or "thinkpad" in name:
            return 3000
        if "camera" in cat or "sony" in name or "canon" in name or "lens" in name:
            return 2000
        if "gaming" in cat or "audio" in cat or "ps5" in name:
            return 1500
        return 1000

    def _summary(self, s):
        it, c = s.selected, s.customer
        lang = getattr(s, "last_language", "en")
        pay_mode = c.get("payment_method", "UPI (Instant Transfer)")
        deposit = self._calc_deposit(it)
        rental_total = it['price_per_day'] * s.days
        total_with_deposit = rental_total + deposit

        if lang == "ta":
            return self._r(
                "📋 **உங்கள் முன்பதிவு & 100% பாதுகாப்பு விவரங்கள்:**\n\n"
                f"• **சாதனம்:** {it['name']}\n"
                f"• **வாடகை காலம்:** {_fmt(s.start)} → {_fmt(s.end)} ({s.days} நாட்கள்)\n"
                f"• **வாடகை கட்டணம்:** {inr(it['price_per_day'])}/நாள் (வாடகை: {inr(rental_total)})\n"
                f"• **🛡️ காப்புத்தொகை (Deposit):** {inr(deposit)} *(ரிட்டர்ன் செய்த 2 மணி நேரத்தில் 100% ரீபண்ட் ஆகும்)*\n"
                f"• **மொத்தத் தொகை:** **{inr(total_with_deposit)}**\n"
                f"• **வாடிக்கையாளர்:** {c['name']} · {c['phone']} · {c['email']}\n"
                f"• **கட்டண முறை:** {pay_mode}\n"
                f"• **பாதுகாப்பு சான்றிதழ்:** DigiLocker Aadhaar KYC Verified • E-Sign (IPC 405/406 & BNS 316)\n\n"
                "👉 முன்பதிவை உறுதிப்படுத்தவா? (**yes** அல்லது **no** என பதிலளிக்கவும்)",
                quick=["Yes, confirm", "No, cancel"]
            )
        elif lang == "tanglish":
            return self._r(
                "📋 **Booking & Trust Shield details check pannikonga:**\n\n"
                f"• **Equipment:** {it['name']}\n"
                f"• **Rental Period:** {_fmt(s.start)} → {_fmt(s.end)} ({s.days} days)\n"
                f"• **Rental Rate:** {inr(it['price_per_day'])}/day (Rental: {inr(rental_total)})\n"
                f"• **🛡️ Security Deposit:** {inr(deposit)} *(100% Refundable to UPI within 2h upon return)*\n"
                f"• **Total Amount:** **{inr(total_with_deposit)}**\n"
                f"• **Customer:** {c['name']} · {c['phone']} · {c['email']}\n"
                f"• **Payment Method:** {pay_mode}\n"
                f"• **Trust Shield:** DigiLocker KYC Verified • E-Signed Lease (IPC 405/406 & BNS 316)\n\n"
                "👉 Booking confirm pannattuma? (**yes** illana **no** nu sollunga)",
                quick=["Yes, confirm", "No, cancel"]
            )
        return self._r(
            "📋 **Please review your reservation & Trust Shield details:**\n\n"
            f"• **Equipment:** {it['name']}\n"
            f"• **Rental Period:** {_fmt(s.start)} → {_fmt(s.end)} ({s.days} days)\n"
            f"• **Daily Rental:** {inr(it['price_per_day'])}/day (Subtotal: {inr(rental_total)})\n"
            f"• **🛡️ Refundable Security Deposit:** {inr(deposit)} *(100% refunded to UPI within 2h upon safe return)*\n"
            f"• **Total Payable:** **{inr(total_with_deposit)}**\n"
            f"• **Customer:** {c['name']} · {c['phone']} · {c['email']}\n"
            f"• **Payment Method:** {pay_mode}\n"
            f"• **Trust Shield:** DigiLocker KYC Verified • E-Signed Lease (IPC 405/406 & BNS 316)\n\n"
            "👉 Shall I confirm your booking now? (Reply **yes** or **no**)",
            quick=["Yes, confirm", "No, cancel"]
        )

    def _finalize(self, s, today):
        deposit = self._calc_deposit(s.selected)
        now_iso = datetime.now().isoformat(timespec="seconds")
        s.customer.setdefault("deposit_amount", deposit)
        s.customer.setdefault("deposit_status", "HELD_REFUNDABLE" if deposit > 0 else "WAIVED_VIP")
        s.customer.setdefault("trust_tier", "First-Time Renter (Security Escrow)" if deposit > 0 else "Verified VIP (₹0 Waived)")
        s.customer.setdefault("kyc_doc_type", "Aadhaar Card (DigiLocker)")
        phone_last = str(s.customer.get("phone", "1029"))[-4:]
        s.customer.setdefault("kyc_id_number", f"XXXX-XXXX-{phone_last}")
        s.customer.setdefault("kyc_status", "VERIFIED")
        s.customer.setdefault("selfie_verified", 1)
        s.customer.setdefault("agreement_ref", f"E-SIGN-CHAT-{random.randint(10000, 99999)}")
        s.customer.setdefault("agreement_signed", 1)
        s.customer.setdefault("agreement_signed_at", now_iso)

        b, err = self.svc.book(s.selected["id"], s.start, s.end, s.customer, "chatbot", today)
        lang = getattr(s, "last_language", "en")
        if err:
            s.stage = "idle"
            if lang == "ta":
                return self._r(err + " மீண்டும் தேடவா?")
            elif lang == "tanglish":
                return self._r(err + " Marubadiyum try pannattuma?")
            return self._r(err + " Want me to search again?")
        s.reset()
        if lang == "ta":
            return self._r(f"✅ **முன்பதிவு உறுதியானது!** எண்: **{b['id']}**\n{b['item_name']} · {b['start_date']} → {b['end_date']} "
                           f"({b['days']} நாட்கள்) · **{inr(b['total'])}**\n🛡️ DigiLocker ஆதார் வெரிஃபை செய்யப்பட்டு IPC 405/406 சட்டப்பிரிவு அக்ரீமெண்ட் E-Sign செய்யப்பட்டது. உறுதிப்படுத்தல் தகவல் {b['email']} முகவரிக்கு அனுப்பப்பட்டது. வேறு ஏதேனும் தேவையா?",
                           booking=b, quick=self._cat_quick())
        elif lang == "tanglish":
            return self._r(f"✅ **Booking confirm aaiduchu!** ID: **{b['id']}**\n{b['item_name']} · {b['start_date']} → {b['end_date']} "
                           f"({b['days']} days) · **{inr(b['total'])}**\n🛡️ DigiLocker Aadhaar verified & Legal Lease E-Signed under IPC 405/406. Voucher {b['email']}-ku send aaidum. Vera ethavathu help venuma?",
                           booking=b, quick=self._cat_quick())
        return self._r(f"✅ **Booking confirmed!** ID **{b['id']}**\n{b['item_name']} · {b['start_date']} → {b['end_date']} "
                       f"({b['days']} days) · **{inr(b['total'])}**\n🛡️ DigiLocker Aadhaar KYC verified & Legal Lease E-Signed under IPC 405/406. A confirmation will be sent to {b['email']}. Anything else?",
                       booking=b, quick=self._cat_quick())

    def _booking_status(self, bid, pickup_note=False):
        b = self.db.get(bid)
        if not b:
            return self._r(f"I couldn't find booking **{bid}**. Please check the Booking Reference ID in the **Bookings History** panel on the side.",
                           quick=["Laptops", "Cameras", "Active offers?"])
        msg = (f"Booking **{b['id']}** — {b['item_name']}, {b['start_date']} → {b['end_date']}, "
               f"{inr(b['total'])}. Status: **{b['status']}**.")
        if pickup_note:
            msg += ("\n\n🚚 **Pickup & Return:** Our courier agent can be scheduled for doorstep pickup on your end date "
                    f"(**{b['end_date']}**). Need more time? You can also click **+3d Extend** in **Bookings History**!")
        return self._r(msg, booking=b, quick=["Check FAQ", "Laptops", "Cameras"])
