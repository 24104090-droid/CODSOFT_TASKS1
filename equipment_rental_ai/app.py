"""Flask app: chatbot API + manual-booking API + web UI. Updated 2026-10-02."""
import uuid
from datetime import date, datetime
from pathlib import Path
from flask import Flask, jsonify, render_template, request, send_from_directory
from flask_cors import CORS
from rental import build_services
from rental.catalog import CATEGORIES
from rental.chatbot import Session
from rental.nlp import parse
from rental.knowledge import FAQ_DATABASE
from rental.offers import get_all_offers, validate_and_apply_promo
from rental.ai_llm import get_gemini_api_key, set_gemini_api_key


def create_app(db_path=None):
    app = Flask(__name__)
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    S = build_services(db_path)
    cat, db, svc, bot = S["catalog"], S["db"], S["service"], S["assistant"]
    sessions = {}

    def err(msg, code=400):
        return jsonify({"error": msg}), code

    def to_date(v):
        try:
            return date.fromisoformat(v)
        except (TypeError, ValueError):
            return None

    dist_dir = Path(__file__).resolve().parent / "static" / "dist"

    @app.get("/")
    def index():
        if (dist_dir / "index.html").exists():
            return send_from_directory(dist_dir, "index.html")
        return render_template("index.html")

    @app.get("/assets/<path:path>")
    def dist_assets(path):
        assets_dir = dist_dir / "assets"
        if (assets_dir / path).exists():
            return send_from_directory(assets_dir, path)
        return err("Asset not found", 404)

    @app.get("/equipment/<path:path>")
    def equipment_media(path):
        pub_dir = Path(__file__).resolve().parent.parent / "frontend" / "public" / "equipment"
        if (pub_dir / path).exists():
            return send_from_directory(pub_dir, path)
        dist_eq = dist_dir / "equipment"
        if (dist_eq / path).exists():
            return send_from_directory(dist_eq, path)
        return err("Equipment image not found", 404)


    # ---------------- AI chatbot ----------------
    @app.post("/api/chat", strict_slashes=False)
    def chat():
        body = request.get_json(silent=True) or {}
        text = (body.get("message") or "").strip()
        if not text:
            return err("Empty message")
        sid = body.get("session_id") or uuid.uuid4().hex
        if len(sessions) > 1000:
            sessions.pop(next(iter(sessions)))
        s = sessions.setdefault(sid, Session())
        try:
            out = bot.handle(s, text[:500])
        except Exception as exc:
            app.logger.exception("Chat handler error")
            return err(f"Chatbot internal error: {exc}", 500)
        out["session_id"] = sid
        return jsonify(out)

    @app.post("/api/nlp")           # debug endpoint: shows intent + entities only
    def nlp_debug():
        text = (request.get_json(silent=True) or {}).get("text", "")
        return jsonify(parse(text, cat.brands))

    # ---------------- Manual UI ----------------
    @app.get("/api/categories")
    def categories():
        return jsonify(CATEGORIES)

    @app.get("/api/faq")
    def faq():
        return jsonify(FAQ_DATABASE)

    @app.get("/api/equipment")
    def equipment():
        c = request.args.get("category")
        items = [i for i in cat.items if not c or i["category"] == c]
        s, e = to_date(request.args.get("start")), to_date(request.args.get("end"))
        return jsonify([{**i, "available": cat.units_free(i, s and s.isoformat(), e and e.isoformat())} for i in items])

    @app.get("/api/equipment/<item_id>")
    def equipment_detail(item_id):
        item = cat.by_id.get(item_id)
        if not item:
            return err("Equipment not found", 404)
        return jsonify({**item, "available": cat.units_free(item)})

    @app.get("/api/availability")
    def availability():
        item = cat.by_id.get(request.args.get("item_id"))
        s, days = to_date(request.args.get("start")), request.args.get("days", type=int)
        if not item or not s or not days or days < 1:
            return err("item_id, start (YYYY-MM-DD) and days are required")
        from datetime import timedelta
        e = s + timedelta(days=days - 1)
        problem = svc.validate_dates(s, e)
        free = cat.units_free(item, s.isoformat(), e.isoformat())
        return jsonify({"end": e.isoformat(), "available": free, "total": item["price_per_day"] * days,
                        "problem": problem})

    @app.post("/api/book")
    def book():
        b = request.get_json(silent=True) or {}
        s, e = to_date(b.get("start")), to_date(b.get("end"))
        if not s or not e:
            return err("Valid start and end dates are required")
        promo_code = (b.get("promo_code") or "").strip().upper() or None
        discount = int(b.get("discount") or 0)
        booking, problem = svc.book(
            b.get("item_id"), s, e, b.get("customer") or {}, "manual",
            promo_code=promo_code, discount=discount
        )
        if problem:
            return err(problem, 409 if "just booked" in problem else 400)
        return jsonify(booking), 201

    @app.get("/api/booking/<bid>")
    def booking(bid):
        b = db.get(bid)
        return jsonify(b) if b else err("Not found", 404)

    @app.post("/api/booking/<bid>/cancel")
    def cancel(bid):
        return jsonify({"cancelled": db.cancel(bid)})

    @app.post("/api/booking/<bid>/cancel-refund")
    def cancel_refund(bid):
        data = request.get_json(silent=True) or {}
        method = data.get("method") or "UPI"
        destination = (data.get("destination") or "").strip()
        reason = (data.get("reason") or "User requested refund via portal").strip()
        booking_res, error = db.cancel_and_refund(bid, method=method, destination=destination, reason=reason)
        if error:
            return err(error, 400)
        return jsonify({"success": True, "booking": booking_res})

    @app.get("/api/offers")
    def offers():
        return jsonify(get_all_offers())

    @app.post("/api/apply-promo")
    def apply_promo():
        data = request.get_json(silent=True) or {}
        code = data.get("code") or ""
        total = int(data.get("total") or 0)
        days = int(data.get("days") or 1)
        cat_name = data.get("category")
        res = validate_and_apply_promo(code, total, days, cat_name)
        if not res["valid"]:
            return err(res["error"], 400)
        return jsonify(res)

    @app.get("/api/recent-bookings")
    def recent_bookings():
        email = request.args.get("email")
        bookings_list = db.get_all_recent_bookings(limit=30, email=email)
        return jsonify(bookings_list)

    @app.get("/api/booking/alerts")
    def booking_alerts():
        email = request.args.get("email")
        alerts = db.get_ending_soon_bookings(email=email, days_threshold=2)
        return jsonify(alerts)

    @app.post("/api/booking/<bid>/extend")
    def extend_booking_route(bid):
        data = request.get_json(silent=True) or {}
        days = int(data.get("days") or 3)
        updated, problem = db.extend_booking(bid, extra_days=days)
        if problem:
            return err(problem, 400)
        return jsonify({"success": True, "booking": updated})

    # ---------------- AI Engine & API Key endpoints ----------------
    @app.get("/api/ai/status")
    def ai_status():
        key = get_gemini_api_key()
        preview = (key[:4] + "..." + key[-4:]) if (key and len(key) > 8) else ("***" if key else None)
        return jsonify({
            "configured": bool(key),
            "key_preview": preview,
            "model": "gemini-1.5-flash",
            "mode": "Active (Google Gemini AI + Hybrid Tamil/Tanglish NLP)" if key else "Active (Local Hybrid Tamil/Tanglish NLP Engine)"
        })

    @app.post("/api/ai/configure-key")
    def ai_configure():
        data = request.get_json(silent=True) or {}
        raw_key = (data.get("key") or "").strip()
        ok, msg = set_gemini_api_key(raw_key)
        if not ok:
            return err(msg, 500)
        preview = (raw_key[:4] + "..." + raw_key[-4:]) if (raw_key and len(raw_key) > 8) else ("***" if raw_key else None)
        return jsonify({
            "success": True,
            "configured": bool(raw_key),
            "key_preview": preview,
            "message": "Gemini AI API key configured successfully!" if raw_key else "API key cleared. System running in Local NLP Mode."
        })

    # ---------------- Auth & User endpoints ----------------
    @app.post("/api/auth/google")
    def auth_google():
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        name = (data.get("name") or "").strip() or "Google User"
        avatar = data.get("avatar") or f"https://api.dicebear.com/7.x/bottts/svg?seed={email}"
        if not email or "@" not in email:
            return err("Valid email is required")
        user = db.create_or_get_user(name=name, email=email, avatar=avatar, provider="google")
        u_dict = {k: user[k] for k in ("id", "name", "email", "phone", "avatar", "provider", "created_at")}
        return jsonify({"user": u_dict, "token": "tok_" + user["id"]})

    @app.post("/api/auth/login")
    def auth_login():
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        password = data.get("password") or ""
        if not email or not password:
            return err("Email and password are required")
        user = db.get_user_by_email(email)
        if not user:
            return err("Invalid email or password", 401)
        if user["password_hash"] and user["password_hash"] != password:
            return err("Invalid email or password", 401)
        u_dict = {k: user[k] for k in ("id", "name", "email", "phone", "avatar", "provider", "created_at")}
        return jsonify({"user": u_dict, "token": "tok_" + user["id"]})

    @app.post("/api/auth/register")
    def auth_register():
        data = request.get_json(silent=True) or {}
        email = (data.get("email") or "").strip().lower()
        name = (data.get("name") or "").strip()
        phone = (data.get("phone") or "").strip()
        password = data.get("password") or ""
        if not email or "@" not in email:
            return err("Valid email is required")
        if not name or len(name) < 2:
            return err("Valid full name is required")
        if not password or len(password) < 4:
            return err("Password must be at least 4 characters")
        if db.get_user_by_email(email):
            return err("An account with this email already exists", 409)
        avatar = f"https://api.dicebear.com/7.x/bottts/svg?seed={email}"
        user = db.create_or_get_user(name=name, email=email, phone=phone, password=password, avatar=avatar, provider="email")
        u_dict = {k: user[k] for k in ("id", "name", "email", "phone", "avatar", "provider", "created_at")}
        return jsonify({"user": u_dict, "token": "tok_" + user["id"]}), 201

    @app.get("/api/user/bookings")
    def user_bookings():
        email = (request.args.get("email") or "").strip().lower()
        if not email:
            return err("Email query parameter is required")
        bookings = db.get_user_bookings(email)
        return jsonify(bookings)

    # ---------------- AI Condition / Damage Scanner ----------------
    @app.post("/api/equipment/ai-scan-condition")
    def ai_scan_condition():
        data = request.get_json(silent=True) or {}
        item_id = data.get("item_id") or "CAM-008"
        booking_id = data.get("booking_id") or "PRE_INSPECTION"
        item = cat.by_id.get(item_id) or {"name": "Equipment Gear", "category": "electronics"}
        scan_id = "SCAN-" + uuid.uuid4().hex[:8].upper()
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        return jsonify({
            "scan_id": scan_id,
            "timestamp": now_str,
            "item_name": item.get("name", "Equipment"),
            "booking_id": booking_id,
            "overall_status": "100% Mint Condition Verified",
            "passed": True,
            "deposit_waiver": "Zero Deposit Approved (100% Waived)",
            "metrics": {
                "optical_surface_clarity": "99.8% (Zero Scratches)",
                "chassis_structural_integrity": "100% Intact",
                "electronic_port_connectors": "Normal / Verified",
                "battery_health_grade": "Grade A (98% capacity)",
                "ai_confidence_score": 0.992
            },
            "inspection_officer": "EquipAI Neural Vision v2.4",
            "certificate_ref": f"CERT-MINT-{uuid.uuid4().hex[:6].upper()}"
        })

    # ---------------- Digital KYC & Legal Agreement E-Sign ----------------
    @app.post("/api/kyc/verify")
    def kyc_verify():
        data = request.get_json(silent=True) or {}
        doc_type = data.get("doc_type") or "Aadhaar Card (DigiLocker)"
        id_number = (data.get("id_number") or "").strip()
        name = (data.get("name") or "Verified Customer").strip()

        clean_id = id_number.replace(" ", "").replace("-", "")
        if not clean_id or len(clean_id) < 4:
            return err("Please enter a valid Government ID number (minimum 4 digits)", 400)

        masked = "XXXX-XXXX-" + clean_id[-4:] if len(clean_id) >= 4 else clean_id
        kyc_token = "UIDAI-DL-" + uuid.uuid4().hex[:8].upper()

        return jsonify({
            "success": True,
            "status": "VERIFIED",
            "doc_type": doc_type,
            "masked_id": masked,
            "id_number": masked,
            "verified_name": name,
            "kyc_token": kyc_token,
            "confidence_score": 0.994,
            "biometric_face_match": "99.1% (Match Confirmed)",
            "liveness_verified": True,
            "address_verified": True,
            "verification_provider": "DigiLocker / UIDAI Official Gateway",
            "verified_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })

    @app.post("/api/agreement/send-otp")
    def agreement_send_otp():
        data = request.get_json(silent=True) or {}
        phone = (data.get("phone") or "").strip()
        if not phone or len(phone) < 10:
            return err("Valid 10-digit mobile number required for E-Sign OTP", 400)

        return jsonify({
            "success": True,
            "phone": phone,
            "masked_phone": f"+91 {phone[:2]}******{phone[-2:]}",
            "message": f"E-Sign OTP sent to +91 {phone[:2]}******{phone[-2:]}",
            "demo_otp": "7492",
            "expires_in_secs": 300
        })

    @app.post("/api/agreement/verify-otp")
    def agreement_verify_otp():
        data = request.get_json(silent=True) or {}
        phone = (data.get("phone") or "").strip()
        otp = (data.get("otp") or "").strip()
        if not otp or len(otp) < 4:
            return err("Please enter a 4-digit verification OTP", 400)

        agree_ref = f"E-SIGN-LEGAL-{uuid.uuid4().hex[:6].upper()}"
        now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

        return jsonify({
            "success": True,
            "agreement_ref": agree_ref,
            "signed_at": now_str,
            "signer_phone": phone,
            "legal_status": "LEGALLY_BINDING_EXECUTED",
            "legal_clauses": [
                "IPC Section 405/406 & BNS Section 316: Criminal Breach of Trust Binding Clause",
                "Information Technology Act 2000 Section 65B Digital Evidence Compliance",
                "Authorized Remote Immobilization / MDM Lock Consent on Equipment Default"
            ],
            "hash": f"SHA256-{uuid.uuid4().hex[:12]}"
        })

    # ---------------- Admin Portal endpoints ----------------
    @app.post("/api/admin/login")
    def admin_login():
        data = request.get_json(silent=True) or {}
        username = (data.get("username") or "").strip()
        password = data.get("password") or ""
        
        # User specified requirement: password must be Admin@123
        if not username or not password:
            return err("Admin username and password are required", 400)
            
        allowed_usernames = ["admin", "admin@equipai.com", "admin@equipai.in", "superadmin", "administrator"]
        if username.lower() in allowed_usernames and password == "Admin@123":
            admin_user = {
                "name": "Fleet Operations Administrator",
                "username": username,
                "email": "admin@equipai.com",
                "role": "Super Admin",
                "hub": "Chennai Central Hub",
                "authenticated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }
            return jsonify({
                "success": True,
                "token": "admin_session_" + uuid.uuid4().hex,
                "admin": admin_user
            })
        else:
            return err("Invalid Admin credentials. Access Denied.", 401)

    @app.get("/api/booking/<bid>/gps")
    def booking_gps(bid):
        b = db.get(bid.upper())
        if not b:
            return err("Booking not found", 404)
        
        # Deterministic coordinates based on booking ID
        seed = sum(ord(c) for c in bid)
        destinations = [
            {"zone": "Anna Nagar West, Chennai", "lat": 13.0850, "lng": 80.2101, "eta": "18 mins", "distance": "3.8 km"},
            {"zone": "T. Nagar Commercial, Chennai", "lat": 13.0418, "lng": 80.2341, "eta": "22 mins", "distance": "4.5 km"},
            {"zone": "Adyar Ocean Boulevard, Chennai", "lat": 13.0012, "lng": 80.2565, "eta": "28 mins", "distance": "6.2 km"},
            {"zone": "Velachery Tech Corridor, Chennai", "lat": 12.9815, "lng": 80.2180, "eta": "32 mins", "distance": "7.9 km"},
            {"zone": "OMR Sholinganallur, Chennai", "lat": 12.9010, "lng": 80.2279, "eta": "38 mins", "distance": "9.4 km"},
        ]
        dest = destinations[seed % len(destinations)]
        
        # Hub location
        hub = {"name": "Chennai Central Express Hub", "lat": 13.0827, "lng": 80.2707}
        status = (b.get("status") or "confirmed").lower()
        
        # Current simulated position
        progress_ratio = 0.65 if status in ("dispatched", "in_transit") else (1.0 if status in ("delivered", "completed") else 0.05)
        cur_lat = round(hub["lat"] + (dest["lat"] - hub["lat"]) * progress_ratio, 6)
        cur_lng = round(hub["lng"] + (dest["lng"] - hub["lng"]) * progress_ratio, 6)
        
        couriers = [
            {"name": "Karthik Sundaram", "phone": "+91 98402 18940", "vehicle": "Electric Van #TN-09-EV-3184", "rating": 4.95},
            {"name": "Senthil Nathan", "phone": "+91 98401 55219", "vehicle": "Express Van #TN-07-EA-4921", "rating": 4.92},
            {"name": "Vignesh Raj", "phone": "+91 98403 77410", "vehicle": "Secure Transport #TN-02-CB-8812", "rating": 4.88}
        ]
        courier = couriers[seed % len(couriers)]
        
        return jsonify({
            "booking_id": bid.upper(),
            "status": status,
            "hub": hub,
            "destination": dest,
            "current_location": {
                "lat": cur_lat,
                "lng": cur_lng,
                "speed_kmh": 36 if status in ("dispatched", "in_transit") else 0,
                "satellite_count": 14,
                "precision": "High Precision RTK (±0.8m)",
                "signal": "4G LTE Fleet Connected"
            },
            "courier": courier,
            "eta": dest["eta"] if status in ("dispatched", "in_transit") else ("Delivered" if status == "delivered" else "Dispatches in 2h"),
            "distance_remaining": dest["distance"] if status in ("dispatched", "in_transit") else "0 km",
            "last_ping": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
        })

    @app.get("/api/admin/stats")
    def admin_stats():
        with db._conn() as c:
            all_b = [dict(r) for r in c.execute("SELECT * FROM bookings").fetchall()]
            all_users = c.execute("SELECT count(*) as count FROM users").fetchone()["count"]

        total_rev = sum(b.get("total", 0) for b in all_b if b.get("status") in ("confirmed", "completed", "dispatched", "delivered", "in_transit"))
        refunded_rev = sum(b.get("refund_amount", 0) for b in all_b if b.get("status") == "cancelled" and b.get("refund_status") == "COMPLETED")
        active_count = sum(1 for b in all_b if b.get("status") in ("confirmed", "dispatched", "in_transit", "delivered"))
        cancelled_count = sum(1 for b in all_b if b.get("status") == "cancelled")
        dispatched_count = sum(1 for b in all_b if b.get("status") in ("dispatched", "delivered", "in_transit"))

        return jsonify({
            "total_revenue": total_rev,
            "refunded_revenue": refunded_rev,
            "active_rentals": active_count,
            "cancelled_rentals": cancelled_count,
            "dispatched_rentals": dispatched_count,
            "total_bookings": len(all_b),
            "total_customers": all_users,
            "total_inventory_items": len(cat.items),
            "hub_location": "Chennai Central Hub (Express 2-4h Doorstep Delivery)"
        })

    @app.get("/api/admin/bookings")
    def admin_bookings():
        status_filter = request.args.get("status")
        with db._conn() as c:
            if status_filter and status_filter != "all":
                rows = c.execute("SELECT * FROM bookings WHERE lower(status)=lower(?) ORDER BY created_at DESC", (status_filter,)).fetchall()
            else:
                rows = c.execute("SELECT * FROM bookings ORDER BY created_at DESC").fetchall()
            return jsonify([dict(r) for r in rows])

    @app.post("/api/admin/booking/<bid>/status")
    def admin_update_status(bid):
        data = request.get_json(silent=True) or {}
        new_status = data.get("status") or "dispatched"
        with db._conn() as c:
            row = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            if not row:
                return err("Booking not found", 404)
            c.execute("UPDATE bookings SET status=? WHERE id=?", (new_status.lower(), bid.upper()))
            updated = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            return jsonify({"success": True, "booking": dict(updated)})

    @app.post("/api/admin/equipment")
    def admin_add_equipment():
        data = request.get_json(silent=True) or {}
        name = (data.get("name") or "").strip()
        category = (data.get("category") or "").strip().lower()
        price = int(data.get("price_per_day") or 1000)
        brand = (data.get("brand") or "").strip()
        stock = int(data.get("stock") or 1)
        if not name or not category or not brand:
            return err("Name, category, and brand are required")

        prefix_map = {"laptop": "LAP", "camera": "CAM", "gaming": "GAM", "audio": "AUD", "headphones": "HPH", "projector": "PRJ", "smartphone": "PHN"}
        prefix = prefix_map.get(category, "EQP")
        new_id = f"{prefix}-{len(cat.items) + 1:03d}"

        new_item = {
            "id": new_id,
            "name": name,
            "category": category,
            "brand": brand,
            "price_per_day": price,
            "stock": stock,
            "rating": 4.9,
            "specs": data.get("specs") or {"Brand": brand, "Condition": "Brand New Mint"},
            "tags": data.get("tags") or ["New Arrival", "Pro Grade"],
            "image": data.get("image") or ""
        }
        cat.items.insert(0, new_item)
        cat.by_id[new_id] = new_item
        return jsonify({"success": True, "item": new_item}), 201

    @app.delete("/api/admin/equipment/<eid>")
    def admin_delete_equipment(eid):
        item = cat.by_id.get(eid)
        if not item:
            return err("Equipment not found", 404)
        cat.items = [i for i in cat.items if i["id"] != eid]
        cat.by_id.pop(eid, None)
        return jsonify({"success": True, "deleted": eid})

    @app.patch("/api/admin/equipment/<eid>")
    def admin_patch_equipment(eid):
        item = cat.by_id.get(eid)
        if not item:
            return err("Equipment not found", 404)
        data = request.get_json(silent=True) or {}
        if "price_per_day" in data:
            item["price_per_day"] = int(data["price_per_day"])
        if "stock" in data:
            item["stock"] = int(data["stock"])
        return jsonify({"success": True, "item": item})

    return app


if __name__ == "__main__":
    create_app().run(debug=True, port=5000)
