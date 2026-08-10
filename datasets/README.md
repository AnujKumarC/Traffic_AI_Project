# 📂 Centralized Project Datasets Hub

All project datasets, sample annotated images, label files, class mapping configurations, and download source URLs are consolidated in this centralized `datasets/` repository hub.

---

## 📁 Centralized Directory Structure

```
datasets/
├── README.md                          # Master Dataset Documentation (this file)
├── dataset_sources.json               # Machine-readable dataset URLs & metadata
├── classes.yaml                       # YOLOv8 multi-stage class mappings
├── test_video.mp4                     # Sample CCTV traffic input stream (MP4)
├── sample_images/                     # Sample training & testing images (JPG)
│   ├── vehicle_detection_sample_01.jpg # Vehicle tracking sample
│   ├── license_plate_sample_01.jpg     # License plate crop sample
│   ├── helmet_safety_sample_01.jpg     # Rider helmet safety sample
│   ├── traffic_signal_sample_01.jpg    # Traffic light state sample
│   └── lane_boundary_sample_01.jpg     # Road solid lane sample
└── sample_annotations/                # Standard YOLO darknet label files (.txt)
    ├── vehicle_detection_sample_01.txt
    ├── license_plate_sample_01.txt
    ├── helmet_safety_sample_01.txt
    ├── traffic_signal_sample_01.txt
    └── lane_boundary_sample_01.txt
```

---

## 🧠 Datasets & Training Sources Summary

| Pipeline Stage | Model File | Dataset Source | Classes / Output | Download / Source Link |
| :--- | :--- | :--- | :--- | :--- |
| **1. Vehicle Detector** | `backend/yolov8n.pt` | COCO Traffic & Indian Vehicle Dataset | `car`, `motorcycle`, `bus`, `truck`, `auto`, `suv` | [COCO Explore](https://cocodataset.org/#explore) |
| **2. License Plate ANPR** | `backend/license_plate_detector.pt` | Roboflow License Plate v6 | `license_plate` | [Roboflow ANPR Dataset](https://universe.roboflow.com/jodaryle-factor-gjkmr/license-plate-object-detection) |
| **3. Helmet Safety** | `backend/safety_best.pt` | Two-Wheeler Safety & Helmet Dataset | `helmet`, `nhelmet`, `head`, `rider` | [Kaggle Helmet Dataset](https://www.kaggle.com/datasets/andrewmvd/helmet-detection) |
| **4. Traffic Signal** | `backend/traffic_light_best.pt` | Urban Intersection Traffic Signal Dataset | `red`, `yellow`, `green`, `off` | [Roboflow Signal Dataset](https://universe.roboflow.com/traffic-signal/traffic-light-detection) |
| **5. Lane Boundary** | `backend/lane_best.pt` | TuSimple & Solid Road Markings | `solid_white_line`, `solid_yellow_line`, `dashed_line` | [TuSimple Dataset](https://github.com/TuSimple/tusimple-benchmark) |
| **6. Sample Test Video** | `datasets/test_video.mp4` | Urban Intersection CCTV Stream | Real-time CCTV video testing | Included in `datasets/` |

---

## 📐 YOLO Annotation Format

Labels follow standard normalized YOLO Darknet format:
`<class_id> <x_center> <y_center> <width> <height>`

Example from `datasets/sample_annotations/license_plate_sample_01.txt`:
```txt
0 0.500000 0.500000 0.833333 0.666667
```

---

## ⚡ Automatic Download Script

To fetch the latest license plate detection model weights dynamically into `backend/`:
```bash
python backend/download_plate_model.py
```
