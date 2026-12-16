#!/usr/bin/env bash
# Поднимает Postgres, бэк, фронт и (по умолчанию) инференс одной командой. Ctrl+C останавливает всё.
#
# Примеры:
#   ./start.sh                                   всё сразу, инференс крутит видео по кругу
#   INFERENCE=0 ./start.sh                       без инференса: для сцены, демо потом через ./demo.sh
#   INTERVAL=4 EXTRA="--confirm FREE=2,OCCUPIED=1,UNKNOWN=4" ./start.sh
#   LOT_ID=1 SPOTS=spots.json ./start.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
LOGS="$ROOT/logs"
mkdir -p "$LOGS"

VIDEO="${VIDEO:-pklot_demo.mp4}"     # видеофайл в inference/
SPOTS="${SPOTS:-spots_all.json}"     # полигоны мест в inference/
LOT_ID="${LOT_ID:-2}"                # id парковки в базе
INTERVAL="${INTERVAL:-1}"            # реальных секунд на один обработанный кадр
VIDEO_STEP="${VIDEO_STEP:-0.5}"      # секунд видео между обработанными кадрами
EXTRA="${EXTRA:-}"                   # любые дополнительные флаги run.py
INFERENCE="${INFERENCE:-1}"          # 0 — не запускать инференс (для демо на сцене)

# Проверки до запуска: лучше упасть сразу, чем через минуту с непонятной ошибкой
if [ "$INFERENCE" = "1" ]; then
  for f in "inference/$VIDEO" "inference/$SPOTS" "inference/models/model.onnx" "inference/.venv/bin/activate"; do
    if [ ! -e "$ROOT/$f" ]; then
      echo "Не найден $f"; exit 1
    fi
  done
fi
for port in 8080 5173; do
  if curl -s "localhost:$port" >/dev/null 2>&1; then
    echo "Порт $port уже занят: похоже, что-то осталось от прошлого запуска."
    echo "Посмотри: ps aux | grep -E 'spring-boot|vite|run.py' | grep -v grep"
    exit 1
  fi
done

# При выходе (Ctrl+C, ошибка или конец) остановить всю группу процессов: mvn, java, vite, python
trap 'trap - EXIT; echo; echo "Останавливаю..."; kill 0 2>/dev/null' INT TERM EXIT

echo "1/4 Postgres"
(cd "$ROOT/backend" && docker compose up -d >/dev/null)

echo "2/4 Бэк (лог: logs/backend.log)"
(cd "$ROOT/backend" && mvn -q spring-boot:run -Dspring-boot.run.profiles=demo >"$LOGS/backend.log" 2>&1) &

for i in $(seq 1 90); do
  if curl -sf localhost:8080/api/v1/lots >/dev/null; then
    break
  fi
  if [ "$i" -eq 90 ]; then
    echo "Бэк не поднялся за 90 с. Последние строки лога:"
    tail -n 30 "$LOGS/backend.log"
    exit 1
  fi
  sleep 1
done
echo "    бэк отвечает"

echo "3/4 Фронт (лог: logs/frontend.log)"
(cd "$ROOT/frontend" && npm run dev -- --host >"$LOGS/frontend.log" 2>&1) &

if [ "$INFERENCE" = "1" ]; then
  echo "4/4 Инференс: $VIDEO, парковка $LOT_ID, ${INTERVAL} с на кадр ${EXTRA:+($EXTRA)} (лог: logs/inference.log)"
  # $EXTRA без кавычек намеренно: строка флагов должна распасться на отдельные аргументы
  (cd "$ROOT/inference" && source .venv/bin/activate && \
    python -u run.py --video "$VIDEO" --spots "$SPOTS" --lot-id "$LOT_ID" \
                     --video-step "$VIDEO_STEP" --interval "$INTERVAL" --loop $EXTRA \
                     >"$LOGS/inference.log" 2>&1) &

  sleep 2
  echo
  echo "Готово: http://localhost:5173"
  echo "С телефона в той же сети — адрес Network из logs/frontend.log"
  echo "Ctrl+C — остановить всё. Ниже события инференса:"
  echo
  tail -f "$LOGS/inference.log"
else
  echo "4/4 Инференс пропущен (INFERENCE=0)"
  sleep 2
  echo
  echo "Готово без инференса: http://localhost:5173"
  echo "С телефона в той же сети — адрес Network из logs/frontend.log"
  echo "В другом терминале: ./demo.sh — запустить сценарий демо."
  echo "Ctrl+C здесь — остановить бэк и фронт."
  wait   # держит скрипт открытым, пока работают бэк и фронт
fi
