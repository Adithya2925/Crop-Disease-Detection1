import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

def test_groq_connection():
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        print("Error: GROQ_API_KEY not found in environment variables.")
        return

    client = Groq(api_key=api_key)
    
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "user", "content": "Say 'Groq integration successful!'"}
            ]
        )
        print("Success!")
        print(f"Response: {response.choices[0].message.content}")
    except Exception as e:
        print(f"Error connecting to Groq: {e}")

if __name__ == "__main__":
    test_groq_connection()
