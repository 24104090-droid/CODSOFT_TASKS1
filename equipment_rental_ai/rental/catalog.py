"""Equipment catalogue + availability lookups."""
import json
from pathlib import Path

CATEGORIES = [
    {"id": "laptop", "label": "Laptops", "icon": "💻"},
    {"id": "smartphone", "label": "Smartphones", "icon": "📱"},
    {"id": "headphones", "label": "Headphones", "icon": "🎧"},
    {"id": "camera", "label": "Cameras", "icon": "📷"},
    {"id": "gaming", "label": "Gaming devices", "icon": "🎮"},
    {"id": "projector", "label": "Projectors", "icon": "📽️"},
    {"id": "audio", "label": "Speakers / Microphones", "icon": "🎤"},
]


class Catalog:
    def __init__(self, path, db):
        self.db = db
        self.items = json.loads(Path(path).read_text(encoding="utf-8"))
        for it in self.items:
            kind = it["specs"].get("Type", "").lower()
            it["subtype"] = "microphone" if "microphone" in kind else "speaker" if "speaker" in kind else None
        self.by_id = {i["id"]: i for i in self.items}
        self.brands = sorted({i["brand"] for i in self.items})
        self.cat_by_id = {c["id"]: c for c in CATEGORIES}

    def label(self, cat):
        return self.cat_by_id[cat]["label"]

    def units_free(self, item, start=None, end=None):
        if not start:
            return item["stock"]
        return item["stock"] - self.db.booked_count(item["id"], start, end or start)

    def brand_categories(self, brand):
        return {i["category"] for i in self.items if i["brand"].lower() == brand.lower()}
