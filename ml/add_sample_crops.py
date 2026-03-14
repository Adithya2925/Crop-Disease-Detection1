import os
import requests
from bs4 import BeautifulSoup
from urllib.parse import unquote

# New crop diseases we want to add right now to prove it works!
CROPS_TO_ADD = [
    "Apple___Apple_scab",
    "Apple___healthy",
    "Potato___Early_blight",
    "Potato___healthy",
    "Corn_(maize)___healthy"
]

BASE_DIR = "PlantVillage"
os.makedirs(BASE_DIR, exist_ok=True)
IMG_COUNT = 30 # We'll just grab 30 images per new crop so it's super fast!

print("Fetching a fast subset of new crops directly from GitHub (No Kaggle token required!)...")

for crop in CROPS_TO_ADD:
    crop_dir = os.path.join(BASE_DIR, crop)
    os.makedirs(crop_dir, exist_ok=True)
    
    print(f"\nProcessing {crop}...")
    
    # We fetch a github directory tree JSON (it's the public repo of the original PlantVillage dataset)
    # Using the GitHub API to list files in a folder
    api_url = f"https://api.github.com/repos/spMohanty/PlantVillage-Dataset/contents/raw/color/{crop}"
    
    try:
        response = requests.get(api_url)
        if response.status_code == 200:
            files = response.json()
            downloaded = 0
            
            for file_data in files:
                if downloaded >= IMG_COUNT:
                    break
                    
                download_url = file_data.get("download_url")
                filename = file_data.get("name")
                
                if download_url and filename.lower().endswith(('.jpg', '.jpeg', '.png')):
                    img_data = requests.get(download_url).content
                    with open(os.path.join(crop_dir, filename), 'wb') as f:
                        f.write(img_data)
                    downloaded += 1
                    
            print(f" -> Successfully downloaded {downloaded} {crop} images.")
        else:
            print(f"Failed to fetch {crop} (Rate limit or not found).")
    except Exception as e:
        print(f"Error fetching {crop}: {e}")

print("\nAwesome! You have successfully added new datasets to the 'ml/PlantVillage' folder.")
print("Now simply run: python app.py")
print("The AI will scan the folder and automatically train on the new crops!")
