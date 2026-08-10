# 🚦 AI Traffic Violation Detection & ANPR System

![Python](https://img.shields.io/badge/Python-3.10%2B-blue?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-00FFFF?style=for-the-badge&logo=yolo&logoColor=black)
![PyTorch](https://img.shields.io/badge/PyTorch-2.0%2B-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![Render](https://img.shields.io/badge/Render-Deploy%20Ready-46E3B7?style=for-the-badge&logo=render&logoColor=white)

An end-to-end, production-grade **AI-Based Traffic Violation Detection and Automatic Number Plate Recognition (ANPR)** system built with a high-performance **FastAPI** backend, custom **YOLOv8** deep learning models, **EasyOCR**, and a responsive **React 19 + Vite + TailwindCSS** dashboard.

---

## 🌟 Features & Highlights

- 📊 **Real-time Analytics Dashboard**: Live metrics, daily/monthly violation trends, camera status monitoring, and violation distribution charts.
- 🚗 **Multi-Pass ANPR Engine**: License plate localization using YOLOv8, followed by CLAHE contrast enhancement, Otsu binarization, and EasyOCR string extraction tailored for Indian license plates (`KA01AB4589`).
- 🚦 **Multi-Violation AI Pipeline**:
  - 🔴 **Red Light Jumping Detection**: Signal state tracker combined with stop-line bounding box triggers.
  - ↗️ **Wrong-Way Driving Detection**: Vehicle vector tracking across temporal frame sequences.
  - 🛣️ **Lane & Solid Line Crossing**: Detection of solid road boundaries and vehicle overlap logic.
  - 🪖 **Helmet & Safety Violation**: Head/rider region localization and helmet classification.
- 📹 **Live Detection & Media Processing**:
  - **Image Processing**: Upload snapshots for real-time bounding box annotation and violation extraction.
  - **CCTV Video Processing**: Upload traffic MP4 streams with frame-by-frame overlay, violation tagging, and automated DB recording.
- 📑 **Comprehensive Record Management**:
  - **Violations Ledger**: Paginated, searchable history with status tracking (*Pending*, *Paid*).
  - **ANPR Logs**: License plate search and vehicle history tracking across all cameras.
  - **CSV Export**: One-click export of detection logs for audit and enforcement.
- ☁️ **Cloud & Deployment Ready**: Pre-configured with Docker/Render blueprints (`render.yaml`) and headless OpenCV support.

---

## 📚 Documentation, Datasets & Presentation

Project documentation, presentation slides, datasets info, and system logs are organized across the following directories:

- 📊 **[Project Presentation Slides (`.pptx`)](docs/nvidia%20internship%20ppt.pptx)**: Visual slide deck covering AI system architecture, deep learning models, ANPR workflow, and performance results.
- 📄 **[Project Technical Report (`.docx`)](docs/nvidia%20internship%20report.docx)**: Comprehensive technical report detailing implementation, dataset overview, multi-pass detection pipeline, and benchmarks.
- 📂 **[Centralized Model Datasets Hub](datasets/)**: Consolidated datasets directory containing master documentation ([`datasets/README.md`](datasets/README.md)), machine-readable sources JSON (`dataset_sources.json`), YOLO class mappings (`classes.yaml`), sample annotated images (`sample_images/`), label files (`sample_annotations/`), and test video (`test_video.mp4`).
- 📈 **[System & Detection Audit Logs](logs/README.md)**: Exported violation CSV logs (`logs/sample_violations_log.csv`), ANPR OCR detection logs (`logs/sample_anpr_records.csv`), and runtime execution trace (`logs/system_pipeline.log`).

---

## 🧠 AI Pipeline Architecture

The system utilizes a multi-model architecture operating sequentially across incoming video frames:

```mermaid
flowchart TD
    A[CCTV Stream / Image Input] --> B[Stage 1: YOLOv8 Vehicle Detector & ByteTrack]
    B --> C[Stage 2: Traffic Light State Detector]
    B --> D[Stage 3: Lane Boundary & Solid Line Detector]
    B --> E[Stage 4: Wrong-Way Trajectory Analyzer]
    B --> F[Stage 5: Helmet & Safety Classifier]
    B --> G[Stage 6: License Plate Detector]
    G --> H[CLAHE Preprocessor & Binarizer]
    H --> I[EasyOCR Engine]
    C & D & E & F & I --> J[Rules Engine & Fine Calculation]
    J --> K[SQLite Database & Real-Time Dashboard UI]
```

| Pipeline Stage | Model / Technique | Purpose |
| :--- | :--- | :--- |
| **1. Vehicle Tracking** | `yolov8n.pt` + ByteTrack | Multi-class vehicle tracking (Car, Bike, Bus, Truck, Auto, SUV) |
| **2. Traffic Signal** | `traffic_light_best.pt` | Real-time signal color detection (Red, Yellow, Green) |
| **3. Lane Detection** | `lane_best.pt` | Identification of solid vs dashed lane markings |
| **4. Wrong-Way** | `wrong_way_best.pt` / Vector | Y-axis trajectory vector tracking over sequential frames |
| **5. Safety Detector** | `safety_best.pt` | Rider helmet detection (`helmet` vs `nhelmet`) |
| **6. ANPR Engine** | `license_plate_detector.pt` + CLAHE + EasyOCR | Plate crop localization, contrast enhancement & character extraction |

---

## 🛠️ Tech Stack

### **Backend**
- **Framework**: FastAPI (Python 3.10+)
- **Server**: Uvicorn
- **AI / Computer Vision**: Ultralytics YOLOv8, PyTorch, EasyOCR, OpenCV (`opencv-python-headless`)
- **Database**: SQLite3 (auto-seeded with historical telemetry)

### **Frontend**
- **Framework**: React 19, Vite
- **Styling**: TailwindCSS v4, Lucide React Icons
- **Data Visualization**: Recharts
- **HTTP Client**: Axios with dynamic environment configuration

---

## 📁 Repository Structure

```
Traffic_AI_Project/
├── docs/
│   ├── nvidia internship ppt.pptx     # Project presentation slides
│   └── nvidia internship report.docx  # Detailed project technical report
├── datasets/                          # CENTRALIZED DATASETS HUB
│   ├── README.md                      # Master Datasets documentation
│   ├── dataset_sources.json           # Machine-readable dataset URLs & specs
│   ├── classes.yaml                   # YOLOv8 multi-stage class mappings
│   ├── test_video.mp4                 # Sample CCTV input video stream
│   ├── sample_images/                 # Sample training/test images (JPG)
│   └── sample_annotations/            # YOLO format darknet label files (.txt)
├── logs/
│   ├── README.md                      # Log formats & database export guide
│   ├── sample_violations_log.csv      # Exported traffic violations ledger (CSV)
│   ├── sample_anpr_records.csv        # Exported ANPR detection logs (CSV)
│   └── system_pipeline.log            # System execution runtime trace log
├── backend/
│   ├── main.py                   # FastAPI REST API & AI Inference Pipeline
│   ├── requirements.txt          # Production Python dependencies
│   ├── download_plate_model.py   # Helper to fetch/upgrade license plate weights
│   ├── pipeline_test.py          # Standalone CLI verifier
│   └── *.pt                      # Trained YOLOv8 model weights
├── frontend/
│   ├── src/                      # React components, pages & services
│   ├── package.json              # Frontend dependencies & scripts
│   ├── vite.config.js            # Vite dev server & proxy settings
│   └── .env.example              # Environment variable template
├── .gitignore                    # Excludes binaries, temp files & virtualenvs
├── render.yaml                   # Render Blueprint deployment config
└── README.md                     # Project documentation
```

---

## 🚀 Quick Start (Local Setup)

### Prerequisites
- **Python**: `3.10` or higher
- **Node.js**: `18.0` or higher (with `npm`)

---

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment (optional but recommended)
python -m venv .venv
# On Windows:
.venv\Scripts\activate
# On Linux/macOS:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
python -m uvicorn main:app --reload --port 8000
```
> The backend server will start at `http://127.0.0.1:8000`. API documentation is available at `http://127.0.0.1:8000/docs`.

---

### 2. Frontend Setup

In a new terminal window:

```bash
# Navigate to frontend directory
cd frontend

# Install Node modules
npm install

# Start Vite development server
npm run dev
```
> The frontend application will start at `http://localhost:5173`.

---

## 🌐 Production Deployment (Render)

This project includes a pre-configured [`render.yaml`](render.yaml) Blueprint file for automated full-stack deployment on **Render**.

### Steps to Deploy:
1. Push your repository to GitHub.
2. Log into the [Render Dashboard](https://dashboard.render.com/).
3. Click **New +** → **Blueprint**.
4. Select your **`Traffic_AI_Project`** repository.
5. Render will automatically provision:
   - **`traffic-ai-backend`**: Web Service running FastAPI (`uvicorn backend.main:app --host 0.0.0.0 --port $PORT`).
   - **`traffic-ai-frontend`**: Static Site hosting the React Vite build (`npm run build`).
6. Set `VITE_API_BASE_URL` in the frontend environment variables to point to your live backend URL (e.g. `https://traffic-ai-backend.onrender.com`).

---

## 📡 REST API Reference

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `GET /` | `GET` | API Health & System Information |
| `GET /dashboard` | `GET` | Live telemetry stats & recent 8 violations |
| `GET /cameras` | `GET` | Status & camera metrics across junctions |
| `GET /detections` | `GET` | Paginated detection logs with filtering |
| `GET /violations` | `GET` | Violation table with fine amounts and status |
| `PUT /violations/{id}/status` | `PUT` | Update fine payment status (*Pending* / *Paid*) |
| `GET /anpr` | `GET` | Recognized license plate records |
| `GET /anpr/search?plate=...` | `GET` | Search vehicle violation history by plate |
| `GET /analytics` | `GET` | Aggregated analytics & time-series data |
| `GET /history/export` | `GET` | Download CSV export of detection history |
| `POST /process-image/` | `POST` | Process image upload & return annotated blob |
| `POST /process-cctv/` | `POST` | Process CCTV MP4 video & return annotated stream |

---

## 📄 License

This project is licensed under the **MIT License** — feel free to use and adapt for academic, research, or commercial purposes.
