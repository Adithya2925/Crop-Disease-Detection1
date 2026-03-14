import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

import json
import tensorflow as tf
import numpy as np
import cv2
import matplotlib.pyplot as plt
from ai_recommendation import get_treatment
from dotenv import load_dotenv
import argparse

load_dotenv()


def predict_disease(image_path, class_names):
    # load trained model (inference only – no compile needed)
    model = tf.keras.models.load_model("crop_disease_model.h5", compile=False)

    # read image
    img = cv2.imread(image_path)

    if img is None:
        raise ValueError(f"Could not read image at {image_path}")

    img_rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
    img_resized = cv2.resize(img_rgb, (224, 224))
    img_normalized = img_resized / 255.0
    img_batch = np.expand_dims(img_normalized, axis=0)

    predictions = model.predict(img_batch)

    class_idx = np.argmax(predictions[0])
    confidence = predictions[0][class_idx]

    predicted_class = class_names[class_idx]

    return predicted_class, confidence, img_rgb


if __name__ == "__main__":

    parser = argparse.ArgumentParser()
    parser.add_argument("--image", type=str,
                        default="test_uploads/my_leaf.jpg")

    args = parser.parse_args()

    # Load class names from classes.json if it exists
    classes_file = "classes.json"
    if os.path.exists(classes_file):
        with open(classes_file, 'r') as f:
            CLASSES = json.load(f)
    else:
        CLASSES = [
            "Tomato_Early_blight",
            "Tomato_Late_blight",
            "Tomato_Healthy",
        ]

    try:

        print(f"\nTesting image: {args.image}")

        label, score, img = predict_disease(args.image, CLASSES)

        print("\n-----------------------------")
        print("Disease Detected :", label)
        print("Confidence Score :", round(score, 2))
        print("-----------------------------")

        print("\nGetting treatment suggestion from AI...\n")

        solution = get_treatment(label)

        print(solution)

        plt.imshow(img)
        plt.title(f"Prediction: {label} ({score:.2f})")
        plt.axis("off")
        plt.show()

    except Exception as e:

        print("Error:", e)
        print("\nUsage example:")
        print("python predict.py --image test_uploads/my_leaf.jpg")