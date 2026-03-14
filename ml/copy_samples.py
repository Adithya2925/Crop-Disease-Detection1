import shutil
import os

source_dir = r"C:\Users\adi76\.gemini\antigravity\brain\fd20a4a0-4e09-4324-a4ef-1a09acd3cca0"
dest_dir = r"c:\Users\adi76\Desktop\Crop Disease Detection\ml\test_uploads"
plantvillage_dir = r"c:\Users\adi76\Desktop\Crop Disease Detection\ml\PlantVillage"

files = {
    "tomato_early_blight_sample_1773392431473.png": "early_blight_sample.png",
    "tomato_late_blight_sample_1773392453920.png": "late_blight_sample.png",
    "tomato_healthy_sample_1773392471523.png": "healthy_sample.png",
    "potato_early_blight_sample_1773392500111.png": "potato_early_blight_sample.png",
    "potato_late_blight_sample_1773392518352.png": "potato_late_blight_sample.png",
    "potato_healthy_sample_1773392535906.png": "potato_healthy_sample.png"
}

pv_classes = {
    "tomato_early_blight_sample_1773392431473.png": "Tomato_Early_Blight",
    "tomato_late_blight_sample_1773392453920.png": "Tomato_Late_Blight",
    "tomato_healthy_sample_1773392471523.png": "Tomato_Healthy",
    "potato_early_blight_sample_1773392500111.png": "Potato_Early_Blight",
    "potato_late_blight_sample_1773392518352.png": "Potato_Late_Blight",
    "potato_healthy_sample_1773392535906.png": "Potato_Healthy"
}

# Ensure directories exist
os.makedirs(dest_dir, exist_ok=True)

print("Starting file copy...")

for src_name, dest_name in files.items():
    src_path = os.path.join(source_dir, src_name)
    dest_path = os.path.join(dest_dir, dest_name)
    try:
        shutil.copy(src_path, dest_path)
        print(f"Copied {src_name} to test_uploads")
    except Exception as e:
        print(f"Error copying {src_name}: {e}")

for src_name, cls_name in pv_classes.items():
    src_path = os.path.join(source_dir, src_name)
    cls_path = os.path.join(plantvillage_dir, cls_name)
    os.makedirs(cls_path, exist_ok=True)
    for i in range(15):
        dest_path = os.path.join(cls_path, f"img_{i}.png")
        try:
            shutil.copy(src_path, dest_path)
        except Exception as e:
            print(f"Error copying to {cls_name}: {e}")
            break
    print(f"Copied 15 images to {cls_name}")

print("Done.")
