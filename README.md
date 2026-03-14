# AgroVision AI - Comprehensive Crop Disease Detection System

AgroVision AI is a state-of-the-art platform designed to help farmers detect crop diseases in real-time, get expert AI advice, and predict disease risks based on weather patterns.

## Features
- **YOLOv8 Live Scanning**: Real-time disease detection via webcam or mobile camera.
- **Gemini AI Assistant**: Conversational AI (Gemini 2.0 Flash) for agricultural troubleshooting.
- **Weather Insights**: Local climate monitoring and disease risk prediction.
- **Multilingual UI**: Farmer-friendly interface with Hindi and English support.
- **Premium Design**: Modern, responsive dashboard with glassmorphism aesthetics.

## Tech Stack
- **Frontend**: Next.js, TypeScript, Tailwind CSS, Framer Motion, Lucide Icons.
- **Backend**: FastAPI (Python), YOLOv8 (Ultralytics), Google Gemini API.
- **ML Models**: YOLOv8 (Specialized plant disease weights).

## Prerequisites
- Python 3.9+
- Node.js 18+
- Gemini API Key

## Setup & Running

### 1. Backend
```bash
cd backend
pip install -r requirements.txt
python main.py
```
The backend will run on `http://localhost:8000`.

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
The dashboard will be available at `http://localhost:3000`.

## Directory Structure
- `/backend`: FastAPI server and ML logic.
- `/frontend`: Next.js application.
- `/ml`: Original training scripts and data (Legacy).

## Future Roadmap
- [ ] Mobile app deployment via Expo.
- [ ] Integration with soil sensors.
- [ ] Offline detection mode.
