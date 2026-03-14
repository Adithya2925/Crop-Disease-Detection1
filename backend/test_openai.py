import os
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv()

def test_openai_connection():
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        print("Error: OPENAI_API_KEY not found in environment variables.")
        return

    client = OpenAI(api_key=api_key)
    
    try:
        response = client.chat.completions.create(
            model="gpt-4o",
            messages=[
                {"role": "user", "content": "Say 'OpenAI integration successful!'"}
            ]
        )
        print("Success!")
        print(f"Response: {response.choices[0].message.content}")
    except Exception as e:
        print(f"Error connecting to OpenAI: {e}")

if __name__ == "__main__":
    test_openai_connection()
