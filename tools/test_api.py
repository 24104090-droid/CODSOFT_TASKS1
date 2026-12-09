import urllib.request
import json

req = urllib.request.urlopen("http://127.0.0.1:5000/api/equipment")
data = json.loads(req.read().decode("utf-8"))
print(f"Total equipment returned: {len(data)}")
for item in data:
    if item["id"].startswith("PHN"):
        print(f"  {item['id']} | {item['name']} | image: {item['image']}")
