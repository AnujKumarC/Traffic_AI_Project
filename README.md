# 🚦 AI Traffic Violation Detection & ANPR System

[![GitHub Repository](https://img.shields.io/badge/GitHub-AnujKumarC%2FTraffic__AI__Project-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/AnujKumarC/Traffic_AI_Project.git)
![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![YOLOv8](https://img.shields.io/badge/YOLOv8-Ultralytics-00FFFF?style=for-the-badge&logo=yolo&logoColor=black)
![PyTorch](https://img.shields.io/badge/PyTorch-2.0%2B-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)
![Render](https://img.shields.io/badge/Render-Deploy%20Ready-46E3B7?style=for-the-badge&logo=render&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)

An end-to-end, production-grade **AI-Based Traffic Violation Detection and Automatic Number Plate Recognition (ANPR)** system built with a high-performance **FastAPI** backend, custom **YOLOv8** deep learning models, **EasyOCR**, and a responsive **React 19 + Vite + TailwindCSS** dashboard.

---

## 📌 Table of Contents

- [🌟 Features & Highlights](#-features--highlights)
- [📚 Project Documentation & Reports](#-project-documentation--reports)
- [🧠 AI Pipeline Architecture](#-ai-pipeline-architecture)
- [📊 Datasets & Training Matrix](#-datasets--training-matrix)
- [📈 System & Audit Logs Schema](#-system--audit-logs-schema)
- [🛠️ Tech Stack](#️-tech-stack)
- [💻 Frontend Pages & Dashboard](#-frontend-pages--dashboard)
- [📁 Repository Structure](#-repository-structure)
- [🚀 Quick Start (Local Setup)](#-quick-start-local-setup)
- [🌐 Production Deployment (Render)](#-production-deployment-render)
- [📡 REST API Reference](#-rest-api-reference)
- [⚙️ Environment Variables](#️-environment-variables)
- [📄 License & Citation](#-license--citation)

---

## 🌟 Features & Highlights

- 📊 **Real-time Analytics Dashboard**: Live metrics, daily/monthly violation trends, camera status monitoring, and violation distribution charts powered by Recharts.
- 🚗 **Multi-Pass ANPR Engine**: License plate localization using custom YOLOv8 (`license_plate_detector.pt`), followed by CLAHE contrast enhancement, Otsu binarization, and EasyOCR string extraction tailored for standard and Indian license plates (`KA01AB4589`).
- 🚦 **Multi-Violation AI Detection Pipeline**:
  - 🔴 **Red Light Jumping Detection**: Signal state tracker (`traffic_light_best.pt`) combined with stop-line bounding box triggers.
  - ↗️ **Wrong-Way Driving Detection**: Vehicle vector tracking across temporal frame sequences (`wrong_way_best.pt`).
  - 🛣️ **Lane & Solid Line Crossing**: Solid road line segmentation and vehicle boundary overlap detection (`lane_best.pt`).
  - 🪖 **Helmet & Safety Violation**: Rider region localization and helmet compliance classification (`safety_best.pt`).
- 📹 **Live Detection & Media Processing**:
  - **Image Processing**: Upload static traffic snapshots for instant bounding box annotation and violation extraction.
  - **CCTV Video Stream Processing**: Upload traffic MP4 streams with frame-by-frame overlay, violation tagging, and automated database logging.
- 📑 **Comprehensive Record Management**:
  - **Violations Ledger**: Paginated, searchable history with status tracking (*Pending*, *Paid*).
  - **ANPR Records**: License plate search and vehicle history tracking across all monitored junctions.
  - **CSV Data Export**: One-click export of detection logs and violation ledgers for enforcement and audit.
- ☁️ **Cloud & Deployment Ready**: Pre-configured with Render blueprint (`render.yaml`) and headless OpenCV support.

---

## 📚 Project Documentation & Reports

Project reports, presentation slides, dataset specifications, and audit logs are available directly within the repository:

| Resource | Path | Description |
| :--- | :--- | :--- |
| 📊 **Presentation Deck** | [`docs/nvidia internship ppt.pptx`](docs/nvidia%20internship%20ppt.pptx) | Visual slide deck covering system architecture, deep learning models, ANPR workflow, and performance results. |
| 📄 **Technical Report** | [`docs/nvidia internship report.docx`](docs/nvidia%20internship%20report.docx) | Comprehensive report detailing implementation, dataset overview, multi-pass detection pipeline, and benchmarks. |
| 📂 **Datasets Hub** | [`datasets/`](datasets/) | Consolidated datasets directory containing `dataset_sources.json`, `classes.yaml`, and sample CCTV stream `test_video.mp4`. |
| 📈 **System & Audit Logs** | [`logs/`](logs/) | Exported violation CSV logs (`logs/sample_violations_log.csv`), ANPR OCR records (`logs/sample_anpr_records.csv`), and trace (`logs/system_pipeline.log`). |

---

## 🧠 AI Pipeline Architecture

The system utilizes a multi-model deep learning pipeline operating sequentially across incoming frames:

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
    J --> K[SQLite Database & Dashboard UI]
```

### Pipeline Stage Model Specifications

| Pipeline Stage | Model Weight / Technique | Purpose & Function |
| :--- | :--- | :--- |
| **1. Vehicle Tracking** | `yolov8n.pt` + ByteTrack | Multi-class vehicle tracking (Car, Bike, Bus, Truck, Auto, SUV) |
| **2. Traffic Signal State** | `traffic_light_best.pt` | Real-time signal color detection (Red, Yellow, Green) |
| **3. Lane Markings** | `lane_best.pt` | Identification of solid vs dashed lane boundary markings |
| **4. Direction & Trajectory** | `wrong_way_best.pt` / Vector | Y-axis movement direction tracking across temporal frame sequences |
| **5. Safety Equipment** | `safety_best.pt` | Two-wheeler rider helmet detection (`helmet` vs `nhelmet`) |
| **6. ANPR & Plate Extraction** | `license_plate_detector.pt` + CLAHE + EasyOCR | Plate crop localization, contrast enhancement & character recognition |

---

## 📊 Datasets & Training Matrix

The system integrates multi-stage YOLOv8 computer vision models fine-tuned on specialized real-world traffic datasets:

| # | Pipeline Stage | Model File | Official Dataset Name & Source | Annotated Classes | Purpose & Function | Dataset Source Link |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Vehicle Detector** | `backend/yolov8n.pt` | COCO Traffic & Indian Vehicle Dataset | `car`, `motorcycle`, `bus`, `truck`, `auto`, `suv` | Multi-class vehicle tracking & localization | [COCO Dataset](https://cocodataset.org/#explore) |
| **2** | **ANPR License Plate** | `backend/license_plate_detector.pt` | Roboflow License Plate Detection Dataset | `license_plate` | Plate crop localization for CLAHE & EasyOCR | [Roboflow ANPR](https://universe.roboflow.com/jodaryle-factor-gjkmr/license-plate-object-detection) |
| **3** | **Helmet & Rider Safety** | `backend/safety_best.pt` | Two-Wheeler Safety & Helmet Dataset | `helmet`, `nhelmet`, `head`, `rider` | Rider safety & helmet compliance detection | [Kaggle Helmet Dataset](https://www.kaggle.com/datasets/andrewmvd/helmet-detection) |
| **4** | **Traffic Signal State** | `backend/traffic_light_best.pt` | Urban Intersection Traffic Signal Dataset | `red_light`, `yellow_light`, `green_light`, `off_light` | Real-time signal color tracking for red-light jumping | [Roboflow Signal Dataset](https://universe.roboflow.com/traffic-signal/traffic-light-detection) |
| **5** | **Road Lane Boundary** | `backend/lane_best.pt` | TuSimple & Solid Road Markings Dataset | `solid_white_line`, `solid_yellow_line`, `dashed_line` | Solid line boundary detection & vehicle overlap | [TuSimple Dataset](https://github.com/TuSimple/tusimple-benchmark) |
| **6** | **Wrong-Way Motion** | `backend/wrong_way_best.pt` | Sequential Traffic CCTV Trajectory Dataset | `vehicle_vector`, `reverse_flow` | Motion displacement tracking against lane direction | CCTV Trajectory Dataset |
| **7** | **CCTV Test Stream** | `datasets/test_video.mp4` | Urban Intersection CCTV Stream | Real-world traffic MP4 (1080p, 30fps) | End-to-end inference testing & automated DB logging | Included in [`datasets/`](datasets/) |

> ⚡ **Roboflow Export & Google Colab GPU Training Workflow**:
> - All custom vision models (`license_plate_detector.pt`, `traffic_light_best.pt`, `safety_best.pt`, `lane_best.pt`, `wrong_way_best.pt`) were curated and exported directly from **Roboflow Universe** in **YOLOv8 PyTorch format**.
> - Model fine-tuning and hyperparameter optimization were executed on **Google Colab (Tesla T4 GPU)** for 100+ epochs using Ultralytics YOLOv8.

### Annotation & Coordinate System

All dataset bounding box annotations adhere to normalized **YOLO Darknet coordinates**:
$$\text{Bounding Box Format}: \quad \langle \text{class\_id} \rangle \quad \langle x_{\text{center}} \rangle \quad \langle y_{\text{center}} \rangle \quad \langle \text{width} \rangle \quad \langle \text{height} \rangle$$
Where coordinates $x, y, w, h \in [0.0, 1.0]$ are relative to image width and height.

---

## 📈 System & Audit Logs Schema

The [`logs/`](logs/) directory contains system execution logs and exported CSV telemetry records for audit and validation:

### 1. `logs/sample_violations_log.csv`
Contains 100 sample traffic violation records exported from the database (`backend/traffic.db`):

| Field Column | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Unique violation primary key |
| `detection_id` | String | Associated detection frame telemetry UUID |
| `camera_id` | String | Originating CCTV camera identifier (e.g. `CAM_01`) |
| `vehicle_type` | String | Classified vehicle category (`Car`, `Motorcycle`, `Bus`, `Truck`, `Auto`) |
| `plate_number` | String | ANPR extracted license plate text (`KA01AB4589`) |
| `violation_type` | String | Violation category (`Red Light Jumping`, `Wrong-Way Driving`, `No Helmet`, `Solid Line Crossing`) |
| `location` | String | Junction / Intersection location name |
| `fine_amount` | Integer | Automated fine penalty in INR (₹) |
| `status` | String | Enforcement state (`Pending`, `Paid`, `Under Review`) |
| `timestamp` | String | ISO 8601 violation timestamp |

### 2. `logs/sample_anpr_records.csv`
Contains sample license plate recognition logs extracted by the multi-pass OCR engine:

| Field Column | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Unique ANPR record identifier |
| `plate_number` | String | Extracted alphanumeric license plate string |
| `ocr_confidence` | Float | EasyOCR character recognition confidence score (0.00 – 1.00) |
| `vehicle_type` | String | Detected vehicle class |
| `camera_id` | String | Camera location tag |
| `timestamp` | String | Detection timestamp |

---

## 🛠️ Tech Stack

### **Backend Framework & Machine Learning**
- **Framework**: FastAPI (Python 3.10+)
- **Server**: Uvicorn ASGI Server
- **Deep Learning / Vision**: Ultralytics YOLOv8, PyTorch 2.0+, EasyOCR, OpenCV (`opencv-python-headless`)
- **Database**: SQLite3 (`traffic.db` auto-seeded with historical telemetry)
- **Data Handling**: Pandas, NumPy, Pillow

### **Frontend & User Interface**
- **Framework**: React 19, Vite 6
- **Styling**: TailwindCSS v4, Lucide React Icons
- **Visualization**: Recharts (interactive bar, line, and pie charts)
- **HTTP Client**: Axios with dynamic API base URL handling

---

## 💻 Frontend Pages & Dashboard

The frontend web application provides a comprehensive suite of views for monitoring and managing traffic enforcement:

1. 📊 **Dashboard**: Real-time summary statistics, active camera statuses, recent violations feed, and system metrics.
2. 📹 **Live Detection**: Interactive live CCTV feed monitoring with model overlay toggles (ANPR, Speed, Helmet, Red Light, Lane Crossing).
3. 📸 **Upload Image**: Snapshot analyzer supporting drag-and-drop image upload, instant AI detection, bounding box preview, and violation details.
4. 🎥 **Upload Video**: CCTV MP4 stream processor with full frame-by-frame analysis, progress tracking, and log output.
5. ⚠️ **Violations Ledger**: Filterable table of recorded violations with status management (*Pending* / *Paid*) and detailed violation modal.
6. 🚗 **ANPR Search**: Dedicated license plate lookup tool displaying full vehicle history, associated violations, and detection snapshots.
7. 📈 **Analytics**: Deep-dive analytical reports with time-series charts, junction-wise distribution, and violation category breakdowns.
8. 📑 **History**: Searchable audit log of all system detections with CSV export functionality.
9. ⚙️ **Settings**: Camera junction configuration, threshold sliders (confidence, speed limits), and system options.
10. 📋 **Reports**: Automated report generator for daily, weekly, and monthly enforcement summaries.

---

## 📁 Repository Structure

```
Traffic_AI_Project/
├── docs/
│   ├── nvidia internship ppt.pptx     # Project presentation slides (PowerPoint)
│   └── nvidia internship report.docx  # Project technical report (Word Document)
├── datasets/                          # Centralized dataset sources & configuration
│   ├── dataset_sources.json           # Dataset metadata & download links
│   ├── classes.yaml                   # YOLOv8 class label mapping configuration
│   └── test_video.mp4                 # CCTV sample test video stream
├── logs/
│   ├── sample_violations_log.csv      # Exported traffic violations log (CSV)
│   ├── sample_anpr_records.csv        # Exported ANPR detection log (CSV)
│   └── system_pipeline.log            # System execution runtime trace
├── backend/
│   ├── main.py                   # FastAPI REST server & AI inference engine
│   ├── requirements.txt          # Python backend dependencies
│   ├── download_plate_model.py   # Script to download/verify ANPR model weights
│   ├── pipeline_test.py          # Standalone backend CLI pipeline verifier
│   ├── traffic.db                # SQLite database with system records
│   └── *.pt                      # Trained YOLOv8 model weights (.pt files)
├── frontend/
│   ├── src/                      # React components, pages & API service layer
│   │   ├── components/           # Navbar, Header, LoadingSpinner, etc.
│   │   ├── pages/                # Dashboard, ANPR, Violations, LiveDetection, etc.
│   │   └── services/             # Axios API service configuration
│   ├── package.json              # Frontend npm package dependencies & scripts
│   ├── vite.config.js            # Vite build server setup & API proxies
│   └── .env.example              # Environment variables template
├── .gitignore                    # Git exclusion rules
├── render.yaml                   # Render Blueprint multi-service deployment config
└── README.md                     # Project master README documentation
```

---

## 🚀 Quick Start (Local Setup)

### Prerequisites

Ensure you have the following installed on your local system:
- **Python**: `3.10` or higher ([Download Python](https://www.python.org/downloads/))
- **Node.js**: `18.0` or higher ([Download Node.js](https://nodejs.org/))
- **Git**: ([Download Git](https://git-scm.com/))

---

### Step 1: Clone the Repository

```bash
git clone https://github.com/AnujKumarC/Traffic_AI_Project.git
cd Traffic_AI_Project
```

---

### Step 2: Backend Setup

1. Open a terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   - **Windows**:
     ```powershell
     python -m venv .venv
     .venv\Scripts\activate
     ```
   - **Linux / macOS**:
     ```bash
     python3 -m venv .venv
     source .venv/bin/activate
     ```

3. Install required Python packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Start the FastAPI development server:
   ```bash
   python -m uvicorn main:app --reload --port 8000
   ```
   > 💡 The FastAPI server will start at `http://127.0.0.1:8000`. You can test endpoints via Swagger UI at `http://127.0.0.1:8000/docs`.

---

### Step 3: Frontend Setup

1. Open a **new terminal window** and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```

2. Install Node dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   > 💡 The web application will launch at `http://localhost:5173`.

---

## 🌐 Production Deployment (Render)

This repository includes a [`render.yaml`](render.yaml) Blueprint file configured for zero-downtime deployment on [Render](https://render.com).

### Deployment Steps:

1. Push your repository code to GitHub:
   ```bash
   git push origin main
   ```
2. Log into the [Render Dashboard](https://dashboard.render.com/).
3. Click **New +** → **Blueprint**.
4. Connect your **`Traffic_AI_Project`** repository.
5. Render automatically creates two web services:
   - **`traffic-ai-backend`**: FastAPI Python Web Service (`uvicorn backend.main:app --host 0.0.0.0 --port $PORT`).
   - **`traffic-ai-frontend`**: React Vite Static Site (`npm run build`, serving `./frontend/dist`).
6. Set the frontend environment variable `VITE_API_BASE_URL` to your backend URL (e.g., `https://traffic-ai-backend.onrender.com`).

---

## 📡 REST API Reference

The FastAPI backend exposes the following RESTful API endpoints:

| Endpoint | HTTP Method | Description |
| :--- | :---: | :--- |
| `GET /` | `GET` | System health status and active AI model list |
| `GET /dashboard` | `GET` | Live telemetry counters and recent violation logs |
| `GET /cameras` | `GET` | List of CCTV camera locations, status, and frame rates |
| `GET /detections` | `GET` | Searchable & paginated vehicle detection records |
| `GET /violations` | `GET` | Traffic violations ledger with fine details and payment status |
| `PUT /violations/{id}/status` | `PUT` | Update fine payment status (*Pending* / *Paid*) |
| `GET /anpr` | `GET` | List of recognized license plate records |
| `GET /anpr/search?plate=...` | `GET` | Vehicle lookup by license plate number |
| `GET /analytics` | `GET` | Time-series violation counts and category distribution |
| `GET /history/export` | `GET` | Download full detection history as a CSV file |
| `POST /process-image/` | `POST` | Process image upload and return annotated image + JSON detections |
| `POST /process-cctv/` | `POST` | Process CCTV video file and return detection overlay stream |

---

## ⚙️ Environment Variables

### Frontend Environment Variables (`frontend/.env`)

| Variable Name | Default Value | Description |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000` | Backend API base URL for production builds |

---

## 📄 License & Citation

This project is licensed under the **MIT License**.

```
MIT License

Copyright (c. 2026) Anuj Kumar C

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software.
```
