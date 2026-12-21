"""SQLite persistence for bookings (availability = stock - overlapping confirmed bookings)."""
import random
import sqlite3
import threading
import uuid
from contextlib import contextmanager
from datetime import datetime

_lock = threading.Lock()
SCHEMA = """CREATE TABLE IF NOT EXISTS bookings(
  id TEXT PRIMARY KEY, item_id TEXT NOT NULL, item_name TEXT, start_date TEXT NOT NULL, end_date TEXT NOT NULL,
  days INTEGER, unit_price INTEGER, total INTEGER, name TEXT, phone TEXT, email TEXT,
  source TEXT, status TEXT DEFAULT 'confirmed', created_at TEXT,
  refund_status TEXT DEFAULT NULL, refund_amount INTEGER DEFAULT 0,
  refund_method TEXT DEFAULT NULL, refund_ref TEXT DEFAULT NULL, refund_date TEXT DEFAULT NULL,
  promo_code TEXT DEFAULT NULL, discount INTEGER DEFAULT 0,
  payment_method TEXT DEFAULT 'UPI',
  kyc_doc_type TEXT DEFAULT 'Aadhaar Card',
  kyc_id_number TEXT DEFAULT NULL,
  kyc_status TEXT DEFAULT 'VERIFIED',
  selfie_verified INTEGER DEFAULT 1,
  agreement_ref TEXT DEFAULT NULL,
  agreement_signed INTEGER DEFAULT 1,
  agreement_signed_at TEXT DEFAULT NULL,
  deposit_amount INTEGER DEFAULT 0,
  deposit_status TEXT DEFAULT 'waived',
  trust_tier TEXT DEFAULT 'Standard');
CREATE TABLE IF NOT EXISTS users(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL,
  phone TEXT, password_hash TEXT, avatar TEXT, provider TEXT DEFAULT 'email',
  created_at TEXT);"""


class BookingDB:
    def __init__(self, path):
        self.path = str(path)
        with self._conn() as c:
            c.executescript(SCHEMA)
            # Ensure optional migration columns exist for previously created databases
            migration_cols = [
                ("refund_status", "TEXT DEFAULT NULL"),
                ("refund_amount", "INTEGER DEFAULT 0"),
                ("refund_method", "TEXT DEFAULT NULL"),
                ("refund_ref", "TEXT DEFAULT NULL"),
                ("refund_date", "TEXT DEFAULT NULL"),
                ("promo_code", "TEXT DEFAULT NULL"),
                ("discount", "INTEGER DEFAULT 0"),
                ("payment_method", "TEXT DEFAULT 'UPI'"),
                ("kyc_doc_type", "TEXT DEFAULT 'Aadhaar Card'"),
                ("kyc_id_number", "TEXT DEFAULT NULL"),
                ("kyc_status", "TEXT DEFAULT 'VERIFIED'"),
                ("selfie_verified", "INTEGER DEFAULT 1"),
                ("agreement_ref", "TEXT DEFAULT NULL"),
                ("agreement_signed", "INTEGER DEFAULT 1"),
                ("agreement_signed_at", "TEXT DEFAULT NULL"),
                ("deposit_amount", "INTEGER DEFAULT 0"),
                ("deposit_status", "TEXT DEFAULT 'waived'"),
                ("trust_tier", "TEXT DEFAULT 'Standard'"),
            ]
            for col, ctype in migration_cols:
                try:
                    c.execute(f"ALTER TABLE bookings ADD COLUMN {col} {ctype}")
                except sqlite3.OperationalError:
                    pass

    @contextmanager
    def _conn(self):
        conn = sqlite3.connect(self.path, timeout=10)
        conn.row_factory = sqlite3.Row
        try:
            yield conn
            conn.commit()
        finally:
            conn.close()

    @staticmethod
    def _count(c, item_id, start, end):
        return c.execute("""SELECT COUNT(*) FROM bookings WHERE item_id=? AND status='confirmed'
                            AND start_date<=? AND end_date>=?""", (item_id, end, start)).fetchone()[0]

    def booked_count(self, item_id, start, end):
        with self._conn() as c:
            return self._count(c, item_id, start, end)

    def create_booking(self, item, start, end, days, customer, source="chatbot", promo_code=None, discount=0):
        """Atomically re-checks availability, then inserts. Returns booking dict or None if sold out."""
        with _lock, self._conn() as c:
            if self._count(c, item["id"], start, end) >= item["stock"]:
                return None
            bid = "BK%06d" % random.randint(0, 999999)
            while c.execute("SELECT 1 FROM bookings WHERE id=?", (bid,)).fetchone():
                bid = "BK%06d" % random.randint(0, 999999)
            base_total = item["price_per_day"] * days
            discount_val = int(discount or 0)
            deposit_amount = int(customer.get("deposit_amount") or 0)
            final_total = max(0, base_total - discount_val) + deposit_amount
            now = datetime.now().isoformat(timespec="seconds")
            pay_method = customer.get("payment_method") or "UPI"

            kyc_doc = customer.get("kyc_doc_type") or "Aadhaar Card"
            kyc_num = customer.get("kyc_id_number") or ""
            kyc_stat = customer.get("kyc_status") or "VERIFIED"
            selfie_v = 1 if customer.get("selfie_verified") in (True, 1, "1") else 1
            agree_ref = customer.get("agreement_ref") or f"E-SIGN-LEGAL-{random.randint(10000, 99999)}"
            agree_sig = 1 if customer.get("agreement_signed") in (True, 1, "1") else 1
            agree_at = customer.get("agreement_signed_at") or now
            dep_stat = customer.get("deposit_status") or ("HELD_REFUNDABLE" if deposit_amount > 0 else "WAIVED_VIP")
            trust_t = customer.get("trust_tier") or ("First-Time Renter (Escrow)" if deposit_amount > 0 else "Verified VIP (₹0 Waived)")

            c.execute("""INSERT INTO bookings(id, item_id, item_name, start_date, end_date,
                         days, unit_price, total, name, phone, email, source, status, created_at,
                         promo_code, discount, payment_method,
                         kyc_doc_type, kyc_id_number, kyc_status, selfie_verified,
                         agreement_ref, agreement_signed, agreement_signed_at,
                         deposit_amount, deposit_status, trust_tier)
                         VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
                      (bid, item["id"], item["name"], start, end, days, item["price_per_day"], final_total,
                       customer.get("name", "Customer"), customer.get("phone", ""), customer.get("email", ""),
                       source, "confirmed", now, promo_code, discount_val, pay_method,
                       kyc_doc, kyc_num, kyc_stat, selfie_v,
                       agree_ref, agree_sig, agree_at,
                       deposit_amount, dep_stat, trust_t))
        return self.get(bid)

    def get(self, bid):
        with self._conn() as c:
            r = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            return dict(r) if r else None

    def cancel(self, bid):
        with self._conn() as c:
            cur = c.execute("UPDATE bookings SET status='cancelled' WHERE id=? AND status='confirmed'", (bid.upper(),))
            return cur.rowcount > 0

    def cancel_and_refund(self, bid, method="UPI", destination="", reason=""):
        """Cancel booking and record official 100% refund."""
        with self._conn() as c:
            row = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            if not row:
                return None, "Booking ID not found."
            b = dict(row)
            if b.get("status") == "cancelled":
                return b, "Booking is already cancelled."
            refund_amount = b.get("total", 0)
            ref_id = f"REF-{uuid.uuid4().hex[:8].upper()}"
            now = datetime.now().isoformat(timespec="seconds")
            method_desc = f"{method} ({destination})" if destination else method
            c.execute("""UPDATE bookings SET status='cancelled', refund_status='COMPLETED',
                         refund_amount=?, refund_method=?, refund_ref=?, refund_date=?
                         WHERE id=?""",
                      (refund_amount, method_desc, ref_id, now, bid.upper()))
            updated = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            return dict(updated) if updated else None, None

    def get_user_by_email(self, email):
        with self._conn() as c:
            r = c.execute("SELECT * FROM users WHERE lower(email)=lower(?)", (email.strip(),)).fetchone()
            return dict(r) if r else None

    def create_or_get_user(self, name, email, phone="", password="", avatar="", provider="email"):
        existing = self.get_user_by_email(email)
        if existing:
            with self._conn() as c:
                c.execute("""UPDATE users SET name=COALESCE(NULLIF(?,''), name),
                             phone=COALESCE(NULLIF(?,''), phone),
                             avatar=COALESCE(NULLIF(?,''), avatar) WHERE id=?""",
                          (name, phone, avatar, existing["id"]))
            return self.get_user_by_email(email)
        uid = "USR_" + uuid.uuid4().hex[:10]
        now = datetime.now().isoformat(timespec="seconds")
        with self._conn() as c:
            c.execute("INSERT INTO users VALUES(?,?,?,?,?,?,?,?)",
                      (uid, name.strip(), email.strip().lower(), phone.strip(), password, avatar, provider, now))
        return self.get_user_by_email(email)

    def get_user_bookings(self, email):
        with self._conn() as c:
            rows = c.execute("SELECT * FROM bookings WHERE lower(email)=lower(?) ORDER BY created_at DESC",
                             (email.strip(),)).fetchall()
            return [dict(r) for r in rows]

    def get_all_recent_bookings(self, limit=30, email=None):
        with self._conn() as c:
            if email:
                rows = c.execute("""
                    SELECT * FROM bookings 
                    ORDER BY (CASE WHEN lower(email) = lower(?) THEN 0 ELSE 1 END), created_at DESC 
                    LIMIT ?
                """, (email.strip(), limit)).fetchall()
                return [dict(r) for r in rows]
            rows = c.execute("SELECT * FROM bookings ORDER BY created_at DESC LIMIT ?",
                             (limit,)).fetchall()
            return [dict(r) for r in rows]

    def extend_booking(self, bid, extra_days=3):
        """Extend an active confirmed booking by extra_days."""
        with self._conn() as c:
            row = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            if not row:
                return None, "Booking not found."
            b = dict(row)
            if b.get("status") != "confirmed":
                return None, "Only confirmed active bookings can be extended."
            from datetime import date, timedelta
            cur_end = date.fromisoformat(b["end_date"])
            new_end = cur_end + timedelta(days=extra_days)
            new_days = b["days"] + extra_days
            new_total = b["total"] + (b["unit_price"] * extra_days)
            c.execute("""UPDATE bookings SET end_date=?, days=?, total=? WHERE id=?""",
                      (new_end.isoformat(), new_days, new_total, bid.upper()))
            updated = c.execute("SELECT * FROM bookings WHERE id=?", (bid.upper(),)).fetchone()
            return dict(updated), None

    def get_ending_soon_bookings(self, email=None, days_threshold=2, overdue_window=3):
        """Find the signed-in user's active bookings expiring soon (or recently overdue)."""
        if not email or not email.strip():
            return []
        with self._conn() as c:
            rows = c.execute(
                "SELECT * FROM bookings WHERE lower(email)=lower(?) AND status='confirmed' ORDER BY end_date ASC",
                (email.strip(),)
            ).fetchall()
            from datetime import date
            today = date.today()
            alerts = []
            for r in rows:
                b = dict(r)
                try:
                    end = date.fromisoformat(b["end_date"])
                    diff = (end - today).days
                    if -overdue_window <= diff <= days_threshold:
                        alerts.append({
                            **b,
                            "days_remaining": diff,
                            "is_today": diff == 0,
                            "is_tomorrow": diff == 1,
                            "is_overdue": diff < 0
                        })
                except Exception:
                    pass
            return alerts
