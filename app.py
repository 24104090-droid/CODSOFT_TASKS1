"""Root entry point for the AI-Powered Equipment Rental application.
Can be run directly with: python app.py
"""
import os
import sys

# Ensure UTF-8 output on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8")
    except Exception:
        pass

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
PACKAGE_DIR = os.path.join(ROOT_DIR, "equipment_rental_ai")

if ROOT_DIR not in sys.path:
    sys.path.insert(0, ROOT_DIR)
if PACKAGE_DIR not in sys.path:
    sys.path.insert(0, PACKAGE_DIR)

from equipment_rental_ai.app import create_app

if __name__ == "__main__":
    app = create_app()
    port = int(os.environ.get("PORT", 5000))
    print(f"EquipAI Rental Assistant Server running on http://127.0.0.1:{port}")
    app.run(debug=True, host="0.0.0.0", port=port)
