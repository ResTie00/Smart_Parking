"""Прогоняет модель по всему видео и ищет отрезки для демо:
место свободно несколько кадров подряд, потом его занимают, стык отрезка почти незаметен,
а перенаправлению есть что предложить в момент «место заняли»."""
import argparse
import json
import sys
from pathlib import Path

import cv2
import onnxruntime as ort

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))   # чтобы импортировать run.py из inference/
from run import predict, classify

ASPECT = 9 / 16   # высота кадра / ширина: как в findNearestFree на фронте

p = argparse.ArgumentParser()
p.add_argument('--video', default='pklot_demo.mp4')
p.add_argument('--spots', default='spots_all.json')
p.add_argument('--model', default='models/model.onnx')
p.add_argument('--step', type=float, default=0.5, help='как --video-step в демо')
p.add_argument('--min-free', type=int, default=4, help='минимум кадров подряд «свободно»')
p.add_argument('--pad', type=int, default=3, help='кадров запаса до и после события')
p.add_argument('--interval', type=float, default=4, help='как INTERVAL в демо, для расчёта секунд на сцене')
p.add_argument('--top', type=int, default=10, help='сколько лучших отрезков показать')
args = p.parse_args()

with open(args.spots, encoding='utf-8') as f:
    spots = json.load(f)
labels = {s['spotId']: s['label'] for s in spots}
pos = {s['spotId']: (s['x'], s['y'] * ASPECT) for s in spots}

sess = ort.InferenceSession(args.model, providers=['CPUExecutionProvider'])
input_name = sess.get_inputs()[0].name

# 1. Статус каждого места на каждом кадре
cap = cv2.VideoCapture(args.video)
times, frames_status = [], []
t = 0.0
while True:
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, frame = cap.read()
    if not ok:
        break
    probs = predict(sess, input_name, frame, spots)
    frames_status.append({sid: classify(probs.get(sid)) for sid in labels})
    times.append(t)
    t += args.step
cap.release()

n = len(times)
if n == 0:
    sys.exit(f'Не удалось прочитать ни одного кадра из {args.video}')
print(f'Кадров: {n}, видео ≈ {times[-1]:.1f} с\n')


def nearest_free(sid, frame_idx):
    """Ближайшее к sid свободное место на кадре frame_idx и сколько кадров оно ещё будет свободно."""
    free_now = [s for s in labels if s != sid and frames_status[frame_idx][s] == 'FREE']
    if not free_now:
        return None, 0
    cx, cy = pos[sid]
    alt = min(free_now, key=lambda s: (pos[s][0] - cx) ** 2 + (pos[s][1] - cy) ** 2)
    k = frame_idx
    while k < n and frames_status[k][alt] == 'FREE':
        k += 1
    return alt, k - frame_idx


# 2. Отрезки «свободно N кадров подряд, потом занято»
candidates = []
for sid in labels:
    seq = [fs[sid] for fs in frames_status]
    i = 0
    while i < n:
        if seq[i] != 'FREE':
            i += 1
            continue
        j = i
        while j < n and seq[j] == 'FREE':
            j += 1
        length = j - i

        # заняли ли сразу после (допускаем один кадр UNKNOWN между)
        nxt = [s for s in seq[j:j + 2] if s != 'UNKNOWN']
        taken = bool(nxt) and nxt[0] == 'OCCUPIED'

        if length >= args.min_free and taken:
            a = max(0, i - args.pad)
            b = min(n - 1, j + args.pad)
            seam = sum(1 for s in labels
                       if frames_status[a][s] != frames_status[b][s]
                       and 'UNKNOWN' not in (frames_status[a][s], frames_status[b][s]))
            alt, alt_free = nearest_free(sid, j)
            candidates.append({
                'label': labels[sid], 'free_from': times[i], 'taken_at': times[j],
                'frames': length, 'stage_s': length * args.interval,
                'start': times[a], 'end': times[b] + args.step, 'seam': seam,
                'alt': labels[alt] if alt else '—', 'alt_frames': alt_free,
            })
        i = j

# 3. Лучшие: есть куда перенаправить, меньше меняется на стыке, дольше свободно
candidates.sort(key=lambda c: (c['alt'] == '—', c['seam'], -c['alt_frames'], -c['frames']))
if not candidates:
    print('Подходящих отрезков нет. Попробуй --min-free 3.')
for c in candidates[:args.top]:
    print(f"место {c['label']:>2}: свободно {c['free_from']:5.1f}–{c['taken_at']:5.1f} с видео "
          f"({c['frames']} кадров ≈ {c['stage_s']:.0f} с на сцене), занято на {c['taken_at']:.1f} с | "
          f"--start {c['start']:.1f} --end {c['end']:.1f} | стык: {c['seam']} | "
          f"предложит {c['alt']}, свободно ещё {c['alt_frames']} кадров")