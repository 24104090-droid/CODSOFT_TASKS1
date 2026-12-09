import json
import urllib.request
import re

with open("equipment_rental_ai/data/equipment.json", "r", encoding="utf-8") as f:
    items = json.load(f)

print(f"Checking {len(items)} items...")

results = []
for i in items:
    img = i.get("image", "")
    match = re.search(r"photo-([0-9a-zA-Z-]+)\?", img)
    photo_id = match.group(1) if match else None
    results.append({
        "id": i["id"],
        "name": i["name"],
        "category": i["category"],
        "image": img,
        "photo_id": photo_id
    })

print(f"Total checked: {len(results)}")
with open("tools/photo_ids.json", "w", encoding="utf-8") as out:
    json.dump(results, out, indent=2)
print("Saved tools/photo_ids.json")
