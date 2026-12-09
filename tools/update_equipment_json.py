import json

json_path = "equipment_rental_ai/data/equipment.json"
with open(json_path, "r", encoding="utf-8") as f:
    items = json.load(f)

updated_count = 0
for it in items:
    eid = it.get("id")
    if eid in ("PHN-001", "PHN-002", "PHN-003", "PHN-004", "PHN-005", "PHN-006", "PHN-007"):
        old_img = it.get("image")
        new_img = f"/equipment/{eid}.jpg"
        it["image"] = new_img
        updated_count += 1
        print(f"Updated {eid} ({it.get('name')}): {old_img} -> {new_img}")

with open(json_path, "w", encoding="utf-8") as f:
    json.dump(items, f, indent=2, ensure_ascii=False)

print(f"\nSuccessfully updated {updated_count} items in {json_path}")
