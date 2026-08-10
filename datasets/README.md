# 📂 Project Datasets Hub

This directory serves as the centralized repository hub for all deep learning training datasets, source references, class mapping schemas, and test media powering the **AI Traffic Violation Detection & ANPR System**.

---

## 📊 Comprehensive Datasets & Training Matrix

The system integrates multi-stage YOLOv8 computer vision models fine-tuned on specialized real-world traffic datasets:

| Pipeline Stage | Model File | Dataset Name & Provider | Annotated Classes | Annotation Format | Train / Val / Test Split | Official Dataset Source |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Vehicle Detector** | `backend/yolov8n.pt` | COCO Traffic & Indian Vehicle Dataset | `car`, `motorcycle`, `bus`, `truck`, `auto`, `suv` | YOLOv8 Bounding Box | 80% / 15% / 5% | [COCO Dataset](https://cocodataset.org/#explore) |
| **2. License Plate ANPR** | `backend/license_plate_detector.pt` | Roboflow License Plate Detection (v6) | `license_plate` | Bounding Box + CLAHE Adaptive OCR | 85% / 10% / 5% | [Roboflow ANPR Dataset](https://universe.roboflow.com/jodaryle-factor-gjkmr/license-plate-object-detection) |
| **3. Helmet & Rider Safety** | `backend/safety_best.pt` | Two-Wheeler Safety & Helmet Dataset | `helmet`, `nhelmet`, `head`, `rider` | YOLOv8 Classification | 80% / 15% / 5% | [Kaggle Helmet Dataset](https://www.kaggle.com/datasets/andrewmvd/helmet-detection) |
| **4. Traffic Signal State** | `backend/traffic_light_best.pt` | Urban Intersection Traffic Signal Dataset | `red`, `yellow`, `green`, `off` | YOLOv8 Bounding Box | 80% / 15% / 5% | [Roboflow Signal Dataset](https://universe.roboflow.com/traffic-signal/traffic-light-detection) |
| **5. Road Lane Boundary** | `backend/lane_best.pt` | TuSimple & Solid Road Markings | `solid_white_line`, `solid_yellow_line`, `dashed_line` | YOLOv8 Segmentation | 80% / 15% / 5% | [TuSimple Dataset](https://github.com/TuSimple/tusimple-benchmark) |
| **6. Sample Test Stream** | `datasets/test_video.mp4` | Urban Intersection CCTV Stream | Real-world traffic MP4 (1080p, 30fps) | Test Input Stream | Inference Benchmark | Included in `datasets/` |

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
