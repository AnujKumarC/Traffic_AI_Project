# 🚦 AI Traffic Violation Detection & ANPR System

[![GitHub Repository](https://img.shields.io/badge/GitHub-AnujKumarC%2FTraffic__AI__Project-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/AnujKumarC/Traffic_AI_Project.git)
[![Roboflow Universe](https://img.shields.io/badge/Datasets-Roboflow%20Universe-purple?style=for-the-badge&logo=roboflow&logoColor=white)](https://universe.roboflow.com)
[![YOLOv8](https://img.shields.io/badge/Models-YOLOv8%20PyTorch-00FFFF?style=for-the-badge&logo=yolo&logoColor=black)](https://ultralytics.com)
[![Google Colab](https://img.shields.io/badge/Training-Google%20Colab%20T4%20GPU-F9AB00?style=for-the-badge&logo=googlecolab&logoColor=white)](https://colab.research.google.com)
[![Python](https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100%2B-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Render](https://img.shields.io/badge/Render-Deploy%20Ready-46E3B7?style=for-the-badge&logo=render&logoColor=white)](https://render.com)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

An end-to-end, production-grade **AI-Based Traffic Violation Detection and Automatic Number Plate Recognition (ANPR)** system. Built with **100% Roboflow Universe datasets in YOLOv8 PyTorch format**, trained on **Google Colab (Tesla T4 GPU)**, powered by a high-performance **FastAPI** backend, and featured with a responsive **React 19 + Vite + TailwindCSS** web dashboard.

---

## 📌 Table of Contents

- [🌟 Features & Highlights](#-features--highlights)
- [🎓 Faculty Evaluation & Project Deliverables](#-faculty-evaluation--project-deliverables)
- [🧠 AI Pipeline Architecture](#-ai-pipeline-architecture)
- [📊 Roboflow Datasets & YOLOv8 Training Matrix](#-roboflow-datasets--yolov8-training-matrix)
- [📈 System & Audit Telemetry Schema](#-system--audit-telemetry-schema)
- [🛠️ Tech Stack](#️-tech-stack)
- [💻 Frontend Dashboard Views](#-frontend-dashboard-views)
- [📁 Repository Structure](#-repository-structure)
- [🚀 Quick Start (Local Setup)](#-quick-start-local-setup)
- [🌐 Production Deployment (Render Blueprint)](#-production-deployment-render-blueprint)
- [📡 REST API Reference](#-rest-api-reference)
- [📄 License & Citation](#-license--citation)

---

## 🌟 Features & Highlights

- 📊 **Real-time Analytics Dashboard**: Live telemetry metrics, daily/monthly violation trends, camera junction statuses, and category distribution charts powered by Recharts.
- 🚗 **Multi-Pass ANPR Engine**: License plate crop localization using custom YOLOv8 (`license_plate_detector.pt`), followed by CLAHE adaptive contrast enhancement, Otsu threshold binarization, and EasyOCR string extraction tailored for standard and Indian license plates (`KA01AB4589`).
- 🚦 **Multi-Violation AI Detection Pipeline**:
  - 🔴 **Red Light Jumping Detection**: Signal state tracker (`traffic_light_best.pt`) combined with stop-line bounding box overlap triggers.
  - ↗️ **Wrong-Way Driving Detection**: Vehicle vector trajectory tracking across sequential temporal frames (`wrong_way_best.pt`).
  - 🛣️ **Lane & Solid Line Crossing**: Solid road boundary line segmentation and vehicle edge intersection detection (`lane_best.pt`).
  - 🪖 **Helmet & Safety Violation**: Two-wheeler rider region localization and helmet compliance classification (`safety_best.pt`).
- 📹 **Live Detection & Media Processing**:
  - **Image Processing**: Upload traffic snapshots for real-time bounding box annotations, violation classification, and JSON output.
  - **CCTV Video Processing**: Upload traffic MP4 streams with frame-by-frame overlay, violation tagging, and automated SQLite DB logging.
- 📑 **Comprehensive Record Management**:
  - **Violations Ledger**: Paginated, searchable violation history with status management (*Pending*, *Paid*).
  - **ANPR Logs**: License plate search and vehicle history tracking across all monitored junctions.
  - **CSV Data Export**: One-click export of detection logs for enforcement and audit reporting.
- ☁️ **Cloud & Deployment Ready**: Pre-configured with Render blueprint (`render.yaml`) and headless OpenCV support.

---

## 🎓 Faculty Evaluation & Project Deliverables

| Deliverable Criterion | File Path / Location | Description & Verification Status |
| :--- | :--- | :--- |
| **💻 Source Code (Backend)** | [`backend/main.py`](backend/main.py) | FastAPI REST Server, AI Inference Pipeline, SQLite DB Seeding |
| **💻 Source Code (Frontend)** | [`frontend/src/`](frontend/src/) | React 19 + Vite Web Application (10 Pages & Components) |
| **☁️ Deployment Blueprint** | [`render.yaml`](render.yaml) | Production Render blueprint for automated multi-service deployment |
| **📊 Datasets Hub** | [`datasets/dataset_sources.json`](datasets/dataset_sources.json) | 100% Roboflow Universe datasets in YOLOv8 PyTorch format |
| **🏷️ Class Schema** | [`datasets/classes.yaml`](datasets/classes.yaml) | Ultralytics YOLOv8 class mapping schema (18 classes across 6 stages) |
| **🎥 Real-World Test Stream** | [`datasets/test_video.mp4`](datasets/test_video.mp4) | Urban intersection CCTV video stream for end-to-end verification |
| **📈 System Audit Logs** | [`logs/sample_violations_log.csv`](logs/sample_violations_log.csv) | Exported 100 sample traffic violations ledger (CSV) |
| **🚗 ANPR Detection Logs** | [`logs/sample_anpr_records.csv`](logs/sample_anpr_records.csv) | Exported license plate OCR recognition logs (CSV) |
| **📜 Execution Trace Log** | [`logs/system_pipeline.log`](logs/system_pipeline.log) | System runtime initialization & model loading execution log |
| **📊 Presentation Slides** | [`docs/nvidia internship ppt.pptx`](docs/nvidia%20internship%20ppt.pptx) | Official project slide deck covering architecture, models & benchmarks |
| **📄 Technical Report** | [`docs/nvidia internship report.docx`](docs/nvidia%20internship%20report.docx) | Comprehensive technical report and system documentation |
| **🐙 Version Control** | [`GitHub Repository`](https://github.com/AnujKumarC/Traffic_AI_Project.git) | Complete Git history, clean branch structure, and remote sync |

---

## 🧠 AI Pipeline Architecture

The system utilizes a multi-model deep learning pipeline operating sequentially across incoming video frames:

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

| Pipeline Stage | Model File | Platform / Format | Purpose & Function |
| :--- | :--- | :--- | :--- |
| **1. Vehicle Tracking** | `yolov8n.pt` + ByteTrack | Roboflow / YOLOv8 PyTorch | Multi-class vehicle tracking (Car, Bike, Bus, Truck, Auto, SUV) |
| **2. Traffic Signal State** | `traffic_light_best.pt` | Roboflow / YOLOv8 PyTorch | Real-time signal color detection (`red_light`, `yellow_light`, `green_light`) |
| **3. Lane Markings** | `lane_best.pt` | Roboflow / YOLOv8 PyTorch | Identification of solid vs dashed lane boundary markings |
| **4. Direction & Trajectory** | `wrong_way_best.pt` | Roboflow / YOLOv8 PyTorch | Y-axis movement direction tracking across temporal frame sequences |
| **5. Safety Equipment** | `safety_best.pt` | Roboflow / YOLOv8 PyTorch | Two-wheeler rider helmet detection (`helmet` vs `nhelmet`) |
| **6. ANPR & Plate Extraction** | `license_plate_detector.pt` + CLAHE + EasyOCR | Roboflow / YOLOv8 PyTorch | Plate crop localization, contrast enhancement & character recognition |

---

## 📊 Roboflow Datasets & YOLOv8 Training Matrix

> ⚡ **100% Roboflow Universe Datasets & Google Colab GPU Training**:
> - All training datasets were collected from **Roboflow Universe** (`https://universe.roboflow.com`) in **YOLOv8 PyTorch Darknet format**.
> - Model training and hyperparameter tuning were conducted on **Google Colab (Tesla T4 GPU)** for 100+ epochs using Ultralytics YOLOv8.

| # | Pipeline Stage | Model File | Roboflow Dataset Name | Platform | Format | Training Environment | Classes | Source Link |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Vehicle Detector** | `backend/yolov8n.pt` | Roboflow Vehicle & Traffic Detection | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `car`, `motorcycle`, `bus`, `truck`, `auto_rickshaw`, `suv` | [Roboflow Vehicles](https://universe.roboflow.com/search?q=vehicle+detection) |
| **2** | **ANPR License Plate** | `backend/license_plate_detector.pt` | Roboflow License Plate Detection (v6) | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `license_plate` | [Roboflow ANPR](https://universe.roboflow.com/jodaryle-factor-gjkmr/license-plate-object-detection) |
| **3** | **Helmet & Rider Safety** | `backend/safety_best.pt` | Roboflow Two-Wheeler Safety Dataset | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `helmet`, `nhelmet`, `head`, `rider` | [Roboflow Helmets](https://universe.roboflow.com/search?q=helmet+detection) |
| **4** | **Traffic Signal State** | `backend/traffic_light_best.pt` | Roboflow Urban Traffic Light Dataset | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `red_light`, `yellow_light`, `green_light`, `off_light` | [Roboflow Signals](https://universe.roboflow.com/traffic-signal/traffic-light-detection) |
| **5** | **Road Lane Boundary** | `backend/lane_best.pt` | Roboflow Solid Lane Markings Dataset | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `solid_white_line`, `solid_yellow_line`, `dashed_line` | [Roboflow Lanes](https://universe.roboflow.com/search?q=lane+detection) |
| **6** | **Wrong-Way Motion** | `backend/wrong_way_best.pt` | Roboflow Sequential Trajectory Dataset | Roboflow Universe | YOLOv8 PyTorch | Google Colab T4 GPU | `vehicle_vector`, `reverse_flow` | [Roboflow Trajectory](https://universe.roboflow.com/search?q=traffic+direction) |
| **7** | **CCTV Test Stream** | `datasets/test_video.mp4` | Urban Intersection CCTV Stream | Datasets Directory | MP4 (1080p, 30fps) | Test Stream | Real-world traffic video | Included in `datasets/` |

### Annotation Coordinate Standard

All Roboflow dataset bounding box annotations adhere to normalized **YOLO Darknet coordinates**:
$$\text{Bounding Box Format}: \quad \langle \text{class\_id} \rangle \quad \langle x_{\text{center}} \rangle \quad \langle y_{\text{center}} \rangle \quad \langle \text{width} \rangle \quad \langle \text{height} \rangle$$
Where coordinates $x, y, w, h \in [0.0, 1.0]$ are relative to image width and height.

---

## 📈 System & Audit Telemetry Schema

The [`logs/`](logs/) directory contains exported CSV telemetry records for audit and validation:

### 1. `logs/sample_violations_log.csv`
Contains 100 sample traffic violation records exported from the database (`backend/traffic.db`):

| Field Column | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Unique violation primary key |
| `detection_id` | String | Associated detection frame telemetry UUID |
| `camera_id` | String | Originating CCTV camera identifier (e.g. `CAM_01`) |
| `vehicle_type` | String | Classified vehicle category (`Car`, `Motorcycle`, `Bus`, `Truck`, `Auto`) |
| `plate_number` | String | ANPR extracted license plate text (`KA01AB4589`) |
| `violation_type` | String | Violation category (`Red Light Jumping`, `Wrong Way Driving`, `No Helmet`, `Lane Violation`) |
| `location` | String | Junction / Intersection location name |
| `fine_amount` | Integer | Automated fine penalty in INR (₹) |
| `status` | String | Enforcement state (`Pending`, `Paid`) |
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
- **Dataset Platform**: Roboflow Universe (YOLOv8 PyTorch format)
- **Training Infrastructure**: Google Colab (Tesla T4 GPU)
- **Database**: SQLite3 (`traffic.db` auto-seeded with historical telemetry)

### **Frontend & User Interface**
- **Framework**: React 19, Vite 6
- **Styling**: TailwindCSS v4, Lucide React Icons
- **Visualization**: Recharts (interactive bar, line, and pie charts)
- **HTTP Client**: Axios with dynamic API base URL handling

---

## 💻 Frontend Dashboard Views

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
│   ├── nvidia internship ppt.pptx     # Official project presentation slides (PowerPoint)
│   └── nvidia internship report.docx  # Detailed project technical report (Word Document)
├── datasets/                          # Centralized Roboflow datasets & specifications
│   ├── dataset_sources.json           # Machine-readable dataset URLs, Colab specs & metadata
│   ├── classes.yaml                   # YOLOv8 18-class label mapping schema
│   └── test_video.mp4                 # CCTV sample test video stream
├── logs/
│   ├── sample_violations_log.csv      # Exported traffic violations ledger (CSV)
│   ├── sample_anpr_records.csv        # Exported ANPR detection log (CSV)
│   └── system_pipeline.log            # System execution runtime trace log
├── backend/
│   ├── main.py                   # FastAPI REST server & AI inference pipeline
│   ├── requirements.txt          # Python backend dependencies
│   ├── download_plate_model.py   # Roboflow API integration script for weight updates
│   ├── pipeline_test.py          # Standalone CLI verifier for the 5-YOLOv8 model suite
│   ├── traffic.db                # SQLite database with seeded system records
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

## 🌐 Production Deployment (Render Blueprint)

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
