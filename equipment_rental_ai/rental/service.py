"""Booking rules shared by the chatbot and the manual UI (single source of truth)."""
import re
from datetime import date, timedelta
from .nlp import EMAIL_RE, PHONE_RE

MAX_DAYS = 30


class BookingService:
    def __init__(self, catalog, db):
        self.catalog, self.db = catalog, db

    @staticmethod
    def validate_customer(c):
        name = (c.get("name") or "").strip()
        if len(name) < 2:
            return "Please enter a valid name."
        if not PHONE_RE.fullmatch((c.get("phone") or "").strip()):
            return "Please enter a valid 10-digit Indian mobile number."
        if not EMAIL_RE.fullmatch((c.get("email") or "").strip()):
            return "Please enter a valid email address."
        return None

    @staticmethod
    def validate_dates(start, end, today=None):
        today = today or date.today()
        if start < today:
            return "Start date can't be in the past."
        if end < start:
            return "End date must be on/after the start date."
        if (end - start).days + 1 > MAX_DAYS:
            return f"Maximum rental period is {MAX_DAYS} days."
        return None

    def book(self, item_id, start, end, customer, source="manual", today=None, promo_code=None, discount=0):
        """start/end: date objects. Returns (booking, error)."""
        item = self.catalog.by_id.get(item_id)
        if not item:
            return None, "Unknown equipment."
        err = self.validate_dates(start, end, today) or self.validate_customer(customer)
        if err:
            return None, err
        days = (end - start).days + 1
        b = self.db.create_booking(item, start.isoformat(), end.isoformat(), days, customer, source, promo_code, discount)
        return (b, None) if b else (None, "Sorry, that item was just booked for those dates.")
