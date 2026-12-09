import os, sys, tempfile, unittest
from datetime import date
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from rental import build_services
from rental.chatbot import Session
from rental.nlp import parse

TODAY = date(2026, 9, 28)
BRANDS = ["Canon", "Dell", "Apple", "Sony"]


class NLPTests(unittest.TestCase):
    def test_canon_example(self):
        r = parse("I need a Canon camera from September 28 to October 2 under ₹2000/day", BRANDS, TODAY)
        e = r["entities"]
        self.assertEqual(r["intent"], "search_equipment")
        self.assertEqual((e["category"], e["brands"]), ("camera", ["Canon"]))
        self.assertEqual((e["start"], e["end"], e["days"]), ("2026-09-28", "2026-10-02", 5))
        self.assertEqual(e["budget"], {"amount": 2000, "basis": "per_day"})

    def test_laptop_coding(self):
        e = parse("I need a laptop for 3 days for coding", BRANDS, TODAY)["entities"]
        self.assertEqual((e["category"], e["days"], e["use_cases"]), ("laptop", 3, ["coding"]))

    def test_tamil(self):
        self.assertEqual(parse("லேப்டாப் வேணும்", BRANDS, TODAY)["entities"]["category"], "laptop")


class FlowTests(unittest.TestCase):
    def setUp(self):
        self.S = build_services(os.path.join(tempfile.mkdtemp(), "t.db"))
        self.bot, self.s = self.S["assistant"], Session()

    def say(self, m):
        return self.bot.handle(self.s, m, TODAY)

    def test_full_booking_and_availability(self):
        self.say("I need a Sony Alpha camera Sep 28 to Sep 30")
        self.say("1")
        self.say("Ravi"); self.say("9876543210"); self.say("r@x.com")
        self.say("ravi@okaxis")
        out = self.say("yes")
        self.assertIsNotNone(out["booking"])
        item = self.S["catalog"].by_id[out["booking"]["item_id"]]
        self.assertEqual(self.S["catalog"].units_free(item, "2026-09-28", "2026-09-30"), item["stock"] - 1)

    def test_sold_out_dates(self):
        it = self.S["catalog"].by_id["PRJ-003"]        # Sony projector, stock 1
        c = {"name": "A B", "phone": "9876543210", "email": "a@b.co"}
        _, e = self.S["service"].book(it["id"], date(2026, 10, 1), date(2026, 10, 2), c, today=TODAY)
        self.assertIsNone(e)
        _, e = self.S["service"].book(it["id"], date(2026, 10, 2), date(2026, 10, 3), c, today=TODAY)
        self.assertIn("just booked", e)

    def test_faq_question(self):
        res = self.say("what documents do I need to submit?")
        self.assertIn("Required Documents", res["reply"])
        self.assertEqual(res["nlp"]["intent"], "ask_faq")

    def test_deposit_question(self):
        res = self.say("is there a security deposit?")
        self.assertIn("Security Deposit", res["reply"])

    def test_item_inquiry(self):
        res = self.say("MacBook Air M2 rate evlo?")
        self.assertIn("MacBook Air M2", res["reply"])
        self.assertEqual(len(res["cards"]), 1)

    def test_mid_booking_question_preserves_flow(self):
        self.say("I need a laptop for 3 days starting tomorrow")
        self.say("1")
        # Ask question mid-booking:
        q_res = self.say("is deposit required?")
        self.assertIn("Security Deposit", q_res["reply"])
        self.assertNotEqual(self.s.customer.get("name"), "Is Deposit Required")
        # Proceed with name:
        self.say("Priya Sharma")
    def test_security_deposit_and_kyc_booking(self):
        it = self.S["catalog"].by_id["CAM-008"]
        c = {
            "name": "Karthik Raja",
            "phone": "9876543210",
            "email": "karthik@example.com",
            "deposit_amount": 2000,
            "kyc_doc_type": "Aadhaar Card",
            "kyc_id_number": "XXXX-XXXX-4819",
            "kyc_status": "VERIFIED",
            "agreement_ref": "E-SIGN-LEGAL-7492",
            "trust_tier": "First-Time Renter (Escrow)"
        }
        b, err = self.S["service"].book(it["id"], date(2026, 10, 10), date(2026, 10, 12), c, today=TODAY)
        self.assertIsNone(err)
        self.assertIsNotNone(b)
        self.assertEqual(b["deposit_amount"], 2000)
        self.assertEqual(b["kyc_status"], "VERIFIED")
        self.assertEqual(b["agreement_ref"], "E-SIGN-LEGAL-7492")
        self.assertEqual(b["total"], it["price_per_day"] * 3 + 2000)


if __name__ == "__main__":
    unittest.main()

