"""
TrafficVision AI — Standalone Pipeline CLI Verifier
=====================================================
Usage:
  python pipeline_test.py --source <image_or_video_path> [--output <output_path>]

Runs the 5-YOLOv8 model suite with green boxes for correct things & red boxes for wrong things.
"""

import argparse
import os
import cv2
import numpy as np
from ultralytics import YOLO
import easyocr
import re

def compute_iou(boxA, boxB):
    xA = max(boxA[0], boxB[0])
    yA = max(boxA[1], boxB[1])
    xB = min(boxA[2], boxB[2])
    yB = min(boxA[3], boxB[3])

    interArea = max(0, xB - xA) * max(0, yB - yA)
    boxAArea = (boxA[2] - boxA[0]) * (boxA[3] - boxA[1])
    boxBArea = (boxB[2] - boxB[0]) * (boxB[3] - boxB[1])

    return interArea / float(boxAArea + boxBArea - interArea + 1e-6)

def deduplicate_boxes(boxes, iou_threshold=0.40):
    if len(boxes) == 0:
        return []
    sorted_boxes = sorted(boxes, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]), reverse=True)
    keep = []
    for b in sorted_boxes:
        if not any(compute_iou(b, k) > iou_threshold for k in keep):
            keep.append(b)
    return keep

def is_head_violation_on_vehicle(vx1: int, vy1: int, vx2: int, vy2: int, hx1: int, hy1: int, hx2: int, hy2: int) -> bool:
    h_overlap = not (vx2 < hx1 - 35 or vx1 > hx2 + 35)
    v_proximity = (hy1 <= vy2) and (hy2 >= vy1 - 150)
    return h_overlap and v_proximity

def is_vehicle_crossing_solid_lane(vx1: int, vy1: int, vx2: int, vy2: int, solid_lane_boxes: list[tuple[int, int, int, int]]) -> bool:
    for (lx1, ly1, lx2, ly2) in solid_lane_boxes:
        elx1, ely1 = lx1 - 20, ly1 - 10
        elx2, ely2 = lx2 + 20, ly2 + 10
        if not (vx2 < elx1 or vx1 > elx2 or vy2 < ely1 or vy1 > ely2):
            return True
    return False

def main():
    parser = argparse.ArgumentParser(description="TrafficVision AI Standalone Inference Verifier")
    parser.add_argument("--source", type=str, required=True, help="Path to input image (.jpg/.png) or video (.mp4)")
    parser.add_argument("--output", type=str, default=None, help="Path to save annotated output file")
    args = parser.parse_args()

    source_path = args.source
    if not os.path.exists(source_path):
        print(f"Error: Source file '{source_path}' does not exist.")
        return

    base_dir = os.path.dirname(os.path.abspath(__file__))

    def resolve_path(filename):
        for candidate in [
            os.path.join(base_dir, '..', 'models', filename),
            os.path.join(base_dir, 'models', filename),
            os.path.join(base_dir, filename),
        ]:
            if os.path.exists(candidate):
                return candidate
        return os.path.join(base_dir, '..', 'models', filename)

    print("Loading 5-YOLOv8 Model Suite + EasyOCR...")
    vehicle_model = YOLO(resolve_path('yolov8n.pt'))
    
    tl_path = resolve_path('traffic_light_best.pt')
    tl_model = YOLO(tl_path) if os.path.exists(tl_path) else None

    lane_path = resolve_path('lane_best.pt')
    lane_model = YOLO(lane_path) if os.path.exists(lane_path) else None

    ww_path = resolve_path('wrong_way_best.pt')
    ww_model = YOLO(ww_path) if os.path.exists(ww_path) else None

    safety_path = resolve_path('safety_best.pt')
    safety_model = YOLO(safety_path) if os.path.exists(safety_path) else None

    plate_path = resolve_path('license_plate_detector.pt')
    if not os.path.exists(plate_path):
        plate_path = resolve_path('best.pt')
    plate_model = YOLO(plate_path) if os.path.exists(plate_path) else None

    ocr_reader = easyocr.Reader(['en'], gpu=False)
    print("✅ All models successfully loaded!")

    def process_frame(frame):
        RED_LIGHT_Y = 200
        h_img = frame.shape[0]

        is_red_signal_active = False
        if tl_model:
            res_tl = tl_model(frame, verbose=False)
            if res_tl[0].boxes is not None and len(res_tl[0].boxes) > 0:
                for box, cls_id, conf in zip(res_tl[0].boxes.xyxy.cpu().numpy(), res_tl[0].boxes.cls.cpu().numpy(), res_tl[0].boxes.conf.cpu().numpy()):
                    if conf < 0.60:
                        continue
                    x1, y1, x2, y2 = map(int, box[:4])
                    if y2 > h_img * 0.65:
                        continue
                    cname = tl_model.names.get(int(cls_id), '').lower()
                    if cname == 'red':
                        is_red_signal_active = True
                        cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 2)
                        cv2.putText(frame, f"RED LIGHT {conf:.2f}", (x1, max(15, y1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (0, 0, 255), 2)
                        break

        solid_lanes = []
        if lane_model:
            res_lane = lane_model(frame, verbose=False)
            if res_lane[0].boxes is not None and len(res_lane[0].boxes) > 0:
                for box, cls_id in zip(res_lane[0].boxes.xyxy.cpu().numpy(), res_lane[0].boxes.cls.cpu().numpy()):
                    lx1, ly1, lx2, ly2 = map(int, box[:4])
                    cname = lane_model.names.get(int(cls_id), '')
                    c_lower = cname.lower()
                    is_solid = ('solid' in c_lower or 'boundary' in c_lower) and ('dashed' not in c_lower)
                    color = (255, 0, 255) if is_solid else (200, 200, 0)
                    cv2.rectangle(frame, (lx1, ly1), (lx2, ly2), color, 2)
                    cv2.putText(frame, class_name, (lx1, max(15, ly1 - 5)), cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1)
                    if is_solid:
                        solid_lanes.append((lx1, ly1, lx2, ly2))

        no_helmets = []
        if safety_model:
            res_safety = safety_model(frame, verbose=False)
            if res_safety[0].boxes is not None and len(res_safety[0].boxes) > 0:
                for box, cls_id, conf in zip(res_safety[0].boxes.xyxy.cpu().numpy(), res_safety[0].boxes.cls.cpu().numpy(), res_safety[0].boxes.conf.cpu().numpy()):
                    if conf < 0.45:
                        continue
                    hx1, hy1, hx2, hy2 = map(int, box[:4])
                    cname = safety_model.names.get(int(cls_id), '').lower()
                    if cname == 'nhelmet':
                        cv2.rectangle(frame, (hx1, hy1), (hx2, hy2), (0, 0, 255), 2)
                        lbl = f"NO HELMET {conf:.2f}"
                        (lw, lh), _ = cv2.getTextSize(lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 2)
                        cv2.rectangle(frame, (hx1, max(0, hy1 - lh - 8)), (hx1 + lw + 6, hy1), (0, 0, 200), -1)
                        cv2.putText(frame, lbl, (hx1 + 3, hy1 - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)
                        no_helmets.append((hx1, hy1, hx2, hy2))
                    elif cname == 'helmet':
                        cv2.rectangle(frame, (hx1, hy1), (hx2, hy2), (0, 220, 0), 2)
                        lbl = f"HELMET OK {conf:.2f}"
                        (lw, lh), _ = cv2.getTextSize(lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1)
                        cv2.rectangle(frame, (hx1, max(0, hy1 - lh - 8)), (hx1 + lw + 6, hy1), (0, 160, 0), -1)
                        cv2.putText(frame, lbl, (hx1 + 3, hy1 - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)

        if is_red_signal_active:
            cv2.line(frame, (0, RED_LIGHT_Y), (frame.shape[1], RED_LIGHT_Y), (0, 0, 255), 3)
            cv2.putText(frame, "STOP LINE (SIGNAL: RED ACTIVE)", (10, RED_LIGHT_Y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)

        res_v = vehicle_model(frame, conf=0.25, classes=[1, 2, 3, 5, 7], verbose=False)
        raw_boxes = []
        if res_v[0].boxes is not None and len(res_v[0].boxes) > 0:
            for box in res_v[0].boxes.xyxy.cpu().numpy():
                raw_boxes.append(tuple(map(int, box[:4])))

        deduped = deduplicate_boxes(raw_boxes, iou_threshold=0.40)

        if len(deduped) == 0 and len(no_helmets) > 0:
            all_hx1 = min(b[0] for b in no_helmets)
            all_hy1 = min(b[1] for b in no_helmets)
            all_hx2 = max(b[2] for b in no_helmets)
            all_hy2 = max(b[3] for b in no_helmets)
            rx1 = max(0, all_hx1 - 40)
            ry1 = max(0, all_hy1 - 10)
            rx2 = min(frame.shape[1], all_hx2 + 40)
            ry2 = min(frame.shape[0], all_hy2 + 250)
            deduped.append((rx1, ry1, rx2, ry2))

        for idx, (x1, y1, x2, y2) in enumerate(deduped):
            cy = int((y1 + y2) / 2)
            veh_id_str = f"VEH-{idx+1}"

            plate_text = ""
            vx1, vy1 = max(0, x1), max(0, y1)
            vx2, vy2 = min(frame.shape[1], x2), min(frame.shape[0], y2)
            vcrop = frame[vy1:vy2, vx1:vx2]
            
            if vcrop.size > 0 and plate_model:
                res_p = plate_model(vcrop, verbose=False)
                if res_p[0].boxes is not None and len(res_p[0].boxes) > 0:
                    confs = res_p[0].boxes.conf.cpu().numpy()
                    best_idx = int(np.argmax(confs))
                    if confs[best_idx] >= 0.35:
                        pb = res_p[0].boxes.xyxy.cpu().numpy()[best_idx]
                        px1, py1, px2, py2 = map(int, pb[:4])
                        pcrop = vcrop[max(0, py1):py2, max(0, px1):px2]
                        cv2.rectangle(frame, (vx1 + px1, vy1 + py1), (vx1 + px2, vy1 + py2), (255, 0, 0), 2)
                        if pcrop.size > 0:
                            gray = cv2.cvtColor(pcrop, cv2.COLOR_BGR2GRAY)
                            scaled = cv2.resize(gray, None, fx=2.5, fy=2.5, interpolation=cv2.INTER_CUBIC)
                            clahe = cv2.createCLAHE(clipLimit=2.5, tileGridSize=(8, 8))
                            enhanced = clahe.apply(scaled)
                            _, otsu = cv2.threshold(enhanced, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

                            candidates = [enhanced, scaled, pcrop, otsu]
                            best_cand_text = ""
                            best_cand_prob = 0.0

                            for cand in candidates:
                                try:
                                    ocr_res = ocr_reader.readtext(cand, allowlist='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ')
                                    for (_, text, prob) in ocr_res:
                                        cleaned = text.strip().upper()
                                        cleaned = "".join(c for c in cleaned if c.isalnum() or c == ' ')
                                        if prob < 0.35:
                                            continue
                                        has_digits = any(c.isdigit() for c in cleaned)
                                        if len(cleaned.replace(' ', '')) >= 3 and (has_digits or prob >= 0.50):
                                            if prob > best_cand_prob:
                                                best_cand_prob = prob
                                                best_cand_text = cleaned
                                except Exception:
                                    continue

                            raw_txt = best_cand_text
                            clean_txt = re.sub(r'^([A-Z]{2,3})[A-Z0-9]\s*([A-Z]{1,2}\s*\d{3,4})$', r'\1 \2', raw_txt)
                            clean_txt = re.sub(r'\s+', ' ', clean_txt).strip()
                            plate_text = clean_txt if clean_txt else raw_txt

                            (tw, th), _ = cv2.getTextSize(plate_text, cv2.FONT_HERSHEY_SIMPLEX, 0.50, 2)
                            cv2.rectangle(frame, (vx1 + px1, max(0, vy1 + py1 - th - 8)), (vx1 + px1 + tw + 8, vy1 + py1), (180, 50, 0), -1)
                            cv2.putText(frame, plate_text, (vx1 + px1 + 4, vy1 + py1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.50, (255, 255, 255), 2)

            red_light_v = is_red_signal_active and (cy > RED_LIGHT_Y)
            lane_v = is_vehicle_crossing_solid_lane(x1, y1, x2, y2, solid_lanes)
            helmet_v = any(is_head_violation_on_vehicle(x1, y1, x2, y2, hx1, hy1, hx2, hy2) for (hx1, hy1, hx2, hy2) in no_helmets)

            is_violator = red_light_v or lane_v or helmet_v

            # RED BOX FOR WRONG THINGS
            if is_violator:
                vtype = "NO HELMET" if helmet_v else "RED LIGHT" if red_light_v else "LANE CROSSING"
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 0, 255), 3)
                lbl = f"{veh_id_str} | {vtype} | {plate_text}" if plate_text else f"{veh_id_str} | {vtype}"
                (lw, lh), _ = cv2.getTextSize(lbl, cv2.FONT_HERSHEY_SIMPLEX, 0.55, 2)
                cv2.rectangle(frame, (x1, max(0, y1 - lh - 12)), (x1 + lw + 10, y1), (0, 0, 200), -1)
                cv2.putText(frame, lbl, (x1 + 4, y1 - 4), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (255, 255, 255), 2)
            # GREEN BOX FOR CORRECT THINGS
            else:
                cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 220, 0), 2)
                veh_label = f"{veh_id_str} | {plate_text}" if plate_text else veh_id_str
                (lw, lh), _ = cv2.getTextSize(veh_label, cv2.FONT_HERSHEY_SIMPLEX, 0.45, 1)
                cv2.rectangle(frame, (x1, max(0, y1 - lh - 8)), (x1 + lw + 6, y1), (0, 160, 0), -1)
                cv2.putText(frame, veh_label, (x1 + 3, y1 - 3), cv2.FONT_HERSHEY_SIMPLEX, 0.45, (255, 255, 255), 1)

        return frame

    is_video = source_path.lower().endswith('.mp4')
    output_path = args.output or (f"annotated_{os.path.basename(source_path)}")

    if is_video:
        print(f"Processing Video: {source_path} ...")
        cap = cv2.VideoCapture(source_path)
        w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps = max(1, int(cap.get(cv2.CAP_PROP_FPS)))
        out = cv2.VideoWriter(output_path, cv2.VideoWriter_fourcc(*'mp4v'), fps, (w, h))

        count = 0
        while cap.isOpened():
            ret, frame = cap.read()
            if not ret:
                break
            proc = process_frame(frame)
            out.write(proc)
            count += 1
            if count % 30 == 0:
                print(f"  Processed {count} frames...")

        cap.release()
        out.release()
        print(f"✅ Video processing complete! Saved to '{output_path}'.")

    else:
        print(f"Processing Image: {source_path} ...")
        frame = cv2.imread(source_path)
        if frame is None:
            print("Error: Could not read image.")
            return
        proc = process_frame(frame)
        cv2.imwrite(output_path, proc)
        print(f"✅ Image processing complete! Saved to '{output_path}'.")

if __name__ == "__main__":
    main()
