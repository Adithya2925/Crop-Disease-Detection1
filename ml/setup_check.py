import os
import shutil

# Root directory of the project
root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ml_dir = os.path.join(root_dir, "ml")
dataset_dir = os.path.join(ml_dir, "PlantVillage")

classes = ['Tomato_Early_blight', 'Tomato_Late_blight', 'Tomato_healthy']

print(f"Setting up dataset in: {dataset_dir}")

# Create directories
for cls in classes:
    cls_path = os.path.join(dataset_dir, cls)
    if not os.path.exists(cls_path):
        os.makedirs(cls_path, exist_ok=True)
        print(f"Created: {cls_path}")

# Note: Images should be added here.
# For now, we'll assume they might be missing and print a warning.
for cls in classes:
    cls_path = os.path.join(dataset_dir, cls)
    files = [f for f in os.listdir(cls_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))]
    print(f"Class {cls}: {len(files)} images")

print("Setup check complete.")
