import os
import subprocess
import zipfile
import shutil

def download_and_extract():
    # We will try to download a full PlantVillage dataset from kaggle
    # The emmarex/plantdisease dataset is a widely used duplicate of PlantVillage (approx 800MB)
    print("This script will attempt to download the full PlantVillage dataset using Kaggle.")
    print("NOTE: You must have a Kaggle account and kaggle.json configured in ~/.kaggle/kaggle.json")
    print("-----------------------------------------------------------------------------------------")
    
    dataset_name = "emmarex/plantdisease"
    zip_name = "plantdisease.zip"
    extract_path = "PlantVillage_Full"
    
    # 1. Check if kaggle is installed
    try:
        import kaggle
    except ImportError:
        print("Kaggle Python package is not installed.")
        print("Please run: pip install kaggle")
        print("And make sure your kaggle credentials are set up.")
        return

    # 2. Download the dataset
    if not os.path.exists(zip_name) and not os.path.exists(extract_path):
        print(f"Downloading {dataset_name}...")
        try:
            subprocess.run(["kaggle", "datasets", "download", "-d", dataset_name], check=True)
            print("Download complete.")
        except subprocess.CalledProcessError as e:
            print(f"Failed to download from Kaggle: {e}")
            print("\nPlease ensure kaggle.json is present in C:\\Users\\adi76\\.kaggle\\kaggle.json")
            return
            
    # 3. Extract the dataset
    if os.path.exists(zip_name) and not os.path.exists(extract_path):
        print(f"Extracting {zip_name} into {extract_path}...")
        with zipfile.ZipFile(zip_name, 'r') as zip_ref:
            zip_ref.extractall(extract_path)
        print("Extraction complete.")
        
    print("\nThe dataset is now available!")
    print("\nTo train on these new diseases with your current project, you can:")
    print("1. Copy folders like 'Potato___Early_blight', 'Potato___healthy', 'Apple___Apple_scab' from")
    print(f"   {extract_path}\\PlantVillage to your existing 'ml/PlantVillage' folder.")
    print("2. Run 'python app.py'. The code is now updated to automatically detect and train all diseases inside that folder!")

if __name__ == "__main__":
    download_and_extract()
