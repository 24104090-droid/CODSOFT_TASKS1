from pathlib import Path
from .db import BookingDB
from .catalog import Catalog
from .recommender import Recommender
from .service import BookingService
from .chatbot import Assistant

ROOT = Path(__file__).resolve().parent.parent


def build_services(db_path=None):
    db = BookingDB(db_path or ROOT / "data" / "bookings.db")
    catalog = Catalog(ROOT / "data" / "equipment.json", db)
    rec = Recommender(catalog)
    service = BookingService(catalog, db)
    return {"db": db, "catalog": catalog, "rec": rec, "service": service,
            "assistant": Assistant(catalog, rec, service, db)}
