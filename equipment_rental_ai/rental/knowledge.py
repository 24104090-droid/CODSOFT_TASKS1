"""Knowledge Base & Question-Answering engine for Equipment Rental.
Handles policies, FAQs, rental terms, and item-specific questions in English and Tanglish.
"""
import re

FAQ_DATABASE = [
    {
        "id": "trust_return_guarantee",
        "title": "100% Equipment Return Guarantee & Asset Protection",
        "patterns": [
            r"\b(return\s*guarantee|theft|non\s*return|safe|100%\s*return|thiruttu|thiruda|safety|security\s*system)\b",
            r"\b(return\s*aaguma|return\s*panla\s*na|namburathu|epdi\s*namburathu|fraud|cheat|police|fir|agreement)\b",
            r"\b(how\s+to\s+trust|how\s+do\s+you\s+guarantee|will\s+they\s+return|what\s+if\s+customer\s+does\s+not\s+return)\b",
        ],
        "answer": (
            "🛡️ **100% Equipment Return Guarantee & 3-Tier Asset Protection System**:\n\n"
            "We protect all equipment and ensure 100% verified returns using 3 strict layers:\n\n"
            "1️⃣ **Digital KYC & Live Biometric Selfie:** Every customer is verified via official UIDAI DigiLocker (Aadhaar/DL) and 99.1% AI biometric facial match before handover.\n"
            "2️⃣ **Legal Rental Lease (OTP E-Sign):** Signed under **IPC Sections 405/406 & Bharatiya Nyaya Sanhita (BNS) 316** (Criminal Breach of Trust). Failure to return within 48h triggers immediate police recovery & FIR proceedings.\n"
            "3️⃣ **Smart Refundable Security Deposit:** First-time rentals include an escrow security deposit (₹1,500 – ₹3,000), automatically refunded to UPI within 2 hours of post-rental return.\n"
            "💻 *Bonus:* Laptops & MacBooks are configured with remote MDM immobilization lock if not returned."
        ),
        "cta": "All rentals are 100% verified and legally insured. What gear would you like to rent?",
        "quick": ["Security deposit?", "Required documents?", "Browse Laptops", "Browse Cameras"]
    },
    {
        "id": "deposit",
        "title": "Security Deposit Policy",
        "patterns": [
            r"\b(security\s*deposit|deposit|advance|token\s*amount)\b",
            r"\b(advance\s*panam|deposit\s*irukka|deposit\s*evlo|deposit\s*thevaya)\b",
            r"\b(is\s+there\s+(?:a\s+)?deposit|how\s+much\s+deposit|refundable)\b",
        ],
        "answer": (
            "🛡️ **Security Deposit Policy**:\n\n"
            "• **First-Time Rentals:** Temporary refundable security deposit based on gear (MacBooks/Laptops: ₹3,000, Cameras/Drones: ₹2,000, Audio/Gaming: ₹1,500).\n"
            "• **100% Instant Refund:** Released automatically to your UPI / original payment route within **2 hours** of equipment return and AI condition check.\n"
            "• **Verified VIP Members:** **₹0 (Zero Deposit)** for repeat customers with verified trust history."
        ),
        "cta": "Would you like to check out available gear or book an item?",
        "quick": ["Laptops", "Cameras", "Gaming Devices", "How to book?"]
    },
    {
        "id": "documents",
        "title": "Required Documents & ID Proof",
        "patterns": [
            r"\b(document|documents|id\s*proof|kyc|identity|verification|paperwork)\b",
            r"\b(aadhar|pan\s*card|passport|driving\s*licen[sc]e)\b",
            r"\b(what\s+docs|which\s+document|id\s*thevaya|documents\s*enna|enna\s*id)\b",
        ],
        "answer": (
            "📄 **Required Documents & Verification**:\n\n"
            "To rent equipment, you only need simple 1-minute digital verification:\n"
            "1️⃣ **Government Photo ID:** Aadhaar Card (DigiLocker direct verification) or Driving License.\n"
            "2️⃣ **Live Biometric Selfie:** 99.1% AI facial liveness match with your Aadhaar photo.\n"
            "3️⃣ **Contact Verification:** Valid 10-digit mobile number for E-Sign OTP.\n\n"
            "✨ *No physical paperwork needed — 100% digital, paperless, and verified in seconds!*"
        ),
        "cta": "Ready to rent? Tell me what equipment you need or pick a category:",
        "quick": ["Rent a Laptop", "Rent a Camera", "Gaming Consoles", "Security deposit?"]
    },
    {
        "id": "delivery",
        "title": "Delivery & Pickup",
        "patterns": [
            r"\b(delivery|deliver|shipping|pickup|pick\s*up|doorstep|courier|transport)\b",
            r"\b(delivery\s*irukka|veetukku\s*varuma|delivery\s*charge|delivery\s*time)\b",
            r"\b(how\s+do\s+i\s+get|where\s+to\s+collect|hub\s+location)\b",
        ],
        "answer": (
            "🚚 **Delivery & Pickup Details**:\n\n"
            "• **Fast Doorstep Delivery:** Available within 2–4 hours across city limits.\n"
            "• **Free Delivery:** All orders over ₹1,500 qualify for **FREE doorstep delivery & return pickup**!\n"
            "• **Self-Pickup:** You can also collect equipment directly from our local fulfillment hubs.\n"
            "• **Hassle-Free Return:** Our agent picks up the gear from your location at the end of your rental period."
        ),
        "cta": "Tell me what you'd like to book today:",
        "quick": ["Rent for 3 days", "Check availability", "Delivery charges", "Browse equipment"]
    },
    {
        "id": "cancellation",
        "title": "Cancellation & Refund Policy",
        "patterns": [
            r"\b(cancel|cancellation|refund|money\s*back|reschedule)\b",
            r"\b(cancel\s*panna|cancel\s*panlama|refund\s*kedaikuma|cancellation\s*policy)\b",
            r"\b(can\s+i\s+cancel|what\s+if\s+i\s+cancel)\b",
        ],
        "answer": (
            "🔄 **Cancellation & Refund Policy**:\n\n"
            "• **100% Full Refund:** Cancel up to **12 hours before** scheduled delivery with zero penalty.\n"
            "• **Easy 1-Click Cancellation:** Say *'cancel booking BK123456'* right in this chat or use the 'Track Booking' tab.\n"
            "• **Instant Processing:** Refunds are processed back to your original source account within 24 hours.\n"
            "• **Free Date Rescheduling:** Reschedule your booking dates anytime for free before dispatch."
        ),
        "cta": "Have an existing booking or need a new one?",
        "quick": ["Check my booking", "Start new booking", "View catalog"]
    },
    {
        "id": "damage",
        "title": "Damage & Protection Policy",
        "patterns": [
            r"\b(damage|break|broken|scratch|repair|insurance|warranty|liquid\s*spill|stolen|loss)\b",
            r"\b(damage\s*aana|udanjiduchuna|repair\s*cost|insurance\s*irukka)\b",
        ],
        "answer": (
            "🛡️ **Equipment Protection & Damage Policy**:\n\n"
            "• **Normal Wear & Tear:** Minor cosmetic scratches are 100% covered at **zero cost**.\n"
            "• **Equipment Health Check:** Each item is tested and sanitized before handover in your presence.\n"
            "• **Accidental Damage Cover:** Optional Damage Waiver for ₹99/day covers up to 80% of accidental repair costs.\n"
            "• **Official Repair:** In rare cases of severe damage, repairs are assessed at authorized brand service centers only."
        ),
        "cta": "All our items are checked and certified. What can I find for you?",
        "quick": ["Laptops", "DSLR Cameras", "Smartphones", "Audio Gear"]
    },
    {
        "id": "payment",
        "title": "Payment Options",
        "patterns": [
            r"\b(payment|pay|upi|gpay|google\s*pay|phonepe|paytm|cash\s*on\s*delivery|cod|credit\s*card|debit\s*card|net\s*banking)\b",
            r"\b(payment\s*epdi|panam\s*epdi|epdi\s*pay\s*panrathu|payment\s*methods)\b",
        ],
        "answer": (
            "💳 **Accepted Payment Methods**:\n\n"
            "• **UPI:** Google Pay, PhonePe, Paytm, BHIM, Cred.\n"
            "• **Cards:** All Visa, MasterCard, RuPay Debit & Credit Cards.\n"
            "• **Pay on Delivery (COD):** Inspect equipment at your doorstep first, then pay via UPI or Cash.\n"
            "• **Net Banking:** Supported across all leading Indian banks."
        ),
        "cta": "Ready to rent? Pick an equipment category to begin:",
        "quick": ["Laptops", "Cameras", "Gaming", "Headphones"]
    },
    {
        "id": "how_to_book",
        "title": "How to Book / Rental Process",
        "patterns": [
            r"\b(how\s+to\s+book|how\s+does\s+it\s+work|booking\s+process|steps\s+to\s+rent|rental\s+process)\b",
            r"\b(epdi\s*book\s*panrathu|booking\s*steps|how\s*to\s*rent|rent\s*panlama)\b",
        ],
        "answer": (
            "🚀 **How to Book Equipment in 3 Easy Steps**:\n\n"
            "1️⃣ **Choose Gear:** Tell me what you need (e.g. *“MacBook Air for 3 days”* or *“Sony camera for wedding”*).\n"
            "2️⃣ **Select Dates:** Provide your start date and duration (1 to 30 days).\n"
            "3️⃣ **Quick Confirm:** Provide your name, phone & email — your booking confirmation & Booking ID are generated instantly!\n\n"
            "💡 *You can also use our visual **Manual Booking Wizard** tab anytime!*"
        ),
        "cta": "Let's find you the perfect equipment right now. What do you need?",
        "quick": ["Laptops for coding", "Cameras for vlogging", "PS5 Console", "Projector"]
    },
    {
        "id": "duration_extension",
        "title": "Rental Duration & Extensions",
        "patterns": [
            r"\b(extend|extension|duration|min\s*days|max\s*days|how\s*many\s*days|longer|month|months)\b",
            r"\b(extend\s*panna|dates\s*mathanuma|dates\s*extend|evlo\s*naal)\b",
        ],
        "answer": (
            "⏳ **Rental Duration & Extensions**:\n\n"
            "• **Rental Period:** Rent equipment from **1 day up to 30 days**.\n"
            "• **Easy Extension:** Need more time? Request an extension at least 12 hours before end date, and if available, we will extend at the same daily rate.\n"
            "• **Long Term Discounts:** Rentals of 7+ days get 10% off; 14+ days get 20% off!"
        ),
        "cta": "Tell me your equipment and dates:",
        "quick": ["Weekend rental", "1 week rental", "Laptops", "Cameras"]
    },
    {
        "id": "support",
        "title": "Customer Support & Contact",
        "patterns": [
            r"\b(contact|support|phone\s*number|email|call|helpdesk|office|store\s*location|address)\b",
            r"\b(contact\s*panrathu|phone\s*number\s*enna|support\s*irukka|telfon|help\s*number)\b",
            r"\b(chennai|bengaluru|bangalore|hyderabad|mumbai|branch|location|timings?|working\s*hours|open|enga\s*iruku|enga\s*irukku)\b",
            r"தொடர்பு|உதவி\s*எண்|தொலைபேசி|வாடிக்கையாளர்\s*சேவை|எங்க\s*இருக்கு|கிளை",
        ],
        "answer": (
            "📞 **Customer Support, Locations & Timings**:\n\n"
            "• **Helpline:** +91 98765 43210 (Open **9:00 AM – 9:00 PM**, 7 days a week)\n"
            "• **Email:** support@equipai-rentals.com\n"
            "• **WhatsApp:** +91 98765 43210\n"
            "• **Hubs:** **Chennai** (Central Express Hub — Anna Nagar, T. Nagar, Adyar, Velachery, OMR), **Bengaluru**, **Hyderabad**, and **Mumbai** for quick pickup & 2–4h express delivery."
        ),
        "cta": "I can also help you search, compare, and book equipment right here! What would you like to see?",
        "quick": ["Browse Laptops", "Browse Cameras", "How to book?"]
    },
    {
        "id": "late_fee_return",
        "title": "Return Process & Late Fee Policy",
        "patterns": [
            r"\b(late\s*fee|penalty|fine|overdue|how\s+to\s+return|return\s*process|schedule\s+pickup|return\s+pickup)\b",
            r"\b(late\s*aana|fine\s*irukka|return\s*epdi|pickup\s*eppo)\b",
        ],
        "answer": (
            "📦 **Return Process & Late Fee Policy**:\n\n"
            "• **Doorstep Pickup:** Our courier agent collects the gear from your address on your booking end date (free for orders over ₹1,500).\n"
            "• **Grace Period:** Up to **2 hours** free grace window after scheduled return time.\n"
            "• **Need More Time?** Extend anytime from **Track Booking** or **Bookings History** (+3 days 1-click extend) at the standard daily rate.\n"
            "• **Late Returns:** Unapproved delays past grace period are billed at 1.25× daily rate per extra day.\n"
            "• **Deposit Refund:** Released to your UPI within **2 hours** of safe return & AI condition scan."
        ),
        "cta": "Want to check an existing booking or extend a rental? Share your Booking ID (e.g. BK123456).",
        "quick": ["Check my booking", "Extend rental?", "Security deposit?"]
    }
]


def match_faq(text):
    """Check if the text matches any knowledge FAQ topic."""
    t = text.lower().strip()
    best_match = None
    best_score = 0
    for faq in FAQ_DATABASE:
        for pat in faq["patterns"]:
            if re.search(pat, t, re.I):
                score = len(pat)
                if score > best_score:
                    best_score = score
                    best_match = faq
    return best_match


# Common non-electronic / non-catalog items to explicitly report as NOT AVAILABLE
UNSUPPORTED_ITEMS = {
    "car": "Cars / Automobiles", "கார்": "Cars / Automobiles",
    "bike": "Two Wheelers / Bikes", "பைக்": "Two Wheelers / Bikes",
    "motorcycle": "Motorcycles", "scooter": "Two Wheelers / Scooters",
    "cycle": "Bicycles / Cycles", "bicycle": "Bicycles / Cycles", "சைக்கிள்": "Bicycles / Cycles", "வண்டி": "Vehicles",
    "tractor": "Agricultural Tractors", "டிராக்டர்": "Agricultural Tractors",
    "auto": "Auto Rickshaws", "lorry": "Trucks / Heavy Vehicles", "truck": "Trucks",
    "washing machine": "Home Appliances (Washing Machine)", "வாஷிங் மெஷின்": "Home Appliances (Washing Machine)",
    "fridge": "Refrigerators", "refrigerator": "Refrigerators", "பிரிட்ஜ்": "Refrigerators",
    "ac": "Air Conditioners", "air conditioner": "Air Conditioners", "ஏசி": "Air Conditioners",
    "cooler": "Air Coolers", "fan": "Fans",
    "microwave": "Microwaves / Ovens", "oven": "Kitchen Ovens",
    "furniture": "Furniture Items", "sofa": "Furniture (Sofa)",
    "cot": "Furniture (Bed/Cot)", "bed": "Furniture (Bed)",
    "chair": "Chairs / Seating", "table": "Tables / Desks", "நாற்காலி": "Furniture", "மேஜை": "Furniture",
    "tv": "Television Sets (We offer 4K Cinema Projectors instead)",
    "television": "Television Sets (We offer 4K Cinema Projectors instead)", "டிவி": "Television Sets",
    "dress": "Dresses / Apparel", "saree": "Sarees / Clothing", "clothes": "Clothes",
    "suit": "Suits / Costumes", "ஆடை": "Clothing", "துணி": "Clothing",
    "jewellery": "Jewellery", "jewelry": "Jewellery", "gold": "Gold & Jewellery", "silver": "Silver & Jewellery", "நகை": "Jewellery",
    "house": "House Rentals", "flat": "Apartments / Flats", "room": "Room Rentals", "வீடு": "Houses", "ரூம்": "Rooms",
    "generator": "Industrial Diesel Generators", "genset": "Generators",
    "tent": "Event Tents / Shamiyana", "shamiyana": "Event Shamiyana",
    "catering": "Catering Vessels / Utensils", "vessels": "Catering Utensils", "பாத்திரம்": "Catering Utensils",
    "oxygen": "Medical Oxygen Cylinders", "wheelchair": "Wheelchairs", "hospital bed": "Hospital Beds",
    "printer": "Printers / Scanners", "xerox": "Xerox / Copier Machines",
    "smartwatch": "Smartwatches (We focus on Pro Media & Computing)", "apple watch": "Apple Watches", "galaxy watch": "Smartwatches"
}


def check_unsupported_item(text):
    """Detect if the user is asking for items not in our rental catalog."""
    low = text.lower()
    for kw, label in UNSUPPORTED_ITEMS.items():
        if any(ord(c) > 127 for c in kw):
            if kw in low:
                return label
        elif re.search(rf"(?:^|\b|\s){re.escape(kw)}s?(?:$|\b|\s)", low):
            return label
    return None


DISTINCTIVE_ITEM_KEYWORDS = {
    "drone": "CAM-008", "mini 4 pro": "CAM-008", "mavic": "CAM-009",
    "fx3": "CAM-010", "cinema camera": "CAM-010",
    "a7 iv": "CAM-011", "a7iv": "CAM-011", "a7 iii": "CAM-005", "a7iii": "CAM-005",
    "eos r5": "CAM-012", "r5": "CAM-012", "eos r6": "CAM-003", "r6": "CAM-003",
    "insta360": "CAM-013", "x4": "CAM-013", "360 camera": "CAM-013",
    "gimbal": "CAM-014", "rs 3": "CAM-014", "rs3": "CAM-014", "stabilizer": "CAM-014",
    "gopro": "CAM-007", "hero 12": "CAM-007", "hero12": "CAM-007",
    "m3 max": "LAP-008", "macbook 16": "LAP-008", "macbook pro 16": "LAP-008",
    "zephyrus": "LAP-009", "rog zephyrus": "LAP-009", "g16": "LAP-009",
    "x1 carbon": "LAP-010", "thinkpad x1": "LAP-010",
    "15 pro max": "PHN-006", "iphone 15 pro max": "PHN-006",
    "ipad": "PHN-007", "ipad pro": "PHN-007",
    "vision pro": "GAM-006", "apple vision": "GAM-006",
    "psvr": "GAM-007", "psvr2": "GAM-007", "playstation vr": "GAM-007",
    "rog ally": "GAM-008", "steam deck": "GAM-005",
    "wireless pro": "AUD-007", "rode wireless": "AUD-007",
    "dji mic": "AUD-008", "dji mic 2": "AUD-008",
    "sm7b": "AUD-009", "shure sm7b": "AUD-009",
    "godox": "AUD-010", "sl60": "AUD-010", "studio light": "AUD-010", "video light": "AUD-010",
    "tk700": "PRJ-006", "gaming projector": "PRJ-006",
    "horizon ultra": "PRJ-007", "xgimi": "PRJ-007",
    "bose ultra": "HPH-006", "quietcomfort ultra": "HPH-006",
    "airpods max": "HPH-003", "wh-1000xm5": "HPH-001", "xm5": "HPH-001",
    "ps5": "GAM-001", "playstation 5": "GAM-001",
    "xbox": "GAM-002", "switch": "GAM-003", "quest 3": "GAM-004", "meta quest": "GAM-004",
}


def find_item_in_text(text, catalog):
    """Find specific equipment item mentioned in the text with distinctive aliases."""
    low = text.lower()
    
    # 1. Direct ID match
    clean_id = text.strip().upper()
    if clean_id in catalog.by_id:
        return catalog.by_id[clean_id]

    # 2. Distinctive model keyword match
    for kw, item_id in DISTINCTIVE_ITEM_KEYWORDS.items():
        if re.search(rf"\b{re.escape(kw)}\b", low):
            if item_id in catalog.by_id:
                return catalog.by_id[item_id]

    # 3. Direct item full name match
    for it in catalog.items:
        if it["name"].lower() in low:
            return it

    # 4. Fuzzy match on brand + model tokens
    best_item = None
    max_tokens = 0
    words = set(re.findall(r"[a-z0-9]+", low))
    for it in catalog.items:
        name_words = set(re.findall(r"[a-z0-9]+", it["name"].lower()))
        matched = len(words & name_words)
        if matched >= 2 and matched > max_tokens:
            max_tokens = matched
            best_item = it
            
    return best_item


def answer_item_inquiry(item, text, lang="en"):
    """Generate a comprehensive, relevant answer about a specific equipment item."""
    t = text.lower()
    specs_list = [f"**{k}:** {v}" for k, v in item.get("specs", {}).items()]
    specs_str = " · ".join(specs_list)
    tags_str = ", ".join(item.get("tags", []))
    rate = f"₹{item['price_per_day']:,}/day"
    avail = item.get("stock", 1)

    is_price_q = bool(re.search(r"\b(price|cost|rate|rent|evlo|evalo|evalavu|how\s+much|charge|fee|vila|vilai)\b", t)) or any(w in t for w in ("விலை", "மதிப்பு"))
    is_specs_q = bool(re.search(r"\b(specs?|specifications?|features?|ram|storage|display|sensor|resolution|processor|battery|details)\b", t)) or "விவரம்" in t
    is_avail_q = bool(re.search(r"\b(available|stock|irukka|iruka|units|in\s*stock|ready|kedaikuma)\b", t)) or "இருக்கா" in t

    lines = []
    if lang == "ta":
        if is_price_q:
            lines.append(f"💰 **{item['name']}** வாடகை விலை **{rate}**.")
            lines.append(f"• **மதிப்பீடு:** {item['rating']} ★")
            lines.append(f"• **கையிருப்பு:** {avail} சாதனம்(கள்) தயார் நிலையில் உள்ளன")
            lines.append(f"• **முக்கிய அம்சங்கள்:** {specs_str}")
        elif is_specs_q:
            lines.append(f"⚙️ **{item['name']} சிறப்பம்சங்கள்:**")
            for k, v in item.get("specs", {}).items():
                lines.append(f"• **{k}:** {v}")
            lines.append(f"• **வாடகை விலை:** {rate} · **மதிப்பீடு:** {item['rating']} ★")
            lines.append(f"• **சிறந்த பயன்பாடு:** {tags_str}")
        elif is_avail_q:
            lines.append(f"📦 ஆம்! **{item['name']}** தற்போது **கையிருப்பில் உள்ளது** ({avail} சாதனம்).")
            lines.append(f"• **வாடகை விலை:** {rate} · **மதிப்பீடு:** {item['rating']} ★")
            lines.append(f"• **சிறப்பம்சங்கள்:** {specs_str}")
        else:
            lines.append(f"🌟 **{item['name']}** ({item['brand']}):")
            lines.append(f"• **வாடகை விலை:** {rate} · **மதிப்பீடு:** {item['rating']} ★")
            lines.append(f"• **சிறப்பம்சங்கள்:** {specs_str}")
            lines.append(f"• **சிறந்த பயன்பாடு:** {tags_str}")
        lines.append(f"\n👉 **{item['name']}** புக் செய்ய விரும்பினால் தேதியைச் சொல்லுங்கள் (எ.கா: *“நாளை முதல் 3 நாட்கள்”*)!")
        return "\n".join(lines)

    if lang == "tanglish":
        if is_price_q:
            lines.append(f"💰 **{item['name']}** rent rate **{rate}**.")
            lines.append(f"• **Rating:** {item['rating']} ★")
            lines.append(f"• **Stock:** {avail} unit(s) hub-la available-ah irukku")
            lines.append(f"• **Key Specs:** {specs_str}")
        elif is_specs_q:
            lines.append(f"⚙️ **{item['name']} specs idho:**")
            for k, v in item.get("specs", {}).items():
                lines.append(f"• **{k}:** {v}")
            lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
            lines.append(f"• **Best For:** {tags_str}")
        elif is_avail_q:
            lines.append(f"📦 Aama! **{item['name']}** ippo **available-ah irukku** ({avail} unit stock).")
            lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
            lines.append(f"• **Specs:** {specs_str}")
        else:
            lines.append(f"🌟 **{item['name']}** ({item['brand']}):")
            lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
            lines.append(f"• **Specs:** {specs_str}")
            lines.append(f"• **Ideal For:** {tags_str}")
        lines.append(f"\n👉 Indha **{item['name']}**-ah book pannanuma? Start date & days sollunga (e.g. *“Tomorrow for 3 days”*)!")
        return "\n".join(lines)

    if is_price_q:
        lines.append(f"💰 The **{item['name']}** rents for **{rate}**.")
        lines.append(f"• **Rating:** {item['rating']} ★")
        lines.append(f"• **Stock Available:** {avail} units in hub")
        lines.append(f"• **Key Specs:** {specs_str}")
    elif is_specs_q:
        lines.append(f"⚙️ **Specifications for {item['name']}**:")
        for k, v in item.get("specs", {}).items():
            lines.append(f"• **{k}:** {v}")
        lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
        lines.append(f"• **Best For:** {tags_str}")
    elif is_avail_q:
        lines.append(f"📦 Yes! The **{item['name']}** is currently **available** ({avail} unit(s) in stock).")
        lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
        lines.append(f"• **Specs:** {specs_str}")
    else:
        lines.append(f"🌟 **{item['name']}** ({item['brand']}):")
        lines.append(f"• **Rate:** {rate} · **Rating:** {item['rating']} ★")
        lines.append(f"• **Specs:** {specs_str}")
        lines.append(f"• **Ideal For:** {tags_str}")

    lines.append(f"\n👉 Would you like to **book the {item['name']}**? Just tell me your dates (e.g. *“tomorrow for 3 days”*) or click below!")
    return "\n".join(lines)


_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "what", "how", "why", "when", "where", "which",
    "who", "can", "could", "would", "should", "will", "have", "has", "had", "are", "was", "were",
    "you", "your", "me", "my", "our", "tell", "about", "give", "show", "list", "find", "need",
    "want", "rent", "book", "get", "price", "rate", "cost", "evlo", "evalo", "enna", "epdi",
    "iruka", "irukka", "venum", "sollu", "sollunga", "kudunga", "kedaikuma", "please", "any",
    "all", "available", "from", "days", "day", "week", "today", "tomorrow", "best", "good",
    "cheap", "under", "below", "offer", "offers", "discount", "details", "info", "specs",
    "question", "random", "test", "hello", "help", "something", "anything", "thing"
}


def search_catalog_fuzzy(text, catalog, limit=3):
    """Search across all item names, brands, categories, tags, and spec values."""
    words = [w for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) >= 3 and w not in _STOPWORDS]
    if not words:
        return []
    scored = []
    for it in catalog.items:
        blob = " ".join([
            it.get("name", ""),
            it.get("brand", ""),
            it.get("category", ""),
            " ".join(it.get("tags", [])),
            " ".join(str(v) for v in (it.get("specs") or {}).values()),
        ]).lower()
        hits = sum(1 for w in words if re.search(rf"(?<![a-z0-9]){re.escape(w)}(?![a-z0-9])", blob))
        if hits > 0:
            scored.append((hits, it.get("rating", 0), -it.get("price_per_day", 0), it))
    scored.sort(reverse=True)
    return [it for _, _, _, it in scored[:limit]]


def answer_general_query(text, catalog, lang="en"):
    """Always provide a smart, helpful, conversational fallback reply in the user's language."""
    low = text.lower().strip()
    total_items = len(catalog.items)
    min_price = min((i["price_per_day"] for i in catalog.items), default=250)
    max_price = max((i["price_per_day"] for i in catalog.items), default=4500)

    # Weather / time / date questions
    if re.search(r"\b(weather|rain|temperature|forecast|climate|mazhai)\b", low):
        if lang == "ta":
            return "🌤️ என்னால் நேரடி வானிலை தகவல்களைப் பார்க்க முடியாது, ஆனால் **இன்றைய தேதி** மற்றும் உங்களுக்கான **சாதன வாடகை** விவரங்களை உடனே சொல்ல முடியும்! (எ.கா: *“லேப்டாப் வேண்டும்”* அல்லது *“ஆஃபர் இருக்கா?”*)"
        if lang == "tanglish":
            return "🌤️ Ennala live weather check panna mudiyadhu, aana **indha store-la irukura 62+ equipment**, pricing, availability & booking ellame instant-ah solliduven! Enna gear venum?"
        return "🌤️ I don't have live weather data, but I can help you rent **62+ electronics & creator gear** starting at just ₹{:,}/day — ready for 2–4h doorstep delivery! What can I help you find?".format(min_price)

    if re.search(r"\b(today(?:'s)?\s+date|what\s+(?:is\s+)?the\s+date|what\s+time|current\s+time|iniku\s+date)\b", low):
        from datetime import datetime
        now = datetime.now()
        dt_str = now.strftime("%A, %B %d, %Y · %I:%M %p")
        if lang == "ta":
            return f"📅 இப்போதைய தேதி & நேரம்: **{dt_str}**.\nஉங்களுக்கு இன்று எந்த சாதனம் வாடகைக்கு வேண்டும்?"
        if lang == "tanglish":
            return f"📅 Ippo date & time: **{dt_str}**.\nIniku ungalukku enna equipment rent-ku venum?"
        return f"📅 It's currently **{dt_str}**.\nWould you like to check equipment availability for today or tomorrow?"

    # Simple arithmetic helper (e.g. "500 * 3" or "1500 + 2000")
    math_m = re.fullmatch(r"\s*(\d+(?:\.\d+)?)\s*([+\-*/x×])\s*(\d+(?:\.\d+)?)\s*\??\s*", low)
    if math_m:
        a, op, b = float(math_m.group(1)), math_m.group(2), float(math_m.group(3))
        if op in ("+",):
            ans = a + b
        elif op in ("-",):
            ans = a - b
        elif op in ("*", "x", "×"):
            ans = a * b
        elif op == "/" and b != 0:
            ans = a / b
        else:
            ans = None
        if ans is not None:
            ans_str = f"{int(ans):,}" if ans == int(ans) else f"{ans:,.2f}"
            return f"🧮 **{a:g} {op} {b:g} = {ans_str}**\n\nWant me to calculate a rental estimate for any equipment?"

    # Questions about pricing range / catalog overview
    if re.search(r"\b(price\s*range|starting\s*price|cheapest|lowest|budget|how\s+many\s+items|catalog|menu|options)\b", low):
        if lang == "ta":
            return (
                f"📊 **EquipAI கேட்டலாக் சுருக்கம் ({total_items} சாதனங்கள்):**\n\n"
                f"• **வாடகை விலை:** ₹{min_price:,}/நாள் முதல் ₹{max_price:,}/நாள் வரை\n"
                "• **பிரிவுகள்:** லேப்டாப்கள், கேமராக்கள் & ட்ரோன்கள், கேமிங் கன்சோல்கள், ஸ்மார்ட்போன்கள், ஹெட்போன்கள், புரொஜக்டர்கள், ஆடியோ/மைக்குகள்\n"
                "• **சலுகைகள்:** 10% முதல் 25% வரை உடனடி தள்ளுபடி (கூப்பன்கள்: `FIRSTRENT`, `WEEKEND20`, `LONGSTAY25`)\n\n"
                "👉 எந்த பிரிவை பார்க்க விரும்புகிறீர்கள்?"
            )
        if lang == "tanglish":
            return (
                f"📊 **EquipAI Catalog Overview ({total_items} items):**\n\n"
                f"• **Price range:** ₹{min_price:,}/day la irundhu ₹{max_price:,}/day varai\n"
                "• **Categories:** Laptops, Cameras & Drones, Gaming/VR, Smartphones/iPads, Headphones, Projectors, Audio/Mics\n"
                "• **Offers:** 10%–25% OFF coupons (`FIRSTRENT`, `WEEKEND20`, `LONGSTAY25`)\n\n"
                "👉 Edha pathi therinjukanum? Solunga!"
            )
        return (
            f"📊 **EquipAI Catalog Overview ({total_items} items):**\n\n"
            f"• **Daily Rates:** Starting from **₹{min_price:,}/day** up to **₹{max_price:,}/day**\n"
            "• **Categories:** Laptops, Cameras & Drones, Gaming/VR, Smartphones/iPads, Headphones, 4K Projectors, Studio Audio/Mics\n"
            "• **Offers:** Save 10%–25% with `FIRSTRENT`, `WEEKEND20`, or `LONGSTAY25`\n\n"
            "👉 Pick a category or tell me your budget & use case!"
        )

    # Helpful universal response acknowledging the question in user's exact language
    if lang == "ta":
        return (
            f"🤖 உங்கள் கேள்வியை (**“{text[:80]}”**) நான் பார்த்தேன்!\n\n"
            f"நான் **EquipAI வாடகை உதவியாளர்** — என்னால் **{total_items} சாதனங்கள்** (லேப்டாப்கள், கேமராக்கள், ட்ரோன்கள், கேமிங், ஆடியோ, புரொஜக்டர்கள், மொபைல்கள்) பற்றி பதில் சொல்லவும், விலை ஒப்பிடவும், உடனே புக் செய்யவும் முடியும்.\n\n"
            "நீங்கள் கேட்கலாம்:\n"
            "• *“எல்லா லேப்டாப் லிஸ்ட்டும் காட்டு”*\n"
            "• *“MacBook Air M2 விலை என்ன?”*\n"
            "• *“ஆஃபர் இருக்கா?”* / *“டெபாசிட் எவ்வளவு?”*\n"
            "• *“3 நாட்களுக்கு கேமரா வேண்டும்”*\n\n"
            "💡 *(AI ஜெனரல் பதில்களுக்கு மேல் உள்ள **Hybrid NLP / Gemini AI** பட்டனை கிளிக் செய்து இலவச Gemini API Key சேர்க்கலாம்.)*"
        )
    if lang == "tanglish":
        return (
            f"🤖 Neenga kettadha (**“{text[:80]}”**) purinjukitten!\n\n"
            f"Naan **EquipAI Rental Assistant** — namma catalog-la irukura **{total_items} gear** (Laptops, Cameras, Drones, Gaming/VR, Phones, Projectors, Audio/Mics) pathi **enna kettalum** reply pannuven!\n\n"
            "Example questions try pannunga:\n"
            "• *“ellam laptop list sollu”* / *“drone rate evlo?”*\n"
            "• *“offer irukka?”* / *“security deposit evlo?”*\n"
            "• *“booking cancel panna refund varuma?”*\n"
            "• *“coding-ku 3 days laptop venum”*\n\n"
            "💡 *(Full general AI chat-ku mela irukura **Hybrid NLP** pill-ah click panni free **Gemini API key** add pannalam.)*"
        )
    return (
        f"🤖 I received your message (**“{text[:80]}”**)!\n\n"
        f"I'm **EquipAI Assistant** — I can search **{total_items} rental items** (₹{min_price:,}–₹{max_price:,}/day), compare specs, share promo codes, answer policy questions, track/cancel bookings, and complete bookings in English, Tamil, or Tanglish.\n\n"
        "Try asking:\n"
        "• *“Show all laptops”* or *“Best camera for vlogging”*\n"
        "• *“MacBook Air M2 rate?”* or *“DJI drone specs”*\n"
        "• *“Active offers?”*, *“Security deposit?”*, *“Delivery timings?”*\n\n"
        "💡 *(Want open-ended AI answers on any topic? Click the **Hybrid NLP** button in the top bar to add a free Google Gemini API key.)*"
    )

