import argparse, json, time
from collections import deque
from datetime import datetime, timezone

import cv2
import numpy as np
import onnxruntime as ort
import requests

from crop import crop_spot

UNSURE = (0.25, 0.75)                                 # вероятности в этом диапазоне → UNKNOWN
CONFIRM = {'FREE': 5, 'OCCUPIED': 3, 'UNKNOWN': 3}    # сколько кадров подряд нужно, чтобы перейти в статус
HISTORY = max(CONFIRM.values())
FRAME_EVERY_S = 3
FRAME_WIDTH = 640


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def classify(p):
    """Вероятность «занято» → сырой статус одного кадра."""
    if p is None or UNSURE[0] <= p <= UNSURE[1]:
        return 'UNKNOWN'
    if p > UNSURE[1]:
        return 'OCCUPIED'
    return 'FREE'


def predict(sess, input_name, frame, spots):
    """{spotId: вероятность «занято»}. Места, которые не вырезались, пропускает."""
    crops = []
    valid_ids = []

    for spot in spots:
        crop = crop_spot(frame, spot['points'])
        if crop is None:
            continue
        rgb = cv2.cvtColor(crop, cv2.COLOR_BGR2RGB).astype(np.float32)
        crops.append(rgb)
        valid_ids.append(spot['spotId'])

    if not crops:
        return {}

    batch = np.stack(crops, axis=0)  # (N, H, W, 3), float32
    outputs = sess.run(None, {input_name: batch})
    scores = np.asarray(outputs[0]).reshape(-1)

    return {sid: float(scores[i]) for i, sid in enumerate(valid_ids)}


def send_event(api, lot_id, spot_id, status, confidence):
    url = f"{api.rstrip('/')}/api/v1/events"
    payload = {
        'lotId': lot_id,
        'spotId': spot_id,
        'status': status,
        'confidence': round(float(confidence), 4),
        'ts': now_iso(),
    }
    try:
        resp = requests.post(url, json=payload, timeout=3)
        resp.raise_for_status()
    except requests.RequestException as exc:
        print(f"[WARN] Failed to send event for spot {spot_id} ({status}): {exc}")


def send_frame(api, lot_id, frame):
    h, w = frame.shape[:2]
    if w > 0 and w != FRAME_WIDTH:
        new_h = max(1, int(round(h * (FRAME_WIDTH / w))))
        resized = cv2.resize(frame, (FRAME_WIDTH, new_h), interpolation=cv2.INTER_AREA)
    else:
        resized = frame

    ok, encoded = cv2.imencode('.jpg', resized, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
    if not ok:
        print(f"[WARN] Failed to encode JPEG frame for lot {lot_id}")
        return

    url = f"{api.rstrip('/')}/api/v1/lots/{lot_id}/frame"
    headers = {'Content-Type': 'image/jpeg'}
    try:
        resp = requests.post(url, data=encoded.tobytes(), headers=headers, timeout=3)
        resp.raise_for_status()
    except requests.RequestException as exc:
        print(f"[WARN] Failed to send frame for lot {lot_id}: {exc}")


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--video', required=True)
    p.add_argument('--spots', default='spots.json')
    p.add_argument('--model', default='models/model.onnx')
    p.add_argument('--lot-id', type=int, default=1)
    p.add_argument('--api', default='http://localhost:8080')
    p.add_argument('--interval', type=float, default=1.0, help='реальных секунд между кадрами')
    p.add_argument('--video-step', type=float, default=1.0, help='секунд видео между кадрами')
    p.add_argument('--loop', action='store_true')
    args = p.parse_args()

    with open(args.spots, encoding='utf-8') as f:
        spots = json.load(f)

    sess = ort.InferenceSession(args.model, providers=['CPUExecutionProvider'])
    input_name = sess.get_inputs()[0].name

    recent = {s['spotId']: deque(maxlen=HISTORY) for s in spots}
    current = {s['spotId']: None for s in spots}
    last_frame_sent = 0.0

    cap = cv2.VideoCapture(args.video)
    video_pos = 0.0  # секунда видео, которую читаем

    try:
        while True:
            cap.set(cv2.CAP_PROP_POS_MSEC, video_pos * 1000)
            ok, frame = cap.read()
            if not ok:
                if args.loop and video_pos > 0:
                    video_pos = 0.0
                    continue
                break

            probs = predict(sess, input_name, frame, spots)

            for s in spots:
                sid = s['spotId']
                prob = probs.get(sid)
                raw = classify(prob)
                recent[sid].append(raw)

                need = CONFIRM[raw]
                tail = list(recent[sid])[-need:]
                if len(tail) == need and all(x == raw for x in tail) and raw != current[sid]:
                    if raw == 'OCCUPIED':
                        confidence = float(prob) if prob is not None else 0.0
                    elif raw == 'FREE':
                        confidence = float(1.0 - prob) if prob is not None else 0.0
                    else:
                        confidence = float(prob) if prob is not None else 0.0

                    prev_status = current[sid]
                    current[sid] = raw
                    send_event(args.api, args.lot_id, sid, raw, confidence)
                    print(f"[{video_pos:.1f}s] spot {sid}: {prev_status} -> {raw} (conf={confidence:.2f})")

            now_mono = time.monotonic()
            if now_mono - last_frame_sent >= FRAME_EVERY_S:
                send_frame(args.api, args.lot_id, frame)
                last_frame_sent = now_mono

            video_pos += args.video_step
            time.sleep(args.interval)
    finally:
        cap.release()


if __name__ == '__main__':
    main()