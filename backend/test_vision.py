import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv("c:/Users/adi76/Desktop/Crop Disease Detection/backend/.env")
client = Groq(api_key=os.getenv("GROQ_API_KEY"), timeout=15)

dummy_base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="

try:
    print("Sending request to Groq Vision...")
    response = client.chat.completions.create(
        model="llama-3.2-11b-vision-preview",
        messages=[
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": "What is in this image?"},
                    {
                        "type": "image_url",
                        "image_url": {
                            "url": f"data:image/png;base64,{dummy_base64}"
                        }
                    }
                ]
            }
        ]
    )
    print("Success:", response.choices[0].message.content)
except Exception as e:
    print("Error:", repr(e))
