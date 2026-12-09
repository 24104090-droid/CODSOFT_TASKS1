"""AI LLM Integration Module for EquipAI Rentals.
Provides real-time natural language understanding in Tamil, Tanglish, and English
via Google Gemini API, with instant local fallback to rule-based NLP.
"""
import os
import json
import logging
import urllib.request
import urllib.error
from pathlib import Path

logger = logging.getLogger(__name__)

CONFIG_PATH = Path(__file__).resolve().parent.parent / "data" / "ai_config.json"


def get_gemini_api_key():
    """Retrieve Gemini API key from environment or config file."""
    # 1. Environment variable
    key = os.environ.get("GEMINI_API_KEY") or os.environ.get("AI_API_KEY")
    if key and key.strip():
        return key.strip()

    # 2. Config file
    if CONFIG_PATH.exists():
        try:
            cfg = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            k = cfg.get("gemini_api_key")
            if k and k.strip():
                return k.strip()
        except Exception:
            pass

    return None


def get_key_preview(key=None):
    """Return a masked preview of an API key."""
    k = key or get_gemini_api_key()
    if not k:
        return None
    if len(k) <= 8:
        return "***"
    return k[:4] + "..." + k[-4:]




def set_gemini_api_key(key):
    """Store Gemini API key to config file."""
    try:
        CONFIG_PATH.parent.mkdir(parents=True, exist_ok=True)
        data = {}
        if CONFIG_PATH.exists():
            try:
                data = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
            except Exception:
                pass
        data["gemini_api_key"] = (key or "").strip()
        CONFIG_PATH.write_text(json.dumps(data, indent=2), encoding="utf-8")
        return True, "API Key saved successfully."
    except Exception as e:
        return False, str(e)


def call_gemini_llm(user_message, catalog_items, session_history=None, api_key=None):
    """Call Google Gemini 1.5/2.0 Flash REST API for natural conversational response."""
    key = api_key or get_gemini_api_key()
    if not key:
        return None

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={key}"

    # Build concise catalogue summary for grounding
    cat_summary = []
    for it in catalog_items[:30]:
        cat_summary.append(f"- {it['name']} ({it['brand']}, {it['category']}): ₹{it['price_per_day']}/day, {it.get('stock', 1)} in stock. Specs: {it.get('specs', {})}")
    cat_text = "\n".join(cat_summary)

    system_instruction = (
        "You are EquipAI, a friendly and expert equipment rental assistant in Tamil Nadu, India.\n\n"
        "CRITICAL LANGUAGE RULE: Match the user's language EXACTLY in your response:\n"
        "- If user writes in Tamil script (தமிழ்), reply strictly in Tamil script (தமிழ்)!\n"
        "- If user writes in Tanglish (Tamil written in English/Latin script, e.g. 'lappy venum', 'camera evlo', 'drone iruka', 'offer irukka'), reply strictly in natural, friendly Tanglish!\n"
        "- If user writes in English, reply in English!\n\n"
        "Your responses should be polite, concise, and helpful. "
        "When asked about equipment, pricing, specs, offers, deposits (₹0 on verified ID), or cancellation (100% instant refund), "
        "provide accurate details using this catalog:\n\n"
        f"{cat_text}\n\n"
        "If the user asks for something not in our electronics/computing/camera catalog (like cars, bikes, furniture, washing machines), state politely in that exact language that it is not available in our catalog. "
        "Always format currency in INR (₹)."
    )

    payload = {
        "contents": [
            {
                "parts": [
                    {"text": f"{system_instruction}\n\nUser: {user_message}"}
                ]
            }
        ],
        "generationConfig": {
            "temperature": 0.3,
            "maxOutputTokens": 600
        }
    }

    try:
        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode("utf-8"),
            headers={"Content-Type": "application/json"},
            method="POST"
        )
        with urllib.request.urlopen(req, timeout=8) as response:
            res_data = json.loads(response.read().decode("utf-8"))
            candidates = res_data.get("candidates", [])
            if candidates:
                text_part = candidates[0].get("content", {}).get("parts", [{}])[0].get("text")
                if text_part:
                    return text_part.strip()
    except Exception as err:
        logger.warning(f"Gemini API call failed (falling back to local NLP): {err}")
        return None

    return None
