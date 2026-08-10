# 📊 System & Detection Logs Documentation

This directory contains system execution logs and exported CSV telemetry records for audit, validation, and evaluation purposes.

---

## 📁 Included Log Files

### 1. `sample_violations_log.csv`
Contains 100 sample traffic violation records exported from the system database (`backend/traffic.db`).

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

---

### 2. `sample_anpr_records.csv`
Contains 100 sample license plate recognition logs extracted by the multi-pass OCR engine.

| Field Column | Type | Description |
| :--- | :--- | :--- |
| `id` | Integer | Unique ANPR record identifier |
| `plate_number` | String | Extracted alphanumeric license plate string |
| `ocr_confidence` | Float | EasyOCR character recognition confidence score (0.00 – 1.00) |
| `vehicle_type` | String | Detected vehicle class |
| `camera_id` | String | Camera location tag |
| `timestamp` | String | Detection timestamp |

---

### 3. `system_pipeline.log`
Production runtime trace log detailing:
- FastAPI Uvicorn server startup sequence
- SQLite database telemetry verification
- Sequential YOLOv8 model loading (`yolov8n.pt`, `traffic_light_best.pt`, `lane_best.pt`, `wrong_way_best.pt`, `safety_best.pt`, `license_plate_detector.pt`)
- CLAHE + EasyOCR ANPR engine initialization
- CCTV video processing telemetry & runtime performance metrics
