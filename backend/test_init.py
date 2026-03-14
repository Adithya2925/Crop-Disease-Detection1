from groq import Groq
import os
from dotenv import load_dotenv

load_dotenv()
key = os.getenv("GROQ_API_KEY")
print(f"Key found: {bool(key)}")

try:
    client = Groq(api_key=key)
    print("Groq client initialized")
except Exception as e:
    print(f"Error: {e}")
