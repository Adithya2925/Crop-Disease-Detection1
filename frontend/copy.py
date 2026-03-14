import os
import shutil

src = r"C:\Users\adi76\.gemini\antigravity\brain\a1d6c526-ebe0-4f3f-8df2-b54cfb28e84f"
dest = r"c:\Users\adi76\Desktop\Crop Disease Detection\frontend\public\images"

os.makedirs(dest, exist_ok=True)

for f in os.listdir(src):
    if f.startswith("tomato_") and f.endswith(".png"):
        shutil.copy(os.path.join(src, f), os.path.join(dest, f))
        print("Copied", f)
