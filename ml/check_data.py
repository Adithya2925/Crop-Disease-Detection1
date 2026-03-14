import os
from data_loader import get_data_loaders

DATASET_PATH = "PlantVillage"
SUBSET_CLASSES = ['Tomato_Early_blight', 'Tomato_Late_blight', 'Tomato_healthy']

print(f"Checking dataset path: {os.path.abspath(DATASET_PATH)}")
print(f"Subdirectories: {os.listdir(DATASET_PATH)}")

try:
    train_gen, val_gen = get_data_loaders(
        DATASET_PATH, 
        img_size=(224, 224), 
        batch_size=32, 
        subset_classes=SUBSET_CLASSES
    )
    print(f"Found {train_gen.samples} training samples.")
    print(f"Found {val_gen.samples} validation samples.")
except Exception as e:
    print(f"Error: {e}")
