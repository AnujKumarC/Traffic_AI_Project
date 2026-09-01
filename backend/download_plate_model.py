"""
download_plate_model.py
=======================
Run this script once to download the Roboflow license plate detection model
as a local YOLOv8 .pt file for use in main.py (Stage 2).

Steps:
  1.  pip install roboflow   (if not already installed)
  2.  Create a free account at https://roboflow.com and get your API key
      from: https://app.roboflow.com/settings/api
  3.  Paste your API key below where it says YOUR_API_KEY_HERE
  4.  Run:  python download_plate_model.py
  5.  The file  license_plate_detector.pt  will appear in this directory.
  6.  Restart uvicorn — Stage 2 will automatically upgrade to YOLO detection.
"""

from roboflow import Roboflow
import shutil
import os

# ── Paste your Roboflow Private API key here ────────────────────────────────
# Find it at: https://app.roboflow.com/anuj-kumar-bbcfe/settings/api
API_KEY   = os.environ.get("ROBOFLOW_API_KEY", "")   # Roboflow API key from env variable
WORKSPACE = "jodaryle-factor-gjkmr"
PROJECT   = "license-plate-object-detection"
VERSION   = 6   # latest version (2023-09-11)
# ────────────────────────────────────────────────────────────────────────────

models_dir = os.path.join(os.path.dirname(__file__), "..", "models")
os.makedirs(models_dir, exist_ok=True)
target_dst = os.path.join(models_dir, "license_plate_detector.pt")

found = False
try:
    rf      = Roboflow(api_key=API_KEY)
    project = rf.workspace(WORKSPACE).project(PROJECT)
    version = project.version(VERSION)

    print(f"Downloading '{PROJECT}' v{VERSION} in YOLOv8 format ...")
    dataset = version.download("yolov8")

    # The .pt file is saved inside the downloaded folder
    for root, dirs, files in os.walk(dataset.location):
        for f in files:
            if f.endswith(".pt"):
                src = os.path.join(root, f)
                shutil.copy(src, target_dst)
                print(f"\n[OK] Copied {src}")
                print(f"  -> {target_dst}")
                print("\nNow restart uvicorn — Stage 2 YOLO license plate detection is ACTIVE!")
                found = True
                break
        if found:
            break
except Exception as err:
    print(f"Roboflow API download notice: {err}")
    print("Switching to pre-trained YOLOv8 License Plate weights fallback download...")

if not found:
    import urllib.request
    fallback_url = "https://github.com/Muhammad-Zeerak-Khan/Automatic-License-Plate-Recognition-using-YOLOv8/raw/main/license_plate_detector.pt"
    print(f"Downloading weights directly from GitHub repository...")
    req = urllib.request.Request(fallback_url, headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as resp, open(target_dst, 'wb') as f:
        f.write(resp.read())
    size = os.path.getsize(target_dst)
    print(f"[OK] Successfully downloaded {target_dst} ({size} bytes).")
    print("\nStage 2 YOLO license plate detection model ('license_plate_detector.pt') is ready!")


