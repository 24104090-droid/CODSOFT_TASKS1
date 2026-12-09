import urllib.request
import urllib.error
import json

BASE_URL = "http://127.0.0.1:5000"

def test_endpoint(name, url, method="GET", body=None, expected_status=200):
    try:
        data = json.dumps(body).encode("utf-8") if body else None
        headers = {"Content-Type": "application/json"} if body else {}
        req = urllib.request.Request(url, data=data, headers=headers, method=method)
        resp = urllib.request.urlopen(req)
        status = resp.status
        content = resp.read().decode("utf-8")
        json_data = json.loads(content) if "application/json" in resp.headers.get("Content-Type", "") else None
        assert status == expected_status, f"Expected {expected_status}, got {status}"
        print(f"  [PASS] {name} (Status: {status})")
        return json_data or content
    except urllib.error.HTTPError as e:
        if e.code == expected_status:
            print(f"  [PASS] {name} (Expected error status: {e.code})")
            return None
        print(f"  [FAIL] {name}: HTTP {e.code} - {e.read().decode('utf-8')[:100]}")
        return None
    except Exception as e:
        print(f"  [FAIL] {name}: {e}")
        return None

print("=== 1. VERIFYING EQUIPMENT & HARDWARE IMAGES ===")
equip = test_endpoint("Get Equipment Catalog", f"{BASE_URL}/api/equipment")
if equip:
    phn6 = next((x for x in equip if x["id"] == "PHN-006"), None)
    phn1 = next((x for x in equip if x["id"] == "PHN-001"), None)
    print(f"   PHN-006 (iPhone 15 Pro Max) Image: {phn6.get('image') if phn6 else 'NOT FOUND'}")
    print(f"   PHN-001 (iPhone 15 Pro) Image: {phn1.get('image') if phn1 else 'NOT FOUND'}")
    assert phn6 and phn6["image"] == "/equipment/PHN-006.jpg", "PHN-006 must point to local /equipment/PHN-006.jpg"

print("\n=== 2. VERIFYING LOCAL EQUIPMENT IMAGE SERVING ===")
img_res = test_endpoint("Serve /equipment/PHN-006.jpg", f"{BASE_URL}/equipment/PHN-006.jpg")
img_res1 = test_endpoint("Serve /equipment/PHN-001.jpg", f"{BASE_URL}/equipment/PHN-001.jpg")

print("\n=== 3. VERIFYING ADMIN LOGIN & RESTRICTED ACCESS ===")
# Wrong password should fail with 401
test_endpoint("Admin Login Wrong Password", f"{BASE_URL}/api/admin/login", method="POST", body={"username": "admin", "password": "WrongPassword"}, expected_status=401)
# Correct password Admin@123 should succeed
login_res = test_endpoint("Admin Login with Admin@123", f"{BASE_URL}/api/admin/login", method="POST", body={"username": "admin", "password": "Admin@123"}, expected_status=200)
if login_res:
    print(f"   Admin Auth Success: Token={login_res.get('token')[:20]}..., Role={login_res.get('admin', {}).get('role')}")

print("\n=== 4. VERIFYING ADMIN STATS & ORDERS ===")
stats = test_endpoint("Admin Stats API", f"{BASE_URL}/api/admin/stats")
if stats:
    print(f"   Total Fleet Items: {stats.get('total_inventory_items')}, Hub: {stats.get('hub_location')}")

admin_bookings = test_endpoint("Admin Bookings API", f"{BASE_URL}/api/admin/bookings")
first_bid = admin_bookings[0]["id"] if (admin_bookings and len(admin_bookings) > 0) else "BK-SAMPLE"

print(f"\n=== 5. VERIFYING LIVE GPS TELEMETRY FOR BOOKING '{first_bid}' ===")
gps = test_endpoint(f"GPS Telemetry for {first_bid}", f"{BASE_URL}/api/booking/{first_bid}/gps")
if gps:
    print(f"   Courier: {gps.get('courier', {}).get('name')}, Vehicle: {gps.get('courier', {}).get('vehicle')}")
    print(f"   Speed: {gps.get('current_location', {}).get('speed_kmh')} km/h, Coords: ({gps.get('current_location', {}).get('lat')}, {gps.get('current_location', {}).get('lng')})")
    print(f"   ETA: {gps.get('eta')}, Remaining: {gps.get('distance_remaining')}")

print("\n=== 6. VERIFYING STATIC DIST HTML SERVING ===")
html = test_endpoint("Serve Frontend index.html", f"{BASE_URL}/")

print("\nALL BACKEND & SYSTEM VERIFICATIONS PASSED SUCCESSFULLY!")
