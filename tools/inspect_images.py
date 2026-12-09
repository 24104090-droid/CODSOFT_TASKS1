import json

with open("equipment_rental_ai/data/equipment.json", "r", encoding="utf-8") as f:
    items = json.load(f)

lines = []
lines.append(f"Total equipment: {len(items)}\n")
for i in items:
    lines.append(f"{i['id']:<8} | {i['category']:<12} | {i['name']:<45} | {i.get('image', 'NO_IMAGE')}")

with open("tools/catalog_summary.txt", "w", encoding="utf-8") as out:
    out.write("\n".join(lines))

print("Wrote to tools/catalog_summary.txt")
