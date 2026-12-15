import argparse, json, time
from collections import deque
from datetime import datetime, timezone

import cv2
import numpy as np
import onnxruntime as ort
import requests

from crop import crop_spot

UNSURE = (0.25, 0.75)                                 # вероятности в этом диапазоне → UNKNOWN
CONFIRM = {'FREE': 5, 'OCCUPIED': 3, 'UNKNOWN': 3}    # сколько кадров подряд нужно, чтобы перейти в статус (меняется через --confirm)
FRAME_EVERY_S = 3
FRAME_WIDTH = 640

# цвета в BGR — те же, что во фронте (index.css)
COLORS = {
    'FREE':     (235, 111, 31),     # #1F6FEB
    'OCCUPIED': (12, 65, 194),      # #C2410C
    'UNKNOWN':  (134, 138, 138),    # #8A8A86
    None:       (134, 138, 138),    # статус ещё не подтверждён
}


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def classify(p):
    """Вероятность «занято» → сырой статус одного кадра."""
    if p is None or UNSURE[0] <= p <= UNSURE[1]:
        return 'UNKNOWN'
    if p > UNSURE[1]:
        return 'OCCUPIED'
    return 'FREE'


def parse_confirm(text):
    """'FREE=2,OCCUPIED=1,UNKNOWN=2' → {'FREE': 2, 'OCCUPIED': 1, 'UNKNOWN': 2}"""
    result = dict(CONFIRM)                    # начинаем со значений по умолчанию
    for pair in text.split(','):
        key, value = pair.split('=')
        key = key.strip().upper()
        if key not in CONFIRM:
            raise ValueError(f'неизвестный статус в --confirm: {key}')
        result[key] = max(1, int(value))      # меньше 1 кадра не бывает
    return result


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
        return True
    except requests.RequestException as exc:
        print(f"[WARN] Failed to send event for spot {spot_id} ({status}): {exc}")
        return False


def draw_overlay(frame, spots, current):
    """Копия кадра с контурами мест цветом статуса и подписями."""
    out = frame.copy()  # исходный кадр не портим: по нему считает модель
    h, w = out.shape[:2]

    # send_frame потом уменьшит картинку, поэтому размеры зависят от ширины кадра
    thickness = max(2, w // 400)
    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = w / 1600
    pad = thickness * 2

    polygons = [(s, np.array(s['points'], dtype=np.int32)) for s in spots]
    for s, pts in polygons:
        cv2.polylines(out, [pts], True, COLORS[current[s['spotId']]], thickness, cv2.LINE_AA)

    # подписи отдельным проходом, чтобы их не перечёркивали контуры соседних мест
    for s, pts in polygons:
        (tw, th), baseline = cv2.getTextSize(s['label'], font, font_scale, thickness)
        box_w, box_h = tw + 2 * pad, th + baseline + 2 * pad
        x, y = min(pts.tolist(), key=lambda pt: pt[0] + pt[1])  # верхняя левая точка
        x = max(0, min(x, w - box_w))
        y = max(0, min(y, h - box_h))
        cv2.rectangle(out, (x, y), (x + box_w, y + box_h), COLORS[current[s['spotId']]], -1)
        cv2.putText(out, s['label'], (x + pad, y + pad + th), font, font_scale,
                    (255, 255, 255), thickness, cv2.LINE_AA)
    return out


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
    p.add_argument('--confirm', default='',
                   help='кадров подряд для перехода в статус, например FREE=2,OCCUPIED=1,UNKNOWN=2')
    p.add_argument('--start', type=float, default=0.0, help='с какой секунды видео начинать')
    p.add_argument('--end', type=float, default=None,
                   help='на какой секунде считать видео закончившимся (по умолчанию — конец файла)')
    args = p.parse_args()

    if args.start < 0:
        p.error(f'--start не может быть отрицательным: {args.start}')
    if args.end is not None and args.end <= args.start:
        p.error(f'--end ({args.end}) должен быть больше --start ({args.start})')

    confirm = parse_confirm(args.confirm) if args.confirm else dict(CONFIRM)
    history_len = max(confirm.values())
    print(f'Подтверждение статусов: {confirm}')

    with open(args.spots, encoding='utf-8') as f:
        spots = json.load(f)

    sess = ort.InferenceSession(args.model, providers=['CPUExecutionProvider'])
    input_name = sess.get_inputs()[0].name

    recent = {s['spotId']: deque(maxlen=history_len) for s in spots}
    current = {s['spotId']: None for s in spots}
    last_frame_sent = 0.0

    cap = cv2.VideoCapture(args.video)
    video_pos = args.start  # секунда видео, которую читаем

    try:
        while True:
            ok = args.end is None or video_pos < args.end
            if ok:
                cap.set(cv2.CAP_PROP_POS_MSEC, video_pos * 1000)
                ok, frame = cap.read()
            if not ok:
                if video_pos == args.start:   # не прочитался даже первый кадр: повтор зациклился бы навсегда
                    raise SystemExit(f'Нет кадра на {args.start} с: видео короче или не открылось ({args.video})')
                if args.loop:
                    # recent и current не сбрасываем, чтобы статусы не мигали на стыке
                    video_pos = args.start
                    print(f'[loop] возврат на {args.start:.1f} с')
                    continue
                break

            probs = predict(sess, input_name, frame, spots)

            for s in spots:
                sid = s['spotId']
                prob = probs.get(sid)
                raw = classify(prob)
                recent[sid].append(raw)

                need = confirm[raw]
                tail = list(recent[sid])[-need:]
                if len(tail) == need and all(x == raw for x in tail) and raw != current[sid]:
                    if raw == 'OCCUPIED':
                        confidence = float(prob) if prob is not None else 0.0
                    elif raw == 'FREE':
                        confidence = float(1.0 - prob) if prob is not None else 0.0
                    else:
                        confidence = float(prob) if prob is not None else 0.0

                    prev_status = current[sid]
                    if send_event(args.api, args.lot_id, sid, raw, confidence):
                        current[sid] = raw
                        print(f"[{video_pos:.1f}s] spot {sid}: {prev_status} -> {raw} (conf={confidence:.2f})")

            now_mono = time.monotonic()
            if now_mono - last_frame_sent >= FRAME_EVERY_S:
                send_frame(args.api, args.lot_id, draw_overlay(frame, spots, current))
                last_frame_sent = now_mono

            video_pos += args.video_step
            time.sleep(args.interval)
    finally:
        cap.release()


if __name__ == '__main__':
    main()