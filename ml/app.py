import os
import sys
import matplotlib
matplotlib.use('Agg') # Set non-interactive backend for saving plots
import matplotlib.pyplot as plt
from data_loader import get_data_loaders
from model import build_cnn_model, build_transfer_learning_model

# Configuration
DATASET_PATH = "PlantVillage"

# Dynamically find all subdirectories if they exist, or fallback to default
if os.path.exists(DATASET_PATH):
    SUBSET_CLASSES = [d for d in os.listdir(DATASET_PATH) if os.path.isdir(os.path.join(DATASET_PATH, d))]
else:
    SUBSET_CLASSES = ['Tomato_Early_blight', 'Tomato_Late_blight', 'Tomato_healthy']

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
EPOCHS = 10
MODEL_SAVE_PATH = "crop_disease_model.h5"
CLASSES_SAVE_PATH = "classes.json"

def train():
    print("Starting training process...")
    print(f"Current Working Directory: {os.getcwd()}")
    
    # Ensure ml directory is in sys.path
    ml_path = os.path.abspath("ml")
    if ml_path not in sys.path:
        sys.path.append(ml_path)
        print(f"Added {ml_path} to sys.path")

    print("Loading data...")
    try:
        train_gen, val_gen = get_data_loaders(
            DATASET_PATH, 
            img_size=IMG_SIZE, 
            batch_size=BATCH_SIZE, 
            subset_classes=SUBSET_CLASSES
        )
    except Exception as e:
        print(f"Fatal error loading data: {e}")
        return

    if train_gen.samples == 0:
        print("Error: No training samples found. Please check your dataset path and structure.")
        return

    # Dynamically find classes if the generator provides them, to be safe
    class_names = list(train_gen.class_indices.keys())
    print(f"Classes: {class_names}")

    # Build model (switching to transfer learning as suggested for better accuracy)
    print("Building model...")
    model = build_transfer_learning_model(num_classes=len(class_names))
    
    # Train the model
    print("Starting training...")
    try:
        history = model.fit(
            train_gen,
            validation_data=val_gen,
            epochs=EPOCHS
        )

        # Save the model
        print(f"Saving model to {MODEL_SAVE_PATH}")
        model.save(MODEL_SAVE_PATH)

        # Save the class dictionary directly as a list to classes.json
        import json
        with open(CLASSES_SAVE_PATH, 'w') as f:
            json.dump(class_names, f)
        print(f"Saved class names to {CLASSES_SAVE_PATH}")

        # Plot results
        plt.figure(figsize=(12, 4))
        
        plt.subplot(1, 2, 1)
        plt.plot(history.history['accuracy'], label='train')
        plt.plot(history.history['val_accuracy'], label='val')
        plt.title('Accuracy')
        plt.legend()

        plt.subplot(1, 2, 2)
        plt.plot(history.history['loss'], label='train')
        plt.plot(history.history['val_loss'], label='val')
        plt.title('Loss')
        plt.legend()

        plt.savefig('training_history.png')
        print("Training plots saved as training_history.png")
    except Exception as e:
        print(f"An error occurred during training: {e}")

if __name__ == "__main__":
    train()