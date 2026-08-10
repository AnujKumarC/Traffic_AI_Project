# 📂 Project Datasets & Model Training Documentation

This document provides a comprehensive technical overview of the datasets, annotation schemas, model weights, and sample test media used in the **AI Traffic Violation Detection & ANPR System**.

---

## 🧠 Model Training Datasets Overview

The system utilizes six specialized deep learning models operating sequentially across incoming video frames. Each model was trained/fine-tuned on domain-specific computer vision datasets:

| Pipeline Stage | Model File | Model Architecture | Primary Dataset Source | Annotated Classes | Train / Val / Test Split |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Vehicle Tracking** | `yolov8n.pt` | YOLOv8 Nano | COCO Traffic Subset / Indian Traffic Vehicle Dataset | `car`, `motorcycle`, `bus`, `truck`, `auto`, `suv` | 80% / 15% / 5% |
| **2. License Plate ANPR** | `license_plate_detector.pt` / `best.pt` | YOLOv8 Custom Detector | Roboflow Universe (`license-plate-object-detection` v6) & Indian Plate Dataset | `license_plate` | 85% / 10% / 5% |
| **3. Rider Safety & Helmet** | `safety_best.pt` | YOLOv8 Custom Classifier | Two-Wheeler Safety & Rider Helmet Dataset (Kaggle/Roboflow) | `helmet`, `nhelmet`, `head`, `rider` | 80% / 15% / 5% |
| **4. Traffic Signal Detector** | `traffic_light_best.pt` | YOLOv8 Detector | Urban Intersection Traffic Signal Dataset | `red`, `yellow`, `green`, `off` | 80% / 15% / 5% |
| **5. Lane Boundary Detector** | `lane_best.pt` | YOLOv8 / Segmentation | Road Lane Markings & Solid Line Dataset (TuSimple adaptation) | `solid_white_line`, `solid_yellow_line`, `dashed_line` | 80% / 15% / 5% |
| **6. Wrong-Way Motion** | `wrong_way_best.pt` | YOLOv8 + Vector Tracker | Sequential CCTV Traffic Direction Trajectory Dataset | `vehicle_vector`, `reverse_flow` | 80% / 20% |

---

## 📐 Dataset Bounding Box & Annotation Format

All object detection models utilize standard **YOLO Darknet format**:
- Labels are normalized relative to image dimensions `[0.0, 1.0]`.
- Bounding Box Format: `<class_id> <x_center> <y_center> <width> <height>`

### Example YOLO Annotation (`000412.txt` - License Plate crop):
```txt
0 0.482143 0.631250 0.185714 0.087500
```

---

## 🔬 Multi-Pass ANPR Dataset & Preprocessing

The Automatic Number Plate Recognition (ANPR) stage applies an algorithmic image enhancement pipeline prior to OCR text recognition:

1. **Plate Localization**: YOLOv8 extracts the license plate bounding box region.
2. **CLAHE Enhancement**: Contrast Limited Adaptive Histogram Equalization (`clipLimit=2.0`, `tileGridSize=(8,8)`).
3. **Otsu Binarization**: Adaptive thresholding to isolate dark alphanumeric characters on reflective plate backgrounds.
4. **Regex Validation**: Characters are parsed using Indian License Plate Regex patterns:
   ```regex
   ^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$   (Example: KA01AB4589)
   ```

---

## 🎥 Sample Test Media Included

- **`data/test_video.mp4`**: A sample multi-lane urban traffic video stream (MP4 format, 1080p, 30fps) used for real-time CCTV pipeline testing and automated violation logging.

---

## 📥 Dataset Acquisition & Model Download

- License plate detection model weights can be updated dynamically via Roboflow API using:
  ```bash
  python backend/download_plate_model.py
  ```
