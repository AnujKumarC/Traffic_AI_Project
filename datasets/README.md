# 📂 Centralized Project Datasets Hub

This directory serves as the official centralized hub for all deep learning training datasets, source references, annotation specs, class mappings, and testing media powering the **AI Traffic Violation Detection & ANPR System**.

---

## 📊 Complete Datasets & Training Matrix

The system integrates multi-stage YOLOv8 computer vision models fine-tuned on specialized real-world traffic datasets:

| # | Pipeline Stage | Model File | Official Dataset Name & Source | Annotated Classes | Purpose & Function | Dataset Source Link |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | **Vehicle Detector** | `backend/yolov8n.pt` | COCO Traffic & Indian Vehicle Dataset | `car`, `motorcycle`, `bus`, `truck`, `auto`, `suv` | Multi-class vehicle tracking & localization | [COCO Dataset](https://cocodataset.org/#explore) |
| **2** | **ANPR License Plate** | `backend/license_plate_detector.pt` | Roboflow License Plate Detection Dataset (v6) | `license_plate` | Plate crop localization for CLAHE & EasyOCR | [Roboflow ANPR](https://universe.roboflow.com/jodaryle-factor-gjkmr/license-plate-object-detection) |
| **3** | **Helmet & Rider Safety** | `backend/safety_best.pt` | Two-Wheeler Safety & Helmet Detection Dataset | `helmet`, `nhelmet`, `head`, `rider` | Rider safety & helmet compliance detection | [Kaggle Helmet Dataset](https://www.kaggle.com/datasets/andrewmvd/helmet-detection) |
| **4** | **Traffic Signal State** | `backend/traffic_light_best.pt` | Urban Intersection Traffic Signal Dataset | `red_light`, `yellow_light`, `green_light`, `off_light` | Real-time signal color tracking for red-light jumping | [Roboflow Signal Dataset](https://universe.roboflow.com/traffic-signal/traffic-light-detection) |
| **5** | **Road Lane Boundary** | `backend/lane_best.pt` | TuSimple & Solid Road Markings Dataset | `solid_white_line`, `solid_yellow_line`, `dashed_line` | Solid line boundary detection & vehicle overlap | [TuSimple Dataset](https://github.com/TuSimple/tusimple-benchmark) |
| **6** | **Wrong-Way Motion** | `backend/wrong_way_best.pt` | Sequential Traffic CCTV Trajectory Dataset | `vehicle_vector`, `reverse_flow` | Motion displacement tracking against lane direction | CCTV Trajectory Dataset |
| **7** | **CCTV Test Stream** | `datasets/test_video.mp4` | Urban Intersection CCTV Stream | Real-world traffic MP4 (1080p, 30fps) | End-to-end inference testing & automated DB logging | Included in `datasets/` |

---

## 📁 Directory Structure

```
datasets/
├── README.md              # Master Dataset Documentation Hub (Faculty Overview)
├── dataset_sources.json   # Machine-readable dataset specifications & URLs
├── classes.yaml           # YOLOv8 class mapping schema
└── test_video.mp4         # Real-world CCTV input video stream
```

---

## 📐 Annotation & Coordinate System

All dataset bounding box annotations adhere to normalized **YOLO Darknet coordinates**:
$$\text{Bounding Box Format}: \quad \langle \text{class\_id} \rangle \quad \langle x_{\text{center}} \rangle \quad \langle y_{\text{center}} \rangle \quad \langle \text{width} \rangle \quad \langle \text{height} \rangle$$
Where coordinates $x, y, w, h \in [0.0, 1.0]$ are relative to image width and height.

---

## 📥 Dynamic Model Weights Acquisition

Model weights can be dynamically fetched or upgraded directly from official Roboflow dataset repositories using:
```bash
python backend/download_plate_model.py
```
