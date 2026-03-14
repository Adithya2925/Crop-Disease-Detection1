# System Flow Architecture

This document describes the high-level data flow and interaction between the components of the Crop Disease Detection system.

## 1. High-Level Flow Diagram

```mermaid
graph TD
    User([User]) -->|Upload/Live Capture| Frontend[Next.js Frontend]
    
    subgraph "Real-Time Layer (WebSockets)"
        Frontend <-->|Binary Frames| WS[FastAPI WebSocket]
        WS -->|Frame| YOLO[YOLOv8 Model]
        YOLO -->|Bounding Boxes| Frontend
    end

    subgraph "Analysis Layer (HTTP)"
        Frontend -->|Base64 Image| API[FastAPI /analyze_manual]
        API -->|Image Bytes| CNN[Local CNN Model]
        CNN -->|Initial Guess| API
        API -->|Image + Guess| Groq[Groq Vision AI]
        Groq -->|Final Diagnosis & Report| API
    end

    subgraph "Persistence Layer"
        API -->|JSON + JPG| Storage[(Local captures/ Folder)]
        Storage -->|History Data| Timeline[Frontend Timeline View]
    end

    API -->|Review Modal| User
    User -->|Save/Discard| API
```

## 2. Component Descriptions

### **A. User Interaction (The Trigger)**
The user either uploads a leaf file or uses the **Live Scanner**. 
- **Upload**: Directly triggers the Analysis Layer.
- **Live Scanner**: Triggers the Real-Time Layer (YOLO) for constant feedback and allows for a "Manual Capture" which then moves to the Analysis Layer.

### **B. Real-Time Layer (YOLOv8)**
- **Stream**: The frontend sends webcam frames as binary data through a WebSocket.
- **Filtering**: YOLO detects if a plant is present and **ignores humans**.
- **Overlay**: Bounding boxes are drawn on the UI to guide the user to center the leaf.

### **C. Analysis Layer (The Intelligence)**
This is a "Hybrid" pipeline:
1.  **FastAPI** receives the image.
2.  **Local CNN (TensorFlow)** runs in milliseconds to get a "fast guess" based on the PlantVillage dataset patterns.
3.  **Groq Vision AI (Llama 3.2)** receives the image and the local guess. It verifies if the subject is actually a leaf and corrects any classification errors.
4.  **Llama 3.1** translates the final technical diagnosis into a friendly agricultural report in **English, Hindi, or Tamil**.

### **D. Review & Persistence**
- **Decision Step**: The AI report is shown to the user in a preview. 
- **Confirmation**: If the user clicks **"Save to History"**, the backend commits the image and the JSON report to the `captures/YYYY-MM-DD/` directory.
- **Timeline**: The frontend refreshes its history to show the new "Digital Twin" of the crop's health.

---
🚜 **AgroVision AI Architecture**
