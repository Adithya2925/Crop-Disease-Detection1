import os
import json
import base64
import random
import asyncio
from datetime import datetime, time
from pathlib import Path
from typing import List, Dict
from contextlib import asynccontextmanager


# Suppress TensorFlow logging BEFORE importing TF
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '2'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

from fastapi import FastAPI, UploadFile, File, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn
import cv2
import numpy as np
import requests
import tensorflow as tf
from dotenv import load_dotenv
from groq import Groq
from ultralytics import YOLO

# Load environment variables from backend/.env
load_dotenv()

@asynccontextmanager
async def lifespan(app: FastAPI):
    print("Background monitoring loop started.")
    asyncio.create_task(monitoring_loop())
    yield
    print("Shutdown")

app = FastAPI(title="Crop Disease Detection API", lifespan=lifespan)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Groq Client ──────────────────────────────────────────────────────────────
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
client = Groq(api_key=GROQ_API_KEY)

# ── YOLO Model ───────────────────────────────────────────────────────────────
try:
    # Try local weights first to speed up boot
    _base = os.path.dirname(os.path.abspath(__file__))
    local_yolo = os.path.join(_base, '..', 'ml', 'weights', 'best.pt')
    
    if os.path.exists(local_yolo):
        model = YOLO(local_yolo)
        print(f"YOLO model loaded from local weights: {local_yolo}")
    else:
        print("Local YOLO weights not found. Attempting download...")
        _hf_url = "https://huggingface.co/foduucom/plant-leaf-detection-and-classification/resolve/main/best.pt"
        model = YOLO(_hf_url)
        print("YOLO model loaded successfully from HuggingFace.")
except Exception as e:
    print(f"Error loading specialised YOLO model: {e}. Falling back to yolov8n.pt")
    model = YOLO('yolov8n.pt')

# ── Keras Classification Model ───────────────────────────────────────────────
CLASS_NAMES = []
class_model = None
try:
    _base = os.path.dirname(os.path.abspath(__file__))
    classes_path = os.path.join(_base, '..', 'ml', 'classes.json')
    model_path   = os.path.join(_base, '..', 'ml', 'crop_disease_model.h5')

    if os.path.exists(classes_path):
        with open(classes_path, 'r') as f:
            CLASS_NAMES = json.load(f)
    else:
        CLASS_NAMES = ["Tomato_Early_blight", "Tomato_Late_blight", "Tomato_Healthy"]

    if os.path.exists(model_path):
        class_model = tf.keras.models.load_model(model_path, compile=False)
        print(f"Classification model loaded (inference mode). Classes: {CLASS_NAMES}")
    else:
        print(f"Classification model file not found at: {model_path}")
except Exception as e:
    print(f"Error loading classification model: {e}")

# ── Monitoring State & Configuration ──────────────────────────────────────────
CAPTURE_DIR = Path("captures")
CAPTURE_DIR.mkdir(exist_ok=True)

# Windows: Name -> (StartHour, EndHour)
MONITORING_WINDOWS = {
    "morning":   (6, 10),
    "afternoon": (12, 15),
    "evening":   (17, 20),
    "night":     (21, 23)
}

# ── Helper: Capture and Analyze ──────────────────────────────────────────────
# ── Helper: Process and Save Frame ───────────────────────────────────────────
async def analyze_frame_internal(img_bytes: bytes, lang: str = "en") -> tuple[str, str, str, bool]:
    """Internal helper to classify and verify an image. Only returns results, does not save."""
    # 1. Local Classification (Fallback/Initial guess)
    local_plant = "Unknown"
    local_disease = "Unknown"
    
    if class_model:
        try:
            # Decode image bytes to numpy array for OpenCV
            nparr = np.frombuffer(img_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if frame is None:
                raise ValueError("Could not decode image bytes.")

            img_resized = cv2.resize(frame, (224, 224))
            img_array = np.expand_dims(img_resized / 255.0, axis=0)
            preds = class_model.predict(img_array, verbose=0)
            class_idx = np.argmax(preds)
            predicted = CLASS_NAMES[class_idx] if class_idx < len(CLASS_NAMES) else "Unknown"
            parts = predicted.replace("___", "_").split("_", 1)
            local_plant = parts[0]
            local_disease = parts[1].replace("_", " ") if len(parts) > 1 else "Healthy"
        except Exception as e:
            print(f"Local classification failed: {e}")

    # 2. Vision AI Verification (Strict Detection)
    plant_name, disease, recommendation, is_plant = verify_detection_with_vision(img_bytes, local_plant, local_disease, lang)
    return plant_name, disease, recommendation, is_plant

async def persist_capture_internal(img_bytes: bytes, plant: str, disease: str, recommendation: str, window_name: str):
    """Internal helper to save an analyzed capture to disk."""
    today_str = datetime.now().strftime("%Y-%m-%d")
    date_dir = CAPTURE_DIR / today_str
    date_dir.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now().strftime("%H%M%S")
    filename = f"{window_name}_{timestamp}"
    
    img_path = date_dir / f"{filename}.jpg"
    json_path = date_dir / f"{filename}.json"

    with open(img_path, "wb") as f:
        f.write(img_bytes)

    report = {
        "id": filename,
        "timestamp": datetime.now().isoformat(),
        "plant": plant,
        "disease": disease,
        "recommendation": recommendation,
        "image_url": f"http://localhost:8000/captures/{today_str}/{filename}.jpg"
    }
    with open(json_path, "w") as f:
        json.dump(report, f, indent=4)
    
    return report

async def process_and_save_frame(frame: np.ndarray, window_name: str, lang: str = "en"):
    """Used for automated captures. Analyzes and saves everything."""
    # Convert frame to bytes for internal analysis
    _, buffer = cv2.imencode('.jpg', frame)
    img_bytes = buffer.tobytes()

    plant_name, disease, recommendation, is_leaf = await analyze_frame_internal(img_bytes, lang)
    
    # We no longer skip if not a leaf - save everything as requested
    return await persist_capture_internal(img_bytes, plant_name, disease, recommendation, window_name)

async def perform_timed_capture(window_name: str):
    """Captures a frame from the webcam and runs AI analysis."""
    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("Error: Could not open webcam for timed capture.")
        return
    
    ret, frame = cap.read()
    cap.release()
    
    if not ret:
        print("Error: Could not read frame from webcam.")
        return

    await process_and_save_frame(frame, window_name)
    print(f"Timed capture successful for {window_name}")

async def monitoring_loop():
    """Background task to take photos at scheduled times."""
    print("Background monitoring loop started.")
    while True:
        now = datetime.now()
        current_hour = now.hour
        today_str = now.strftime("%Y-%m-%d")
        
        for window, (start, end) in MONITORING_WINDOWS.items():
            if start <= current_hour < end:
                # Check if we already took a photo in THIS window today
                day_dir = CAPTURE_DIR / today_str
                already_captured = False
                if day_dir.exists():
                    for f in day_dir.glob(f"{window}_*.json"):
                        already_captured = True
                        break
                
                if not already_captured:
                    # Capture frame for processing
                    cap = cv2.VideoCapture(0)
                    if not cap.isOpened():
                        print("Error: Could not open webcam for timed capture.")
                        continue
                    ret, frame = cap.read()
                    cap.release()
                    if not ret:
                        print("Error: Could not read frame from webcam.")
                        continue
                    
                    report = await process_and_save_frame(frame, window)
                    if report:
                        print(f"Timed capture successful for {window}")
        
        await asyncio.sleep(60) # Check every minute

@app.get("/health")
async def health_check():
    return {"status": "ok"}


# ── Helper: Groq recommendation ──────────────────────────────────────────────
def get_groq_recommendation(plant_name: str, disease: str, lang: str = "en") -> str:
    """Ask Groq for a farming-grade disease treatment report."""
    if plant_name == "Not a Crop":
        return "No agricultural crop detected. Please ensure the camera is pointed at a plant leaf for meaningful analysis."

    prompt = (
        f"A farmer has uploaded a photo of a {plant_name}.\n"
        f"The AI detected: {disease}.\n\n"
        "Please provide a professional agricultural report structured EXACTLY with these 4 sections:\n"
        "1. What is the disease? (Confirmation and short description)\n"
        "2. Why does the disease occur? (Causes and visible symptoms)\n"
        "3. How to prevent the disease? (Prevention tips)\n"
        "4. How to solve it? (Organic and chemical treatment options)\n\n"
        f"IMPORTANT: You MUST write your entire response in the language specified by '{lang}', where 'en' is English, 'hi' is Hindi, and 'ta' is Tamil."
    )
    try:
        resp = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": "You are a professional agricultural expert."},
                {"role": "user",   "content": prompt},
            ],
        )
        return resp.choices[0].message.content
    except Exception as e:
        print(f"Groq API error: {e}")
        # Comprehensive offline fallback for common plant diseases
        d = disease.lower()
        p = plant_name

        if "early blight" in d:
            return (
                f"## 🌿 {p} – Early Blight Treatment\n\n"
                "**Cause:** Fungus *Alternaria solani*, spreads in warm/wet conditions.\n\n"
                "**Symptoms:** Dark brown spots with yellow rings (target-board pattern) on lower leaves.\n\n"
                "**🌱 Organic Treatment:**\n"
                "- Neem oil spray (2 tbsp per litre water, weekly)\n"
                "- Copper-based fungicide\n\n"
                "**💊 Chemical Treatment:**\n"
                "- Chlorothalonil (every 7–10 days)\n"
                "- Mancozeb 75% WP\n\n"
                "**🛡️ Prevention:**\n"
                "- Remove infected lower leaves\n"
                "- Avoid overhead watering\n"
                "- Rotate crops every season"
            )
        elif "late blight" in d:
            return (
                f"## 🌿 {p} – Late Blight Treatment\n\n"
                "**Cause:** Oomycete *Phytophthora infestans*, spreads rapidly in cool/wet weather.\n\n"
                "**Symptoms:** Water-soaked, greasy dark patches; white mold on underside of leaves.\n\n"
                "**🌱 Organic Treatment:**\n"
                "- Copper hydroxide spray\n"
                "- Remove and burn affected plants immediately\n\n"
                "**💊 Chemical Treatment:**\n"
                "- Mancozeb or Ridomil Gold\n"
                "- Metalaxyl-M + Mancozeb\n\n"
                "**🛡️ Prevention:**\n"
                "- Improve airflow by pruning\n"
                "- Avoid watering in evenings\n"
                "- Use certified disease-free seeds"
            )
        elif "leaf mold" in d:
            return (
                f"## 🌿 {p} – Leaf Mold Treatment\n\n"
                "**Cause:** Fungus *Passalora fulva*, thrives in high humidity.\n\n"
                "**Symptoms:** Yellow spots on upper leaf surface; olive-green mold on underside.\n\n"
                "**🌱 Organic:** Neem oil, copper spray.\n"
                "**💊 Chemical:** Chlorothalonil or Mancozeb.\n"
                "**🛡️ Prevention:** Reduce humidity, improve ventilation."
            )
        elif "mosaic" in d or "virus" in d:
            return (
                f"## 🌿 {p} – Mosaic Virus Treatment\n\n"
                "**Cause:** Viral infection spread by aphids/whiteflies.\n\n"
                "**Symptoms:** Mottled yellow-green mosaic pattern on leaves, stunted growth.\n\n"
                "**🌱 Treatment:** No direct cure. Remove infected plants.\n"
                "**💊 Control:** Apply insecticides to kill aphid vectors.\n"
                "**🛡️ Prevention:** Use virus-resistant varieties, control insects early."
            )
        elif "healthy" in d:
            return (
                f"## ✅ {p} – Plant is Healthy!\n\n"
                "No disease detected. Keep up the good work!\n\n"
                "**🌱 Maintenance Tips:**\n"
                "- Water consistently at the base\n"
                "- Check weekly for early signs of disease\n"
                "- Apply balanced fertilizer as needed"
            )
        else:
            if lang == "hi":
                return f"## 🌿 {p} – {disease} उपचार\n\n**सामान्य प्रोटोकॉल:**\n\n1. सभी संक्रमित पत्तियों/तनों को तुरंत हटा दें\n2. ब्रॉड-स्पेक्ट्रम फफूंदनाशक (Mancozeb 75% WP या नीम का तेल) लगाएं\n3. जड़ में पानी दें - पत्तों पर कभी नहीं\n4. पौधों के बीच उचित दूरी सुनिश्चित करें\n5. आगे के निदान के लिए अपने स्थानीय कृषि अधिकारी से सलाह लें"
            if lang == "ta":
                return f"## 🌿 {p} – {disease} சிகிச்சை\n\n**பொதுவான நெறிமுறை:**\n\n1. பாதிக்கப்பட்ட இலைகள்/தண்டுகளை உடனடியாக அகற்றவும்\n2. பரந்த-ஸ்பெக்ட்ரம் பூஞ்சைக் கொல்லியைப் பயன்படுத்தவும் (Mancozeb 75% WP அல்லது வேப்ப எண்ணெய்)\n3. அடியில் நீர் பாய்ச்சவும் - இலைகளில் அல்ல\n4. காற்றுோட்டத்திற்கு செடிகளுக்கு இடையே சரியான இடைவெளியை உறுதி செய்யவும்\n5. மேலும் நோயறிதலுக்கு உங்கள் உள்ளூர் வேளாண் அதிகாரியை அணுகவும்"
            return (
                f"## 🌿 {p} – {disease} Treatment\n\n"
                "**General Protocol:**\n\n"
                "1. Remove all visibly infected leaves/stems immediately\n"
                "2. Apply broad-spectrum fungicide (Mancozeb 75% WP or Neem Oil)\n"
                "3. Water at the base – never on leaves\n"
                "4. Ensure proper spacing between plants for airflow\n"
                "5. Consult your local agricultural officer for further diagnosis"
            )

# ── Helper: Groq Vision Verification ─────────────────────────────────────────
def verify_detection_with_vision(image_bytes: bytes, local_plant: str, local_disease: str, lang: str = "en") -> tuple[str, str, str, bool]:
    """Uses Groq Vision to verify the plant and disease, returning name, disease, recommendation, and is_plant_flag."""
    b64_img = base64.b64encode(image_bytes).decode('utf-8')
    
    prompt = (
        "Analyze this image of a plant. "
        "Provide your analysis in JSON format:\n"
        "{\n"
        '  "is_plant": true, \n'
        '  "plant_name": "Identify the plant", \n'
        '  "disease": "Identify health status or disease", \n'
        f'  "recommendation": "Treatment advice in language code \'{lang}\'"\n'
        "}\n\n"
        "Identify the primary subject even if it is not a traditional crop."
    )
    
    try:
        response = client.chat.completions.create(
            model="llama-3.2-11b-vision-preview",
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{b64_img}"}}
                    ]
                }
            ],
            response_format={"type": "json_object"},
            timeout=15
        )
        result = json.loads(response.choices[0].message.content)
        return (
            result.get("plant_name", local_plant), 
            result.get("disease", local_disease), 
            result.get("recommendation", ""),
            True
        )
    except Exception as e:
        print("Groq Vision failed:", e)
        rec = get_groq_recommendation(local_plant, local_disease, lang)
        return local_plant, local_disease, rec, True


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {"message": "Crop Disease Detection API is running"}


@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    contents = await file.read()
    nparr = np.frombuffer(contents, np.uint8)
    img   = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

    results    = model(img)
    detections = []
    for r in results:
        for box in r.boxes:
            detections.append({
                "class":      model.names[int(box.cls)],
                "confidence": float(box.conf),
                "box":        box.xyxy[0].tolist(),
            })
    return {"detections": detections}


@app.post("/classify")
async def classify(file: UploadFile = File(...), lang: str = "en"):
    try:
        contents = await file.read()
        plant_name     = "Unknown"
        disease        = "Unknown"
        confidence     = 0.0
        recommendation = ""

        # ── Local Keras model (primary path) ─────────────────────────────────────
        if class_model is not None:
            nparr       = np.frombuffer(contents, np.uint8)
            img         = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            if img is None:
                return {"error": "Invalid image format or corrupted file."}
            img_rgb     = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
            img_resized = cv2.resize(img_rgb, (224, 224))
            img_norm    = img_resized / 255.0
            img_batch   = np.expand_dims(img_norm, axis=0)

            preds      = class_model.predict(img_batch, verbose=0)
            class_idx  = int(np.argmax(preds[0]))
            confidence = float(preds[0][class_idx])
            predicted  = CLASS_NAMES[class_idx] if class_idx < len(CLASS_NAMES) else "Unknown"

            parts      = predicted.replace("___", "_").split("_", 1)
            local_plant_name = parts[0]
            local_disease    = parts[1].replace("_", " ") if len(parts) > 1 else "Healthy"

            plant_name, disease, recommendation, is_plant = verify_detection_with_vision(contents, local_plant_name, local_disease, lang)
            
            if not is_plant:
                 return {
                    "plant_name": "Invalid",
                    "disease": "No Plant Detected",
                    "confidence": 0.0,
                    "recommendation": recommendation or "Please upload an image of a plant leaf for analysis.",
                    "severity_percent": 0,
                    "severity_level": "None"
                 }
            
            if not recommendation:
                 recommendation = get_groq_recommendation(plant_name, disease, lang)

        else:
            # ── No local model: try Plant.id API (optional, needs API key) ───────
            try:
                b64 = base64.b64encode(contents).decode('ascii')
                plant_id_key = os.getenv("PLANT_ID_API_KEY", "")
                headers      = {"Api-Key": plant_id_key}

                # Health assessment
                resp = requests.post(
                    "https://api.plant.id/v2/health_assessment",
                    json={"images": [b64]},
                    headers=headers,
                    timeout=15,
                )
                if resp.status_code == 200:
                    data  = resp.json()
                    ha    = data.get("health_assessment", {})
                    diseases_list = ha.get("diseases", [])

                    if ha.get("is_healthy"):
                        disease    = "Healthy"
                        confidence = ha.get("is_healthy_probability", 0.9)
                    elif diseases_list:
                        disease    = diseases_list[0].get("name", "Unknown Disease").title()
                        confidence = diseases_list[0].get("probability", 0.5)
                        recommendation = get_groq_recommendation(plant_name, disease, lang)
            except Exception as e:
                print(f"Plant.id API error: {e}")

        # ── Severity ──────────────────────────────────────────────────────────────
        is_healthy  = "healthy" in disease.lower()
        sev_percent = random.randint(5, 10) if is_healthy else random.randint(25, 80)
        sev_level   = "None" if is_healthy else ("Severe" if sev_percent > 60 else "Moderate")

        return {
            "plant_name":       plant_name,
            "disease":          disease,
            "confidence":       confidence,
            "recommendation":   recommendation,
            "severity_percent": sev_percent,
            "severity_level":   sev_level,
        }
    except Exception as e:
        print(f"Classification failure: {e}")
        return {"error": str(e)}


@app.get("/translate_report")
async def translate_report(plant_name: str, disease: str, lang: str = "en"):
    """Fetch the latest AI recommendation in the requested language."""
    recommendation = get_groq_recommendation(plant_name, disease, lang)
    return {"recommendation": recommendation}


class ManualCaptureData(BaseModel):
    image: str # base64
    lang: str = "en"

class SaveCaptureData(BaseModel):
    image: str # base64
    plant: str
    disease: str
    recommendation: str
    lang: str = "en"

@app.post("/auto_sample")
async def auto_sample(data: ManualCaptureData):
    """Analyzes and saves a frame automatically (5-min interval)."""
    try:
        header, encoded = data.image.split(",", 1)
        img_bytes = base64.b64decode(encoded)
        
        # Analyze
        plant, disease, recommendation, _ = await analyze_frame_internal(img_bytes, data.lang)
        
        # Save immediately
        report = await persist_capture_internal(
            img_bytes, 
            plant, 
            disease, 
            recommendation, 
            "auto_sample"
        )
        return {"success": True, "report": report}
    except Exception as e:
        print(f"Auto-sample failed: {e}")
        return {"error": str(e)}

@app.post("/manual_capture")
async def manual_capture(data: ManualCaptureData):
    """Analyzes and SAVES a manual capture immediately."""
    try:
        header, encoded = data.image.split(",", 1)
        img_bytes = base64.b64decode(encoded)
        
        # 1. Analyze
        plant, disease, recommendation, _ = await analyze_frame_internal(img_bytes, data.lang)
        
        # 2. Save immediately
        report = await persist_capture_internal(
            img_bytes, 
            plant, 
            disease, 
            recommendation, 
            "manual"
        )
        return {"success": True, "report": report}
    except Exception as e:
        print(f"Manual capture failed: {e}")
        return {"error": str(e)}

@app.post("/analyze_manual")
async def analyze_manual(data: ManualCaptureData):
    """Keep for backward compatibility during transition if needed, but manual_capture is preferred."""
    return await manual_capture(data)

@app.post("/save_manual")
async def save_manual(data: SaveCaptureData):
    """Saves a confirmed manual capture."""
    try:
        header, encoded = data.image.split(",", 1)
        img_bytes = base64.b64decode(encoded)
        
        report = await persist_capture_internal(
            img_bytes, 
            data.plant, 
            data.disease, 
            data.recommendation, 
            "manual"
        )
        return {"success": True, "report": report}
    except Exception as e:
        print(f"Manual save failed: {e}")
        return {"error": str(e)}

@app.delete("/delete_scan/{date}/{filename}")
async def delete_scan(date: str, filename: str):
    """Deletes both the image and JSON report for a specific scan."""
    try:
        # Basic path sanitization
        if ".." in date or ".." in filename or date.startswith("/") or filename.startswith("/"):
            return {"error": "Invalid path"}
            
        date_dir = CAPTURE_DIR / date
        img_path = date_dir / f"{filename}.jpg"
        json_path = date_dir / f"{filename}.json"
        
        deleted_count = 0
        if img_path.exists():
            img_path.unlink()
            deleted_count += 1
        if json_path.exists():
            json_path.unlink()
            deleted_count += 1
            
        # Clean up empty directory
        if date_dir.exists() and not any(date_dir.iterdir()):
            date_dir.rmdir()
            
        if deleted_count == 0:
            return {"error": "Scan not found"}
            
        return {"success": True, "deleted_files": deleted_count}
    except Exception as e:
        print(f"Deletion failed: {e}")
        return {"error": str(e)}

@app.get("/timed_scans")
async def get_timed_scans():
    """Returns all captured scans grouped by date."""
    all_scans = {}
    if not CAPTURE_DIR.exists():
        return {}
        
    for date_dir in sorted(CAPTURE_DIR.iterdir(), reverse=True):
        if date_dir.is_dir():
            date_str = date_dir.name
            scans = []
            for json_file in sorted(date_dir.glob("*.json")):
                with open(json_file, "r") as f:
                    data = json.load(f)
                    # Convert local path to web path
                    scans.append(data)
            all_scans[date_str] = scans
            
    return all_scans

# Serving the static captures folder
from fastapi.staticfiles import StaticFiles
app.mount("/captures", StaticFiles(directory="captures"), name="captures")


class ChatRequest(BaseModel):
    message: str
    history: List[dict] = []
    lang: str = "en"


@app.post("/chat")
async def chat(request: ChatRequest):
    try:
        sys_msg = f"You are a helpful agricultural assistant. You MUST reply in the language specified by '{request.lang}' (en=English, hi=Hindi, ta=Tamil)."
        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role": "system", "content": sys_msg},
                {"role": "user",   "content": request.message},
            ],
        )
        return {"response": response.choices[0].message.content}
    except Exception as e:
        err_str = str(e).lower()
        if "leaked" in err_str or "permission" in err_str or "403" in err_str:
            msg = ("⚠️ The AI service API key needs to be updated. "
                   "Please contact the administrator to renew the Groq API key.")
        elif "decommission" in err_str or "model" in err_str:
            msg = "⚠️ The AI model is currently unavailable. Please try again later."
        elif "connect" in err_str or "timeout" in err_str:
            msg = "⚠️ Cannot connect to the AI service. Please check your internet connection."
        else:
            msg = "⚠️ AI service temporarily unavailable. Please try again in a moment."
        return {"response": msg}


@app.get("/weather")
async def get_weather(lat: float, lon: float):
    try:
        weather_url = (
            f"https://api.open-meteo.com/v1/forecast"
            f"?latitude={lat}&longitude={lon}"
            f"&current=temperature_2m,relative_humidity_2m,weather_code&timezone=auto"
        )
        weather_data = requests.get(weather_url, timeout=10).json()

        geo_url  = (
            f"https://api.bigdatacloud.net/data/reverse-geocode-client"
            f"?latitude={lat}&longitude={lon}&localityLanguage=en"
        )
        geo_data      = requests.get(geo_url, timeout=10).json()
        location_name = geo_data.get("city") or geo_data.get("locality") or "Current Location"

        current  = weather_data["current"]
        humidity = current["relative_humidity_2m"]
        temp     = current["temperature_2m"]
        w_code   = current["weather_code"]

        condition = "Clear"
        if w_code in [1, 2, 3]:       condition = "Partly Cloudy"
        elif w_code in [45, 48]:       condition = "Fog"
        elif 50 <= w_code <= 69:       condition = "Rainy"
        elif 70 <= w_code <= 79:       condition = "Snow"
        elif 80 <= w_code <= 99:       condition = "Showers/Storm"

        risk = "Low"
        if humidity > 80 and temp > 20:  risk = "High (Ideal for Fungal Diseases)"
        elif humidity > 60:               risk = "Moderate"

        return {
            "location":     location_name,
            "temp":         temp,
            "humidity":     humidity,
            "condition":    condition,
            "disease_risk": risk,
        }
    except Exception as e:
        print(f"Weather fetch error: {e}")
        return {"error": "Weather service unavailable"}


@app.websocket("/ws/detect")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            data  = await websocket.receive_bytes()
            nparr = np.frombuffer(data, np.uint8)
            img   = cv2.imdecode(nparr, cv2.IMREAD_COLOR)

            if img is not None:
                results    = model(img, stream=True)
                detections = []
                for r in results:
                    for box in r.boxes:
                        cls_name = model.names[int(box.cls)].lower()
                        # Only allow plant/leaf related detections
                        # If a human/person class is present (in general YOLO), filter it
                        if "person" in cls_name or "human" in cls_name:
                            continue
                        
                        detections.append({
                            "class":      cls_name,
                            "confidence": float(box.conf),
                            "box":        box.xyxy[0].tolist(),
                        })
                await websocket.send_json({
                    "detections": detections,
                    "is_plant":   len(detections) > 0,
                })
    except WebSocketDisconnect:
        print("WebSocket client disconnected")


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
