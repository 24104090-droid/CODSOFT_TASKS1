"""Promotional offers and discount engine for EquipAI."""
from datetime import datetime

OFFERS_CATALOG = [
    {
        "code": "FIRSTRENT",
        "title": "🎉 First Time User Special",
        "discount_percent": 15,
        "max_discount": 1000,
        "min_days": 1,
        "description": "Flat 15% discount (up to ₹1,000) for your rental. Welcome to EquipAI!",
        "badge": "15% OFF",
        "category": None
    },
    {
        "code": "WEEKEND20",
        "title": "🔥 Weekend Creator Blast",
        "discount_percent": 20,
        "max_discount": 1500,
        "min_days": 2,
        "description": "20% off (up to ₹1,500) on rentals for 2+ days on Cameras, Audio & Consoles.",
        "badge": "20% OFF",
        "category": None
    },
    {
        "code": "STUDENT15",
        "title": "🎓 Student Tech Grant",
        "discount_percent": 15,
        "max_discount": 800,
        "min_days": 1,
        "description": "Special 15% discount for students on Laptops and Gaming gear.",
        "badge": "15% OFF",
        "category": None
    },
    {
        "code": "LONGSTAY25",
        "title": "🌟 Long Rental Mega Saver",
        "discount_percent": 25,
        "max_discount": 3000,
        "min_days": 5,
        "description": "25% discount (up to ₹3,000) for bookings of 5 days or longer.",
        "badge": "25% OFF",
        "category": None
    },
    {
        "code": "CREATOR10",
        "title": "📸 Creator Studio Pass",
        "discount_percent": 10,
        "max_discount": 1200,
        "min_days": 1,
        "description": "10% instant off on all Cameras, Drones, Audio & Projectors.",
        "badge": "10% OFF",
        "category": None
    }
]


def get_all_offers():
    """Return list of active promotional offers."""
    return OFFERS_CATALOG


def validate_and_apply_promo(code, base_total, days=1, category=None):
    """Validate a promo code and compute discount amount."""
    if not code:
        return {"valid": False, "error": "No promo code provided"}
    cleaned = code.strip().upper()
    offer = next((o for o in OFFERS_CATALOG if o["code"] == cleaned), None)
    if not offer:
        return {"valid": False, "error": f"Invalid promo code '{code}'. Try WEEKEND20 or FIRSTRENT."}

    if days < offer["min_days"]:
        return {
            "valid": False,
            "error": f"Promo code '{offer['code']}' requires a minimum rental period of {offer['min_days']} day(s)."
        }

    pct = offer["discount_percent"]
    calculated = int(base_total * (pct / 100.0))
    discount = min(calculated, offer["max_discount"])
    final_total = max(0, base_total - discount)

    return {
        "valid": True,
        "code": offer["code"],
        "title": offer["title"],
        "discount_percent": pct,
        "discount_amount": discount,
        "original_total": base_total,
        "final_total": final_total,
        "message": f"Applied '{offer['code']}' successfully! You saved ₹{discount:,} ({pct}% off)."
    }
