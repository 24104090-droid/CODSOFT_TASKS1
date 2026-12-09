"""Terminal chatbot (no browser needed) - shows the NLP output for every message.  python cli.py"""
import json
from rental import build_services
from rental.chatbot import Session

bot = build_services()["assistant"]
s = Session()
print("Equipment Rental Assistant (type 'quit' to exit)\n")
while True:
    try:
        text = input("you  > ").strip()
    except (EOFError, KeyboardInterrupt):
        break
    if text.lower() in ("quit", "exit"):
        break
    if not text:
        continue
    out = bot.handle(s, text)
    n = out["nlp"]
    print(f"      [NLP] intent={n['intent']} ({n['confidence']}) entities={json.dumps(n['entities'], ensure_ascii=False)}")
    print("bot  >", out["reply"].replace("**", "").replace("_", ""), "\n")
