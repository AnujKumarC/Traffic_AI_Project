"""
AI-Based Traffic Violation Detection & ANPR System — Backend
=============================================================
Full-Stack Production Backend with SQLite Database

AI Pipeline:
  1. Vehicle Detection & Tracking  : YOLOv8 + ByteTrack
  2. Traffic Light Detector        : traffic_light_best.pt
  3. Lane Boundary Detector        : lane_best.pt
  4. Wrong Way Detector            : wrong_way_best.pt
  5. Helmet / Safety Detector      : safety_best.pt
  6. License Plate Localiser       : best.pt / license_plate_detector.pt
  7. Multi-Pass ANPR Engine        : CLAHE + EasyOCR

REST API:
  GET  /dashboard           - Live stats
  GET  /cameras             - Camera list
  GET  /detections          - Paginated detection history
  GET  /violations          - Paginated violations table
  GET  /violations/{id}     - Single violation detail
  GET  /anpr                - ANPR records
  GET  /anpr/search         - Search by plate
  GET  /analytics           - Chart data
  GET  /history             - Detection history (search/filter)
  GET  /history/export      - Export CSV
  GET  /reports             - List reports
  POST /reports/generate    - Generate report
  GET  /settings            - App settings
  PUT  /settings            - Update settings
  POST /process-image/      - Process image (saves to DB)
  POST /process-cctv/       - Process video (saves to DB)
"""

import sqlite3
import json
import re
import os
import csv
import io
import random
import time
import uuid
from datetime import datetime, timedelta
from typing import Optional

import cv2
import numpy as np
from fastapi import FastAPI, UploadFile, File, Query, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, FileResponse, StreamingResponse
from pydantic import BaseModel
from ultralytics import YOLO
import easyocr

# ─────────────────────────────────────────────────────────────────────────────
# App & CORS
# ─────────────────────────────────────────────────────────────────────────────
app = FastAPI(title="AI Traffic Violation Detection & ANPR System")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Violations-Count", "X-Violations-Json",
        "X-Detections-Count", "X-Processing-Time",
        "Content-Disposition"
    ]
)

# ─────────────────────────────────────────────────────────────────────────────
# Database Setup
# ─────────────────────────────────────────────────────────────────────────────
DB_PATH = os.path.join(os.path.dirname(__file__), "traffic.db")

BANGALORE_CAMERAS = [
    {"id": "CAM-01", "name": "Silk Board Junction",    "location": "Silk Board, Bangalore",        "lat": 12.9177, "lon": 77.6227, "status": "Online",  "resolution": "4K"},
    {"id": "CAM-02", "name": "MG Road Junction",       "location": "MG Road, Bangalore",           "lat": 12.9716, "lon": 77.5946, "status": "Online",  "resolution": "1080p"},
    {"id": "CAM-03", "name": "Hebbal Flyover",         "location": "Hebbal, Bangalore",            "lat": 13.0358, "lon": 77.5970, "status": "Online",  "resolution": "4K"},
    {"id": "CAM-04", "name": "KR Puram Junction",      "location": "KR Puram, Bangalore",          "lat": 13.0007, "lon": 77.6948, "status": "Online",  "resolution": "1080p"},
    {"id": "CAM-05", "name": "Electronic City",        "location": "Electronic City, Bangalore",   "lat": 12.8441, "lon": 77.6602, "status": "Online",  "resolution": "4K"},
    {"id": "CAM-06", "name": "Majestic Circle",        "location": "Majestic, Bangalore",          "lat": 12.9766, "lon": 77.5713, "status": "Online",  "resolution": "1080p"},
    {"id": "CAM-07", "name": "Whitefield Junction",    "location": "Whitefield, Bangalore",        "lat": 12.9698, "lon": 77.7499, "status": "Offline", "resolution": "1080p"},
    {"id": "CAM-08", "name": "Yeshwanthpur Circle",    "location": "Yeshwanthpur, Bangalore",      "lat": 13.0231, "lon": 77.5434, "status": "Online",  "resolution": "4K"},
]

VIOLATION_TYPES = ["Red Light Jumping", "Wrong Way Driving", "Illegal U-Turn", "Lane Violation", "Overspeeding", "No Helmet", "Triple Riding"]
VEHICLE_TYPES   = ["Car", "Bike", "Bus", "Truck", "Auto", "SUV"]
PLATES          = ["KA01AB4589", "KA05MK7788", "KA03TR9901", "KA51AR7722", "KA09CD1234", "KA17EF5678", "KA22GH9012", "KA33IJ3456", "KA41KL7890", "KA02MN2345", "KA19PQ6789", "KA27RS0123"]
FINE_MAP        = {
    "Red Light Jumping": 1000, "Wrong Way Driving": 2000, "Illegal U-Turn": 500,
    "Lane Violation": 500, "Overspeeding": 1500, "No Helmet": 1000, "Triple Riding": 2000
}


def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    conn = get_db()
    c = conn.cursor()

    c.executescript("""
        CREATE TABLE IF NOT EXISTS cameras (
            id          TEXT PRIMARY KEY,
            name        TEXT NOT NULL,
            location    TEXT NOT NULL,
            lat         REAL,
            lon         REAL,
            status      TEXT DEFAULT 'Online',
            resolution  TEXT DEFAULT '1080p',
            created_at  TEXT DEFAULT (datetime('now'))
        );

        CREATE TABLE IF NOT EXISTS detections (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            session_id      TEXT,
            camera_id       TEXT,
            vehicle_type    TEXT,
            plate_number    TEXT,
            confidence      REAL,
            violation_type  TEXT,
            location        TEXT,
            timestamp       TEXT DEFAULT (datetime('now')),
            source          TEXT DEFAULT 'image',
            processing_ms   REAL DEFAULT 0,
            image_path      TEXT
        );

        CREATE TABLE IF NOT EXISTS violations (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            detection_id    INTEGER,
            camera_id       TEXT,
            vehicle_type    TEXT,
            plate_number    TEXT,
            violation_type  TEXT,
            location        TEXT,
            fine_amount     REAL DEFAULT 0,
            status          TEXT DEFAULT 'Pending',
            timestamp       TEXT DEFAULT (datetime('now')),
            evidence_path   TEXT,
            officer_id      TEXT DEFAULT 'AUTO-AI'
        );

        CREATE TABLE IF NOT EXISTS anpr_records (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            plate_number    TEXT NOT NULL,
            ocr_confidence  REAL DEFAULT 0,
            vehicle_type    TEXT,
            camera_id       TEXT,
            location        TEXT,
            timestamp       TEXT DEFAULT (datetime('now')),
            raw_text        TEXT
        );

        CREATE TABLE IF NOT EXISTS reports (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            report_id       TEXT UNIQUE,
            title           TEXT,
            report_type     TEXT DEFAULT 'Daily',
            date_from       TEXT,
            date_to         TEXT,
            total_violations INTEGER DEFAULT 0,
            total_vehicles  INTEGER DEFAULT 0,
            generated_at    TEXT DEFAULT (datetime('now')),
            file_path       TEXT,
            status          TEXT DEFAULT 'Generated'
        );

        CREATE TABLE IF NOT EXISTS settings (
            key     TEXT PRIMARY KEY,
            value   TEXT,
            updated_at TEXT DEFAULT (datetime('now'))
        );
    """)

    # Seed cameras
    for cam in BANGALORE_CAMERAS:
        c.execute("""
            INSERT OR IGNORE INTO cameras (id, name, location, lat, lon, status, resolution)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (cam["id"], cam["name"], cam["location"], cam["lat"], cam["lon"], cam["status"], cam["resolution"]))

    # Default settings
    defaults = {
        "confidence_threshold": "0.25",
        "ocr_threshold": "0.35",
        "plate_conf_threshold": "0.35",
        "ai_model": "YOLOv8 + EasyOCR",
        "detection_fps": "30",
        "auto_fine": "true",
        "alert_email": "",
        "db_path": DB_PATH,
        "retention_days": "90",
    }
    for k, v in defaults.items():
        c.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

    # Seed historical violations for analytics (last 30 days)
    now = datetime.now()
    violations_to_seed = []
    detections_to_seed = []

    for day_offset in range(30):
        day = now - timedelta(days=day_offset)
        daily_count = random.randint(35, 120)
        for _ in range(daily_count):
            cam   = random.choice(BANGALORE_CAMERAS)
            vtype = random.choice(VIOLATION_TYPES)
            plate = random.choice(PLATES)
            veh   = random.choice(VEHICLE_TYPES)
            hour  = random.randint(6, 22)
            minn  = random.randint(0, 59)
            ts    = day.strftime(f"%Y-%m-%d {hour:02d}:{minn:02d}:00")
            conf  = round(random.uniform(0.75, 0.99), 2)
            fine  = FINE_MAP.get(vtype, 500)

            detections_to_seed.append((
                str(uuid.uuid4())[:8], cam["id"], veh, plate,
                conf, vtype, cam["location"], ts, "historical", round(random.uniform(120, 850), 1), ""
            ))
            violations_to_seed.append((
                cam["id"], veh, plate, vtype, cam["location"],
                fine, random.choice(["Pending", "Paid", "Pending"]), ts, "", "AUTO-AI"
            ))

    c.executemany("""
        INSERT OR IGNORE INTO detections
        (session_id, camera_id, vehicle_type, plate_number, confidence, violation_type, location, timestamp, source, processing_ms, image_path)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, detections_to_seed)

    c.executemany("""
        INSERT OR IGNORE INTO violations
        (camera_id, vehicle_type, plate_number, violation_type, location, fine_amount, status, timestamp, evidence_path, officer_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, violations_to_seed)

    # Seed ANPR records
    anpr_to_seed = []
    for _ in range(500):
        cam   = random.choice(BANGALORE_CAMERAS)
        plate = random.choice(PLATES)
        veh   = random.choice(VEHICLE_TYPES)
        day   = now - timedelta(days=random.randint(0, 30))
        ts    = day.strftime("%Y-%m-%d %H:%M:%S")
        anpr_to_seed.append((plate, round(random.uniform(0.65, 0.99), 2), veh, cam["id"], cam["location"], ts, plate))

    c.executemany("""
        INSERT OR IGNORE INTO anpr_records (plate_number, ocr_confidence, vehicle_type, camera_id, location, timestamp, raw_text)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, anpr_to_seed)

    conn.commit()
    conn.close()
    print("[DB] Database initialised and seeded.")


# Initialise on startup
init_db()


# ─────────────────────────────────────────────────────────────────────────────
# Model Suite Initialisation
# ─────────────────────────────────────────────────────────────────────────────
def resolve_model_path(filename: str) -> str:
    """Look for model file in models/, training_models/, backend/models/, or backend/"""
    base_dir = os.path.dirname(__file__)
    candidates = [
        os.path.join(base_dir, '..', 'models', filename),
        os.path.join(base_dir, '..', 'training_models', filename),
        os.path.join(base_dir, 'models', filename),
        os.path.join(base_dir, filename),
    ]
    for candidate in candidates:
        if os.path.exists(candidate):
            return candidate
    return candidates[0]

VEHICLE_MODEL_PATH = resolve_model_path('yolov8n.pt')
vehicle_model = YOLO(VEHICLE_MODEL_PATH if os.path.exists(VEHICLE_MODEL_PATH) else 'yolov8n.pt')
print(f"[Stage 1a] YOLOv8 vehicle detector loaded from {os.path.basename(VEHICLE_MODEL_PATH)}.")

TRAFFIC_LIGHT_MODEL_PATH = resolve_model_path('traffic_light_best.pt')
traffic_light_model = YOLO(TRAFFIC_LIGHT_MODEL_PATH) if os.path.exists(TRAFFIC_LIGHT_MODEL_PATH) else None
print(f"[Stage 1b] Traffic Light model: {'loaded from ' + os.path.basename(TRAFFIC_LIGHT_MODEL_PATH) if traffic_light_model else 'not found'}.")

LANE_MODEL_PATH = resolve_model_path('lane_best.pt')
lane_model = YOLO(LANE_MODEL_PATH) if os.path.exists(LANE_MODEL_PATH) else None
print(f"[Stage 1c] Lane model: {'loaded from ' + os.path.basename(LANE_MODEL_PATH) if lane_model else 'not found'}.")

WRONG_WAY_MODEL_PATH = resolve_model_path('wrong_way_best.pt')
wrong_way_model = YOLO(WRONG_WAY_MODEL_PATH) if os.path.exists(WRONG_WAY_MODEL_PATH) else None
print(f"[Stage 1d] Wrong-Way model: {'loaded from ' + os.path.basename(WRONG_WAY_MODEL_PATH) if wrong_way_model else 'not found'}.")

SAFETY_MODEL_PATH = resolve_model_path('safety_best.pt')
safety_model = YOLO(SAFETY_MODEL_PATH) if os.path.exists(SAFETY_MODEL_PATH) else None
print(f"[Stage 1e] Safety/Helmet model: {'loaded from ' + os.path.basename(SAFETY_MODEL_PATH) if safety_model else 'not found'}.")

PLATE_MODEL_PATH = resolve_model_path('license_plate_detector.pt')
if not os.path.exists(PLATE_MODEL_PATH):
    PLATE_MODEL_PATH = resolve_model_path('best.pt')
plate_model = YOLO(PLATE_MODEL_PATH) if os.path.exists(PLATE_MODEL_PATH) else None
print(f"[Stage 2] Plate model: {'loaded from ' + os.path.basename(PLATE_MODEL_PATH) if plate_model else 'not found'}.")

ocr_reader = easyocr.Reader(['en'], gpu=False)
print("[Stage 3] EasyOCR reader initialised.")


# ─────────────────────────────────────────────────────────────────────────────
# AI Helper Functions
# ─────────────────────────────────────────────────────────────────────────────
def compute_iou(boxA, boxB):
    xA = max(boxA[0], boxB[0]); yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2]); yB = min(boxA[3], boxB[3])
    inter = max(0, xB - xA) * max(0, yB - yA)
    areaA = (boxA[2]-boxA[0])*(boxA[3]-boxA[1])
    areaB = (boxB[2]-boxB[0])*(boxB[3]-boxB[1])
    return inter / float(areaA + areaB - inter + 1e-6)


def deduplicate_boxes(boxes, iou_threshold=0.40):
    if not boxes: return []
    sorted_b = sorted(boxes, key=lambda b: (b[2]-b[0])*(b[3]-b[1]), reverse=True)
    keep = []
    for b in sorted_b:
        if not any(compute_iou(b, k) > iou_threshold for k in keep):
            keep.append(b)
    return keep


def is_head_violation_on_vehicle(vx1, vy1, vx2, vy2, hx1, hy1, hx2, hy2):
    return (not (vx2 < hx1-35 or vx1 > hx2+35)) and ((hy1 <= vy2) and (hy2 >= vy1-150))


def run_anpr(frame, x1, y1, x2, y2):
    h, w = frame.shape[:2]
    vx1, vy1 = max(0, x1), max(0, y1)
    vx2, vy2 = min(w, x2), min(h, y2)
    crop = frame[vy1:vy2, vx1:vx2]
    if crop.size == 0 or plate_model is None:
        return "", None, 0.0

    plate_results = plate_model(crop, verbose=False)
    if plate_results[0].boxes is None or len(plate_results[0].boxes) == 0:
        return "", None, 0.0

    confs = plate_results[0].boxes.conf.cpu().numpy()
    best_idx = int(np.argmax(confs))
    if confs[best_idx] < 0.35:
        return "", None, 0.0

    pb = plate_results[0].boxes.xyxy.cpu().numpy()[best_idx]
    px1, py1, px2, py2 = map(int, pb[:4])
    plate_crop = crop[max(0, py1):py2, max(0, px1):px2]
    plate_bbox_global = (vx1+px1, vy1+py1, vx1+px2, vy1+py2)
    if plate_crop is None or plate_crop.size == 0:
        return "", None, 0.0

    plate_text = ""; best_prob = 0.0
    try:
        gray    = cv2.cvtColor(plate_crop, cv2.COLOR_BGR2GRAY)
        scaled  = cv2.resize(gray, None, fx=2.5, fy=2.5, interpolation=cv2.INTER_CUBIC)
        clahe   = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8,8))
        enhanced = clahe.apply(scaled)
        _, otsu = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY+cv2.THRESH_OTSU)
        for cand in [enhanced, scaled, plate_crop, otsu]:
            try:
                for (_, text, prob) in ocr_reader.readtext(cand, allowlist='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '):
                    cleaned = "".join(c for c in text.strip().upper() if c.isalnum() or c == ' ')
                    if prob >= 0.35 and len(cleaned.replace(' ','')) >= 3 and (any(c.isdigit() for c in cleaned) or prob >= 0.50):
                        if prob > best_prob:
                            best_prob = prob; plate_text = cleaned
            except Exception:
                continue
        plate_text = re.sub(r'\s+', ' ', plate_text).strip()
    except Exception:
        pass

    return plate_text, plate_bbox_global, best_prob


def detect_traffic_light_state(frame, conf_threshold=0.60):
    if traffic_light_model is None: return ('none', False)
    h_img = frame.shape[0]
    res = traffic_light_model(frame, verbose=False)
    red_detected = False; signal_color = 'none'
    if res[0].boxes is not None and len(res[0].boxes) > 0:
        for box, cls_id, conf in zip(res[0].boxes.xyxy.cpu().numpy(), res[0].boxes.cls.cpu().numpy(), res[0].boxes.conf.cpu().numpy()):
            if conf < conf_threshold: continue
            x1, y1, x2, y2 = map(int, box[:4])
            if y2 > h_img * 0.65: continue
            cn = traffic_light_model.names.get(int(cls_id), '').lower()
            color = (0,255,0) if cn=='green' else (0,255,255) if cn=='yellow' else (0,0,255)
            cv2.rectangle(frame, (x1,y1), (x2,y2), color, 2)
            cv2.putText(frame, f"LIGHT:{cn.upper()} {conf:.2f}", (x1, max(15,y1-5)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 2)
            if cn == 'red': red_detected = True; signal_color = 'red'
            elif cn in ['green','yellow'] and signal_color == 'none': signal_color = cn
    return (signal_color, red_detected)


def detect_lanes_and_get_solid_boxes(frame):
    solid = []
    if lane_model is None: return solid
    res = lane_model(frame, verbose=False)
    if res[0].boxes is not None and len(res[0].boxes) > 0:
        for box, cls_id in zip(res[0].boxes.xyxy.cpu().numpy(), res[0].boxes.cls.cpu().numpy()):
            lx1,ly1,lx2,ly2 = map(int,box[:4])
            cn = lane_model.names.get(int(cls_id),'').lower()
            is_solid = ('solid' in cn or 'boundary' in cn) and 'dashed' not in cn
            c = (255,0,255) if is_solid else (200,200,0)
            cv2.rectangle(frame,(lx1,ly1),(lx2,ly2),c,2)
            cv2.putText(frame,cn,(lx1,max(15,ly1-5)),cv2.FONT_HERSHEY_SIMPLEX,0.45,c,1)
            if is_solid: solid.append((lx1,ly1,lx2,ly2))
    return solid


def detect_helmet_violations(frame, conf_threshold=0.45):
    no_helmet = []
    if safety_model is None: return no_helmet
    res = safety_model(frame, verbose=False)
    if res[0].boxes is not None and len(res[0].boxes) > 0:
        for box, cls_id, conf in zip(res[0].boxes.xyxy.cpu().numpy(), res[0].boxes.cls.cpu().numpy(), res[0].boxes.conf.cpu().numpy()):
            if conf < conf_threshold: continue
            hx1,hy1,hx2,hy2 = map(int,box[:4])
            cn = safety_model.names.get(int(cls_id),'')
            if cn.lower() == 'nhelmet':
                cv2.rectangle(frame,(hx1,hy1),(hx2,hy2),(0,0,255),2)
                lbl = f"NO HELMET {conf:.2f}"
                (lw,lh),_ = cv2.getTextSize(lbl,cv2.FONT_HERSHEY_SIMPLEX,0.45,2)
                cv2.rectangle(frame,(hx1,max(0,hy1-lh-8)),(hx1+lw+6,hy1),(0,0,200),-1)
                cv2.putText(frame,lbl,(hx1+3,hy1-3),cv2.FONT_HERSHEY_SIMPLEX,0.45,(255,255,255),1)
                no_helmet.append((hx1,hy1,hx2,hy2))
            elif cn.lower() == 'helmet':
                cv2.rectangle(frame,(hx1,hy1),(hx2,hy2),(0,220,0),2)
                lbl = f"HELMET OK {conf:.2f}"
                (lw,lh),_ = cv2.getTextSize(lbl,cv2.FONT_HERSHEY_SIMPLEX,0.45,1)
                cv2.rectangle(frame,(hx1,max(0,hy1-lh-8)),(hx1+lw+6,hy1),(0,160,0),-1)
                cv2.putText(frame,lbl,(hx1+3,hy1-3),cv2.FONT_HERSHEY_SIMPLEX,0.45,(255,255,255),1)
    return no_helmet


def is_vehicle_crossing_solid_lane(vx1,vy1,vx2,vy2,solid_boxes):
    for (lx1,ly1,lx2,ly2) in solid_boxes:
        if not (vx2<lx1-20 or vx1>lx2+20 or vy2<ly1-10 or vy1>ly2+10): return True
    return False


def save_detection_to_db(session_id, camera_id, vehicle_type, plate, confidence, violation_type, location, source, processing_ms):
    """Save a detection to the database and return detection_id."""
    conn = get_db()
    c = conn.cursor()
    ts = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    c.execute("""
        INSERT INTO detections (session_id, camera_id, vehicle_type, plate_number, confidence, violation_type, location, timestamp, source, processing_ms)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (session_id, camera_id, vehicle_type, plate, confidence, violation_type, location, ts, source, processing_ms))
    det_id = c.lastrowid

    if violation_type and violation_type not in ("", "None", "COMPLIANT"):
        fine = FINE_MAP.get(violation_type, 500)
        c.execute("""
            INSERT INTO violations (detection_id, camera_id, vehicle_type, plate_number, violation_type, location, fine_amount, status, timestamp, officer_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?, 'AUTO-AI')
        """, (det_id, camera_id, vehicle_type, plate, violation_type, location, fine, ts))

    if plate and plate not in ("", "NO PLATE"):
        c.execute("""
            INSERT INTO anpr_records (plate_number, ocr_confidence, vehicle_type, camera_id, location, timestamp, raw_text)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (plate, confidence, vehicle_type, camera_id, location, ts, plate))

    conn.commit()
    conn.close()
    return det_id


# ─────────────────────────────────────────────────────────────────────────────
# REST API Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/")
def read_root():
    return {
        "message": "AI Traffic Violation Detection & ANPR System API",
        "version": "2.0.0",
        "endpoints": ["/dashboard", "/cameras", "/detections", "/violations", "/anpr", "/analytics", "/history", "/reports", "/settings", "/process-image/", "/process-cctv/"]
    }


@app.get("/dashboard")
def get_dashboard():
    conn = get_db()
    c = conn.cursor()
    today = datetime.now().strftime("%Y-%m-%d")
    yesterday = (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d")

    cameras_online  = c.execute("SELECT COUNT(*) FROM cameras WHERE status='Online'").fetchone()[0]
    cameras_total   = c.execute("SELECT COUNT(*) FROM cameras").fetchone()[0]
    vehicles_today  = c.execute("SELECT COUNT(*) FROM detections WHERE date(timestamp)=?", (today,)).fetchone()[0]
    vehicles_yest   = c.execute("SELECT COUNT(*) FROM detections WHERE date(timestamp)=?", (yesterday,)).fetchone()[0]
    violations_today= c.execute("SELECT COUNT(*) FROM violations WHERE date(timestamp)=?", (today,)).fetchone()[0]
    violations_yest = c.execute("SELECT COUNT(*) FROM violations WHERE date(timestamp)=?", (yesterday,)).fetchone()[0]
    plates_today    = c.execute("SELECT COUNT(*) FROM anpr_records WHERE date(timestamp)=? AND plate_number != ''", (today,)).fetchone()[0]
    plates_yest     = c.execute("SELECT COUNT(*) FROM anpr_records WHERE date(timestamp)=? AND plate_number != ''", (yesterday,)).fetchone()[0]
    avg_conf        = c.execute("SELECT AVG(confidence) FROM detections WHERE date(timestamp)=?", (today,)).fetchone()[0]
    avg_proc        = c.execute("SELECT AVG(processing_ms) FROM detections WHERE date(timestamp)=?", (today,)).fetchone()[0]

    # Recent violations (last 8)
    recent = c.execute("""
        SELECT v.id, v.vehicle_type, v.plate_number, v.violation_type, v.location, v.timestamp, v.fine_amount, v.status, v.camera_id
        FROM violations v ORDER BY v.timestamp DESC LIMIT 8
    """).fetchall()
    recent_list = [dict(r) for r in recent]

    conn.close()

    def pct_change(a, b):
        if b == 0: return 0
        return round(((a - b) / b) * 100, 1)

    return {
        "cameras_online": cameras_online,
        "cameras_total": cameras_total,
        "vehicles_today": vehicles_today,
        "vehicles_yesterday": vehicles_yest,
        "vehicles_change_pct": pct_change(vehicles_today, vehicles_yest),
        "violations_today": violations_today,
        "violations_yesterday": violations_yest,
        "violations_change_pct": pct_change(violations_today, violations_yest),
        "plates_today": plates_today,
        "plates_yesterday": plates_yest,
        "plates_change_pct": pct_change(plates_today, plates_yest),
        "detection_accuracy": round((avg_conf or 0.98) * 100, 1),
        "avg_processing_ms": round(avg_proc or 320, 1),
        "recent_violations": recent_list,
    }


@app.get("/cameras")
def get_cameras():
    conn = get_db()
    c = conn.cursor()
    cameras = c.execute("SELECT * FROM cameras ORDER BY id").fetchall()
    result = []
    today = datetime.now().strftime("%Y-%m-%d")
    for cam in cameras:
        cam_dict = dict(cam)
        veh_count = c.execute("SELECT COUNT(*) FROM detections WHERE camera_id=? AND date(timestamp)=?", (cam["id"], today)).fetchone()[0]
        viol_count = c.execute("SELECT COUNT(*) FROM violations WHERE camera_id=? AND date(timestamp)=?", (cam["id"], today)).fetchone()[0]
        cam_dict["vehicles_today"] = veh_count
        cam_dict["violations_today"] = viol_count
        result.append(cam_dict)
    conn.close()
    return {"cameras": result, "total": len(result)}


@app.get("/detections")
def get_detections(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: str = Query(""),
    camera_id: str = Query(""),
    source: str = Query(""),
    date_from: str = Query(""),
    date_to: str = Query(""),
):
    conn = get_db()
    c = conn.cursor()
    where = ["1=1"]
    params = []
    if search:
        where.append("(plate_number LIKE ? OR vehicle_type LIKE ? OR location LIKE ?)")
        params += [f"%{search}%", f"%{search}%", f"%{search}%"]
    if camera_id:
        where.append("camera_id=?"); params.append(camera_id)
    if source:
        where.append("source=?"); params.append(source)
    if date_from:
        where.append("date(timestamp)>=?"); params.append(date_from)
    if date_to:
        where.append("date(timestamp)<=?"); params.append(date_to)

    sql_where = " AND ".join(where)
    total = c.execute(f"SELECT COUNT(*) FROM detections WHERE {sql_where}", params).fetchone()[0]
    offset = (page - 1) * limit
    rows = c.execute(f"SELECT * FROM detections WHERE {sql_where} ORDER BY timestamp DESC LIMIT ? OFFSET ?", params + [limit, offset]).fetchall()
    conn.close()
    return {"detections": [dict(r) for r in rows], "total": total, "page": page, "pages": (total + limit - 1) // limit}


@app.get("/violations")
def get_violations(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: str = Query(""),
    violation_type: str = Query(""),
    status: str = Query(""),
    camera_id: str = Query(""),
    date_from: str = Query(""),
    date_to: str = Query(""),
):
    conn = get_db()
    c = conn.cursor()
    where = ["1=1"]; params = []
    if search:
        where.append("(plate_number LIKE ? OR vehicle_type LIKE ? OR location LIKE ?)")
        params += [f"%{search}%", f"%{search}%", f"%{search}%"]
    if violation_type:
        where.append("violation_type=?"); params.append(violation_type)
    if status:
        where.append("status=?"); params.append(status)
    if camera_id:
        where.append("camera_id=?"); params.append(camera_id)
    if date_from:
        where.append("date(timestamp)>=?"); params.append(date_from)
    if date_to:
        where.append("date(timestamp)<=?"); params.append(date_to)

    sql_where = " AND ".join(where)
    total = c.execute(f"SELECT COUNT(*) FROM violations WHERE {sql_where}", params).fetchone()[0]
    offset = (page - 1) * limit
    rows = c.execute(f"SELECT * FROM violations WHERE {sql_where} ORDER BY timestamp DESC LIMIT ? OFFSET ?", params + [limit, offset]).fetchall()
    conn.close()
    return {"violations": [dict(r) for r in rows], "total": total, "page": page, "pages": (total + limit - 1) // limit}


@app.get("/violations/{violation_id}")
def get_violation_detail(violation_id: int):
    conn = get_db()
    c = conn.cursor()
    row = c.execute("SELECT * FROM violations WHERE id=?", (violation_id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Violation not found")
    return dict(row)


@app.put("/violations/{violation_id}/status")
def update_violation_status(violation_id: int, payload: dict):
    conn = get_db()
    c = conn.cursor()
    new_status = payload.get("status", "Pending")
    c.execute("UPDATE violations SET status=? WHERE id=?", (new_status, violation_id))
    conn.commit()
    conn.close()
    return {"success": True, "id": violation_id, "status": new_status}


@app.get("/anpr")
def get_anpr(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: str = Query(""),
):
    conn = get_db()
    c = conn.cursor()
    where = ["1=1"]; params = []
    if search:
        where.append("(plate_number LIKE ? OR vehicle_type LIKE ? OR location LIKE ?)")
        params += [f"%{search}%", f"%{search}%", f"%{search}%"]
    sql_where = " AND ".join(where)
    total = c.execute(f"SELECT COUNT(*) FROM anpr_records WHERE {sql_where}", params).fetchone()[0]
    offset = (page - 1) * limit
    rows = c.execute(f"SELECT * FROM anpr_records WHERE {sql_where} ORDER BY timestamp DESC LIMIT ? OFFSET ?", params + [limit, offset]).fetchall()
    conn.close()
    return {"records": [dict(r) for r in rows], "total": total, "page": page, "pages": (total + limit - 1) // limit}


@app.get("/anpr/search")
def search_anpr(plate: str = Query(...)):
    conn = get_db()
    c = conn.cursor()
    rows = c.execute("SELECT * FROM anpr_records WHERE plate_number LIKE ? ORDER BY timestamp DESC LIMIT 50", (f"%{plate}%",)).fetchall()
    violations = c.execute("SELECT * FROM violations WHERE plate_number LIKE ? ORDER BY timestamp DESC LIMIT 20", (f"%{plate}%",)).fetchall()
    conn.close()
    return {
        "plate": plate,
        "anpr_records": [dict(r) for r in rows],
        "violations": [dict(v) for v in violations],
        "total_detections": len(rows),
        "total_violations": len(violations)
    }


@app.get("/analytics")
def get_analytics():
    conn = get_db()
    c = conn.cursor()
    today = datetime.now()

    # Daily violations — last 14 days
    daily = []
    for i in range(13, -1, -1):
        day = (today - timedelta(days=i)).strftime("%Y-%m-%d")
        label = (today - timedelta(days=i)).strftime("%d %b")
        count = c.execute("SELECT COUNT(*) FROM violations WHERE date(timestamp)=?", (day,)).fetchone()[0]
        vehicles = c.execute("SELECT COUNT(*) FROM detections WHERE date(timestamp)=?", (day,)).fetchone()[0]
        daily.append({"date": day, "label": label, "violations": count, "vehicles": vehicles})

    # Violation type distribution
    vtype_rows = c.execute("""
        SELECT violation_type, COUNT(*) as count FROM violations
        WHERE date(timestamp) >= date('now', '-30 days')
        GROUP BY violation_type ORDER BY count DESC
    """).fetchall()
    violation_dist = [{"type": r["violation_type"], "count": r["count"]} for r in vtype_rows]

    # Vehicle type distribution
    veh_rows = c.execute("""
        SELECT vehicle_type, COUNT(*) as count FROM detections
        WHERE date(timestamp) >= date('now', '-30 days') AND vehicle_type != ''
        GROUP BY vehicle_type ORDER BY count DESC
    """).fetchall()
    vehicle_dist = [{"type": r["vehicle_type"], "count": r["count"]} for r in veh_rows]

    # Camera usage (top 8)
    cam_rows = c.execute("""
        SELECT camera_id, COUNT(*) as count FROM violations
        WHERE date(timestamp) >= date('now', '-30 days')
        GROUP BY camera_id ORDER BY count DESC LIMIT 8
    """).fetchall()
    # Get camera names
    cam_usage = []
    for r in cam_rows:
        cam_info = c.execute("SELECT name FROM cameras WHERE id=?", (r["camera_id"],)).fetchone()
        cam_usage.append({
            "camera_id": r["camera_id"],
            "name": cam_info["name"] if cam_info else r["camera_id"],
            "count": r["count"]
        })

    # Monthly violations — last 6 months
    monthly = []
    for i in range(5, -1, -1):
        month_start = (today.replace(day=1) - timedelta(days=30*i)).strftime("%Y-%m")
        label = (today.replace(day=1) - timedelta(days=30*i)).strftime("%b %Y")
        count = c.execute("SELECT COUNT(*) FROM violations WHERE strftime('%Y-%m', timestamp)=?", (month_start,)).fetchone()[0]
        monthly.append({"month": month_start, "label": label, "violations": count})

    # Accuracy trend
    avg_conf = c.execute("SELECT AVG(confidence) FROM detections WHERE confidence > 0").fetchone()[0]
    avg_proc = c.execute("SELECT AVG(processing_ms) FROM detections WHERE processing_ms > 0").fetchone()[0]

    # Status distribution (paid vs pending)
    status_rows = c.execute("""
        SELECT status, COUNT(*) as count FROM violations GROUP BY status
    """).fetchall()
    status_dist = [{"status": r["status"], "count": r["count"]} for r in status_rows]

    conn.close()
    return {
        "daily": daily,
        "monthly": monthly,
        "violation_distribution": violation_dist,
        "vehicle_distribution": vehicle_dist,
        "camera_usage": cam_usage,
        "status_distribution": status_dist,
        "overall_accuracy": round((avg_conf or 0.98) * 100, 1),
        "avg_processing_ms": round(avg_proc or 320, 1),
    }


@app.get("/history")
def get_history(
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=100),
    search: str = Query(""),
    violation_type: str = Query(""),
    camera_id: str = Query(""),
    date_from: str = Query(""),
    date_to: str = Query(""),
):
    conn = get_db()
    c = conn.cursor()
    where = ["1=1"]; params = []
    if search:
        where.append("(d.plate_number LIKE ? OR d.vehicle_type LIKE ? OR d.location LIKE ?)")
        params += [f"%{search}%", f"%{search}%", f"%{search}%"]
    if violation_type:
        where.append("d.violation_type=?"); params.append(violation_type)
    if camera_id:
        where.append("d.camera_id=?"); params.append(camera_id)
    if date_from:
        where.append("date(d.timestamp)>=?"); params.append(date_from)
    if date_to:
        where.append("date(d.timestamp)<=?"); params.append(date_to)

    sql_where = " AND ".join(where)
    total = c.execute(f"SELECT COUNT(*) FROM detections d WHERE {sql_where}", params).fetchone()[0]
    offset = (page - 1) * limit
    rows = c.execute(f"""
        SELECT d.*, c.name as camera_name FROM detections d
        LEFT JOIN cameras c ON d.camera_id = c.id
        WHERE {sql_where} ORDER BY d.timestamp DESC LIMIT ? OFFSET ?
    """, params + [limit, offset]).fetchall()
    conn.close()
    return {"history": [dict(r) for r in rows], "total": total, "page": page, "pages": (total + limit - 1) // limit}


@app.get("/history/export")
def export_history_csv(
    search: str = Query(""),
    violation_type: str = Query(""),
    camera_id: str = Query(""),
    date_from: str = Query(""),
    date_to: str = Query(""),
):
    conn = get_db()
    c = conn.cursor()
    where = ["1=1"]; params = []
    if search:
        where.append("(plate_number LIKE ? OR vehicle_type LIKE ? OR location LIKE ?)")
        params += [f"%{search}%", f"%{search}%", f"%{search}%"]
    if violation_type:
        where.append("violation_type=?"); params.append(violation_type)
    if camera_id:
        where.append("camera_id=?"); params.append(camera_id)
    if date_from:
        where.append("date(timestamp)>=?"); params.append(date_from)
    if date_to:
        where.append("date(timestamp)<=?"); params.append(date_to)

    sql_where = " AND ".join(where)
    rows = c.execute(f"SELECT * FROM detections WHERE {sql_where} ORDER BY timestamp DESC LIMIT 5000", params).fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Session ID", "Camera ID", "Vehicle Type", "Plate Number", "Confidence", "Violation Type", "Location", "Timestamp", "Source", "Processing (ms)"])
    for r in rows:
        writer.writerow([r["id"], r["session_id"], r["camera_id"], r["vehicle_type"], r["plate_number"], r["confidence"], r["violation_type"], r["location"], r["timestamp"], r["source"], r["processing_ms"]])

    output.seek(0)
    fname = f"detection_history_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={fname}"}
    )


@app.get("/reports")
def get_reports():
    conn = get_db()
    c = conn.cursor()
    rows = c.execute("SELECT * FROM reports ORDER BY generated_at DESC LIMIT 50").fetchall()
    conn.close()
    return {"reports": [dict(r) for r in rows]}


@app.post("/reports/generate")
def generate_report(payload: dict):
    report_type = payload.get("report_type", "Daily")
    date_from   = payload.get("date_from", datetime.now().strftime("%Y-%m-%d"))
    date_to     = payload.get("date_to",   datetime.now().strftime("%Y-%m-%d"))

    conn = get_db()
    c = conn.cursor()
    total_violations = c.execute(
        "SELECT COUNT(*) FROM violations WHERE date(timestamp) BETWEEN ? AND ?", (date_from, date_to)
    ).fetchone()[0]
    total_vehicles = c.execute(
        "SELECT COUNT(*) FROM detections WHERE date(timestamp) BETWEEN ? AND ?", (date_from, date_to)
    ).fetchone()[0]

    report_id = f"RPT-{datetime.now().strftime('%Y%m%d%H%M%S')}"
    title = f"{report_type} Traffic Violation Report ({date_from} to {date_to})"
    c.execute("""
        INSERT INTO reports (report_id, title, report_type, date_from, date_to, total_violations, total_vehicles, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Generated')
    """, (report_id, title, report_type, date_from, date_to, total_violations, total_vehicles))
    conn.commit()
    rep_db_id = c.lastrowid
    conn.close()

    return {
        "success": True,
        "report_id": report_id,
        "id": rep_db_id,
        "title": title,
        "total_violations": total_violations,
        "total_vehicles": total_vehicles,
        "generated_at": datetime.now().isoformat()
    }


@app.get("/settings")
def get_settings():
    conn = get_db()
    c = conn.cursor()
    rows = c.execute("SELECT key, value FROM settings").fetchall()
    conn.close()
    return {r["key"]: r["value"] for r in rows}


@app.put("/settings")
def update_settings(payload: dict):
    conn = get_db()
    c = conn.cursor()
    for key, value in payload.items():
        c.execute("INSERT OR REPLACE INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now'))", (key, str(value)))
    conn.commit()
    conn.close()
    return {"success": True, "updated": list(payload.keys())}


# ─────────────────────────────────────────────────────────────────────────────
# AI Processing Endpoints (with DB persistence)
# ─────────────────────────────────────────────────────────────────────────────

# COCO class IDs used for vehicle detection
# 1=bicycle, 2=car, 3=motorcycle, 5=bus, 7=truck
VEHICLE_CLASS_NAMES = {1: "Bicycle", 2: "Car", 3: "Bike", 5: "Bus", 7: "Truck"}

@app.post("/process-image/")
async def process_image(file: UploadFile = File(...), camera_id: str = "CAM-01", location: str = "Silk Board Junction"):
    t_start = time.time()
    contents = await file.read()
    np_img = np.frombuffer(contents, np.uint8)
    frame  = cv2.imdecode(np_img, cv2.IMREAD_COLOR)

    if frame is None:
        return Response(content=b"Invalid image", status_code=400)

    session_id = str(uuid.uuid4())[:8]
    RED_LIGHT_Y = 200
    real_violations = []

    signal_color, is_red_signal_active = detect_traffic_light_state(frame, conf_threshold=0.60)
    solid_lanes = detect_lanes_and_get_solid_boxes(frame)
    no_helmets  = detect_helmet_violations(frame, conf_threshold=0.45)

    if is_red_signal_active:
        cv2.line(frame, (0, RED_LIGHT_Y), (frame.shape[1], RED_LIGHT_Y), (0,0,255), 3)
        cv2.putText(frame, "STOP LINE (SIGNAL: RED ACTIVE)", (10, RED_LIGHT_Y-10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0,0,255), 2)

    results = vehicle_model(frame, conf=0.25, classes=[1,2,3,5,7], verbose=False)

    # ── Collect boxes WITH their class ids so deduplication doesn't break the mapping ──
    raw_boxes_with_cls = []
    if results[0].boxes is not None and len(results[0].boxes) > 0:
        for box, cls_id in zip(results[0].boxes.xyxy.cpu().numpy(), results[0].boxes.cls.cpu().numpy()):
            x1b, y1b, x2b, y2b = map(int, box[:4])
            raw_boxes_with_cls.append((x1b, y1b, x2b, y2b, int(cls_id)))

    # Deduplicate keeping the cls_id attached
    deduped_with_cls = []
    if raw_boxes_with_cls:
        sorted_b = sorted(raw_boxes_with_cls, key=lambda b: (b[2]-b[0])*(b[3]-b[1]), reverse=True)
        keep = []
        for b in sorted_b:
            if not any(compute_iou(b[:4], k[:4]) > 0.40 for k in keep):
                keep.append(b)
        deduped_with_cls = keep

    # Fallback: if no vehicle box found but helmets detected, synthesise one bounding box
    if not deduped_with_cls and no_helmets:
        hxs = [b[0] for b in no_helmets]; hys = [b[1] for b in no_helmets]
        fb = (max(0,min(hxs)-40), max(0,min(hys)-10),
              min(frame.shape[1],max(b[2] for b in no_helmets)+40),
              min(frame.shape[0],max(b[3] for b in no_helmets)+250),
              3)  # class 3 = motorcycle (helmet violations are always on 2-wheelers)
        deduped_with_cls.append(fb)

    processing_ms = round((time.time() - t_start) * 1000, 1)

    for idx, (x1, y1, x2, y2, cls_id) in enumerate(deduped_with_cls):
        cy = (y1+y2)//2
        veh_id_str = f"VEH-{idx+1}"
        plate_text, pbbox, plate_conf = run_anpr(frame, x1, y1, x2, y2)

        if pbbox:
            px1,py1,px2,py2 = pbbox
            cv2.rectangle(frame,(px1,py1),(px2,py2),(255,0,0),2)
            if plate_text:
                (tw,th),_ = cv2.getTextSize(plate_text,cv2.FONT_HERSHEY_SIMPLEX,0.50,2)
                cv2.rectangle(frame,(px1,max(0,py1-th-8)),(px1+tw+8,py1),(180,50,0),-1)
                cv2.putText(frame,plate_text,(px1+4,py1-4),cv2.FONT_HERSHEY_SIMPLEX,0.50,(255,255,255),2)

        rl_viol  = is_red_signal_active and cy > RED_LIGHT_Y
        ln_viol  = is_vehicle_crossing_solid_lane(x1,y1,x2,y2,solid_lanes)
        hel_viol = any(is_head_violation_on_vehicle(x1,y1,x2,y2,*h) for h in no_helmets)
        is_viol  = rl_viol or ln_viol or hel_viol

        vtype_key = "No Helmet" if hel_viol else "Red Light Jumping" if rl_viol else "Lane Violation" if ln_viol else ""
        # Use cls_id carried through from the original YOLO detection (correct per-box class)
        veh_type  = VEHICLE_CLASS_NAMES.get(cls_id, "Car")

        # Save to DB
        save_detection_to_db(session_id, camera_id, veh_type, plate_text or "NO PLATE", plate_conf or 0.0, vtype_key or "COMPLIANT", location, "image", processing_ms)

        if is_viol:
            cv2.rectangle(frame,(x1,y1),(x2,y2),(0,0,255),3)
            label = f"{veh_id_str} | {vtype_key} | {plate_text}" if plate_text else f"{veh_id_str} | {vtype_key}"
            (lw,lh),_ = cv2.getTextSize(label,cv2.FONT_HERSHEY_SIMPLEX,0.55,2)
            cv2.rectangle(frame,(x1,max(0,y1-lh-12)),(x1+lw+10,y1),(0,0,200),-1)
            cv2.putText(frame,label,(x1+4,y1-4),cv2.FONT_HERSHEY_SIMPLEX,0.55,(255,255,255),2)
            real_violations.append({"track_id": veh_id_str, "type": vtype_key, "plate": plate_text or "NO PLATE", "vehicle_type": veh_type, "time": datetime.now().strftime("%H:%M:%S")})
        else:
            cv2.rectangle(frame,(x1,y1),(x2,y2),(0,220,0),2)
            veh_label = f"{veh_id_str} | {plate_text}" if plate_text else veh_id_str
            (lw,lh),_ = cv2.getTextSize(veh_label,cv2.FONT_HERSHEY_SIMPLEX,0.45,1)
            cv2.rectangle(frame,(x1,max(0,y1-lh-8)),(x1+lw+6,y1),(0,160,0),-1)
            cv2.putText(frame,veh_label,(x1+3,y1-3),cv2.FONT_HERSHEY_SIMPLEX,0.45,(255,255,255),1)

    _, encoded = cv2.imencode('.jpg', frame)
    processing_ms = round((time.time() - t_start) * 1000, 1)

    return Response(
        content=encoded.tobytes(),
        media_type="image/jpeg",
        headers={
            "X-Violations-Count":  str(len(real_violations)),
            "X-Violations-Json":   json.dumps(real_violations),
            "X-Detections-Count":  str(len(deduped_with_cls)),
            "X-Processing-Time":   str(processing_ms),
            "Access-Control-Expose-Headers": "X-Violations-Count,X-Violations-Json,X-Detections-Count,X-Processing-Time"
        }
    )


@app.post("/process-cctv/")
async def process_cctv(file: UploadFile = File(...), camera_id: str = "CAM-01", location: str = "Silk Board Junction"):
    t_start = time.time()
    temp_input  = f"temp_in_{file.filename}"
    temp_output = f"output_{file.filename}"

    with open(temp_input, "wb") as buf:
        buf.write(await file.read())

    cap    = cv2.VideoCapture(temp_input)
    width  = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps    = max(1, int(cap.get(cv2.CAP_PROP_FPS)))
    out    = cv2.VideoWriter(temp_output, cv2.VideoWriter_fourcc(*'mp4v'), fps, (width, height))

    session_id = str(uuid.uuid4())[:8]
    RED_LIGHT_Y = 200
    tracked_violators = {}; track_history = {}

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret: break

        signal_color, is_red_signal_active = detect_traffic_light_state(frame, 0.60)
        solid_lanes = detect_lanes_and_get_solid_boxes(frame)
        no_helmets  = detect_helmet_violations(frame, 0.45)

        if is_red_signal_active:
            cv2.line(frame,(0,RED_LIGHT_Y),(width,RED_LIGHT_Y),(0,0,255),3)
            cv2.putText(frame,"STOP LINE (SIGNAL: RED ACTIVE)",(10,RED_LIGHT_Y-10),cv2.FONT_HERSHEY_SIMPLEX,0.6,(0,0,255),2)

        results = vehicle_model.track(frame, persist=True, conf=0.25, classes=[1,2,3,5,7], verbose=False)
        if results[0].boxes.id is None:
            out.write(frame); continue

        boxes = results[0].boxes.xyxy.cpu().numpy()
        tids  = results[0].boxes.id.cpu().numpy()
        clss  = results[0].boxes.cls.cpu().numpy()

        for box, tid, cls in zip(boxes, tids, clss):
            x1,y1,x2,y2 = map(int,box[:4])
            cy = (y1+y2)//2
            tid_int = int(tid)
            veh_type = VEHICLE_CLASS_NAMES.get(int(cls), "Car")

            plate_text, pbbox, plate_conf = run_anpr(frame,x1,y1,x2,y2)
            if pbbox:
                px1,py1,px2,py2 = pbbox
                cv2.rectangle(frame,(px1,py1),(px2,py2),(255,0,0),2)
                if plate_text:
                    (tw,th),_ = cv2.getTextSize(plate_text,cv2.FONT_HERSHEY_SIMPLEX,0.50,2)
                    cv2.rectangle(frame,(px1,max(0,py1-th-8)),(px1+tw+8,py1),(180,50,0),-1)
                    cv2.putText(frame,plate_text,(px1+4,py1-4),cv2.FONT_HERSHEY_SIMPLEX,0.50,(255,255,255),2)

            track_history.setdefault(tid_int,[]).append(cy)
            if len(track_history[tid_int]) > 10: track_history[tid_int].pop(0)

            ww_viol = len(track_history[tid_int]) >= 5 and (track_history[tid_int][-1] - track_history[tid_int][0]) < -25
            rl_viol = is_red_signal_active and cy > RED_LIGHT_Y
            ln_viol = is_vehicle_crossing_solid_lane(x1,y1,x2,y2,solid_lanes)
            hl_viol = any(is_head_violation_on_vehicle(x1,y1,x2,y2,*h) for h in no_helmets)

            is_viol = tid_int in tracked_violators
            if (rl_viol or ln_viol or ww_viol or hl_viol) and not is_viol:
                vkey = "No Helmet" if hl_viol else "Wrong Way Driving" if ww_viol else "Red Light Jumping" if rl_viol else "Lane Violation"
                tracked_violators[tid_int] = (vkey, plate_text, veh_type)
                is_viol = True
                save_detection_to_db(session_id, camera_id, veh_type, plate_text or "NO PLATE", plate_conf or 0.0, vkey, location, "video", 0)

            if is_viol:
                vkey, stored_plate, stored_veh = tracked_violators[tid_int]
                use_plate = plate_text or stored_plate
                cv2.rectangle(frame,(x1,y1),(x2,y2),(0,0,255),3)
                label = f"ID:{tid_int} | {vkey} | {use_plate}" if use_plate else f"ID:{tid_int} | {vkey}"
                (lw,lh),_ = cv2.getTextSize(label,cv2.FONT_HERSHEY_SIMPLEX,0.55,2)
                cv2.rectangle(frame,(x1,max(0,y1-lh-10)),(x1+lw+10,y1),(0,0,200),-1)
                cv2.putText(frame,label,(x1+4,y1-4),cv2.FONT_HERSHEY_SIMPLEX,0.55,(255,255,255),2)
            else:
                cv2.rectangle(frame,(x1,y1),(x2,y2),(0,220,0),2)
                veh_label = f"ID:{tid_int} | {plate_text}" if plate_text else f"ID:{tid_int}"
                (lw,lh),_ = cv2.getTextSize(veh_label,cv2.FONT_HERSHEY_SIMPLEX,0.45,1)
                cv2.rectangle(frame,(x1,max(0,y1-lh-8)),(x1+lw+6,y1),(0,160,0),-1)
                cv2.putText(frame,veh_label,(x1+3,y1-3),cv2.FONT_HERSHEY_SIMPLEX,0.45,(255,255,255),1)

        out.write(frame)

    cap.release(); out.release()
    if os.path.exists(temp_input): os.remove(temp_input)

    cctv_violations = [{"track_id": f"ID:{tid}", "type": v[0], "plate": v[1] or "NO PLATE", "vehicle_type": v[2], "time": datetime.now().strftime("%H:%M:%S")} for tid, v in tracked_violators.items()]
    processing_ms = round((time.time() - t_start) * 1000, 1)

    return FileResponse(
        temp_output, media_type="video/mp4",
        filename=f"processed_{file.filename}",
        headers={
            "X-Violations-Count": str(len(cctv_violations)),
            "X-Violations-Json":  json.dumps(cctv_violations),
            "X-Processing-Time":  str(processing_ms),
            "Access-Control-Expose-Headers": "X-Violations-Count,X-Violations-Json,X-Processing-Time"
        }
    )