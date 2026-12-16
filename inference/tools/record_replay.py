"""Записывает повтор для облачной версии: прогоняет модель по видео так же, как run.py
(та же вырезка, модель, классификация и сглаживание), и сохраняет:
  timeline.json — начальные статусы и события по кадрам;
  frames/NNNN.jpg — кадры с контурами мест, уменьшенные как в send_frame.
Spring проигрывает это по кругу вместо живого run.py.

Видео прогоняется дважды подряд, а записывается второй проход. Так статусы в начале записи
уже такие, какими их оставил конец видео, и при повторе по кругу стык выглядит естественно.
"""
import argparse
import json
import shutil
import sys
from collections import deque
from pathlib import Path

import cv2
import onnxruntime as ort

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))   # чтобы импортировать run.py из inference/
from run import predict, classify, draw_overlay, parse_confirm, FRAME_WIDTH

p = argparse.ArgumentParser()
p.add_argument('--video', default='pklot_demo.mp4')
p.add_argument('--spots', default='spots_all.json')
p.add_argument('--model', default='models/model.onnx')
p.add_argument('--lot-id', type=int, default=2)
p.add_argument('--start', type=float, default=0.0)
p.add_argument('--end', type=float, default=None)
p.add_argument('--video-step', type=float, default=0.5)
p.add_argument('--confirm', default='FREE=2,OCCUPIED=1,UNKNOWN=4')
p.add_argument('--interval-ms', type=int, default=3000, help='сколько миллисекунд Spring держит каждый кадр')
p.add_argument('--quality', type=int, default=80, help='качество JPEG')
p.add_argument('--out', default='../backend/src/main/resources/replay/lot2')
args = p.parse_args()

with open(args.spots, encoding='utf-8') as f:
    spots = json.load(f)
confirm = parse_confirm(args.confirm)
history_len = max(confirm.values())
sess = ort.InferenceSession(args.model, providers=['CPUExecutionProvider'])
input_name = sess.get_inputs()[0].name


def read_frames():
    """Кадры видео с шагом video_step от start до end."""
    cap = cv2.VideoCapture(args.video)
    t = args.start
    try:
        while args.end is None or t < args.end:
            cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
            ok, frame = cap.read()
            if not ok:
                break
            yield t, frame
            t += args.video_step
    finally:
        cap.release()


# 1. Вероятности по всем кадрам (модель считаем один раз)
probs_per_frame = [predict(sess, input_name, frame, spots) for _, frame in read_frames()]
n = len(probs_per_frame)
if n == 0:
    sys.exit(f'Не удалось прочитать кадры из {args.video}')
print(f'Кадров: {n}')

# 2. Сглаживание — та же логика, что в цикле run.py
recent = {s['spotId']: deque(maxlen=history_len) for s in spots}
current = {s['spotId']: None for s in spots}
conf = {s['spotId']: 0.0 for s in spots}


def step(probs):
    """Обрабатывает один кадр, возвращает события, которые run.py отправил бы на бэк."""
    events = []
    for s in spots:
        sid = s['spotId']
        prob = probs.get(sid)
        raw = classify(prob)
        recent[sid].append(raw)
        need = confirm[raw]
        tail = list(recent[sid])[-need:]
        if len(tail) == need and all(x == raw for x in tail) and raw != current[sid]:
            if prob is None:
                c = 0.0
            elif raw == 'FREE':
                c = 1.0 - prob
            else:
                c = prob
            current[sid] = raw
            conf[sid] = round(float(c), 4)
            events.append({'spotId': sid, 'status': raw, 'confidence': conf[sid]})
    return events


for probs in probs_per_frame:          # проход 1: разогрев, ничего не записываем
    step(probs)

initial = [{'spotId': sid, 'status': current[sid] or 'UNKNOWN', 'confidence': conf[sid]}
           for sid in current]

timeline_frames, states = [], []
for probs in probs_per_frame:          # проход 2: записываем
    timeline_frames.append({'events': step(probs)})
    states.append(dict(current))       # статусы после кадра — для контуров на картинке

# 3. Кадры с контурами
out = Path(args.out)
if out.exists():
    shutil.rmtree(out)
(out / 'frames').mkdir(parents=True)

for i, (_, frame) in enumerate(read_frames()):
    if i >= n:
        break
    img = draw_overlay(frame, spots, states[i])
    h, w = img.shape[:2]
    if w != FRAME_WIDTH:
        img = cv2.resize(img, (FRAME_WIDTH, round(h * FRAME_WIDTH / w)), interpolation=cv2.INTER_AREA)
    name = f'frames/{i:04d}.jpg'
    cv2.imwrite(str(out / name), img, [int(cv2.IMWRITE_JPEG_QUALITY), args.quality])
    timeline_frames[i]['frame'] = name

timeline = {
    'lotId': args.lot_id,
    'intervalMs': args.interval_ms,
    'source': 'PKLot (Almeida et al., 2015), CC BY 4.0',
    'initial': initial,
    'frames': timeline_frames,
}
with open(out / 'timeline.json', 'w', encoding='utf-8') as f:
    json.dump(timeline, f, ensure_ascii=False, indent=1)

size_mb = sum(f.stat().st_size for f in out.rglob('*') if f.is_file()) / 1024 / 1024
events_total = sum(len(fr['events']) for fr in timeline_frames)
print(f'Записано в {out}: {n} кадров, {events_total} событий, {size_mb:.1f} МБ, '
      f'круг ≈ {n * args.interval_ms / 1000 / 60:.1f} мин')
