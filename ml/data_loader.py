import tensorflow as tf
from tensorflow.keras.preprocessing.image import ImageDataGenerator
import os

def get_data_loaders(dataset_path, img_size=(224, 224), batch_size=32, subset_classes=None):
    """
    Loads and preprocesses the dataset from the specified path.
    If subset_classes is provided, it only loads those specific classes.
    """
    # Verify dataset path
    abs_path = os.path.abspath(dataset_path)
    print(f"Checking dataset at: {abs_path}")
    
    if not os.path.exists(abs_path):
        raise FileNotFoundError(f"Dataset directory not found: {abs_path}")

    # Verify subset classes exist as subdirectories
    if subset_classes:
        for cls in subset_classes:
            cls_path = os.path.join(abs_path, cls)
            if not os.path.exists(cls_path):
                print(f"Warning: Class directory missing: {cls_path}")
                os.makedirs(cls_path, exist_ok=True)
                print(f"Created missing directory: {cls_path}")
            
            num_images = len([f for f in os.listdir(cls_path) if f.lower().endswith(('.png', '.jpg', '.jpeg'))])
            print(f"Found {num_images} images in {cls}")
            if num_images == 0:
                print(f"Error: {cls} is empty. Please add images to {cls_path}")
    
    # Image Data Augmentation for training
    train_datagen = ImageDataGenerator(
        rescale=1./255,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        shear_range=0.2,
        zoom_range=0.2,
        horizontal_flip=True,
        fill_mode='nearest',
        validation_split=0.2
    )

    # Only rescaling for validation/testing
    val_datagen = ImageDataGenerator(
        rescale=1./255,
        validation_split=0.2
    )

    # Load training data
    train_generator = train_datagen.flow_from_directory(
        dataset_path,
        target_size=img_size,
        batch_size=batch_size,
        class_mode='categorical',
        subset='training',
        classes=subset_classes,
        shuffle=True
    )

    # Load validation data
    val_generator = val_datagen.flow_from_directory(
        dataset_path,
        target_size=img_size,
        batch_size=batch_size,
        class_mode='categorical',
        subset='validation',
        classes=subset_classes,
        shuffle=False
    )

    return train_generator, val_generator

if __name__ == "__main__":
    # Test the loader with the subset
    dataset_path = "ml/PlantVillage"
    classes = ['Tomato_Early_blight', 'Tomato_Late_blight', 'Tomato_healthy']
    
    train_gen, val_gen = get_data_loaders(dataset_path, subset_classes=classes)
    
    print(f"Total training samples: {train_gen.samples}")
    print(f"Total validation samples: {val_gen.samples}")
    print(f"Class indices: {train_gen.class_indices}")
