import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(api_key=os.getenv("GROQ_API_KEY"))


def get_treatment(disease_name: str) -> str:
    prompt = f"""
A tomato plant has the disease: {disease_name}.

Provide a precise agricultural solution.

Include:
1. Cause of the disease
2. Exact symptoms
3. Recommended fungicide or pesticide name
4. Organic treatment options
5. Prevention steps
6. Farmer-friendly explanation

Keep the advice practical for farmers.
"""
    try:
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": "You are a professional agricultural expert helping farmers."},
                {"role": "user",   "content": prompt},
            ],
        )
        return response.choices[0].message.content

    except Exception as e:
        print("Groq API error:", e)
        return (
            f"AI service unavailable. Showing basic recommendation.\n\n"
            f"Disease: {disease_name}\n\n"
            "General Treatment:\n"
            "• Remove infected leaves immediately\n"
            "• Use appropriate fungicide or pesticide\n"
            "• Avoid overwatering\n"
            "• Maintain proper plant spacing\n"
            "• Monitor plants regularly\n\n"
            "Consult local agricultural experts for specific pesticide use."
        )