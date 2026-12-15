#!/usr/bin/env bash
# Сценарий демо на сцене (бэк и фронт уже подняты через INFERENCE=0 ./start.sh).
#
#   ./demo.sh          проиграть сценарий один раз: место 26 освобождается (~0:16),
#                      его занимают (~0:32), перенаправление на 28, место 28 занимают (~1:24)
#   ./demo.sh reset    сбросить статусы демо-парковки в «не видно» и выйти;
#                      делать за минуту до выступления, потом обновить страницу в браузере
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
LOT_ID=2

if ! curl -sf localhost:8080/api/v1/lots >/dev/null; then
  echo "Бэк не отвечает на localhost:8080. Сначала: INFERENCE=0 ./start.sh"
  exit 1
fi

if [ "${1:-}" = "reset" ]; then
  # updated_at = null, иначе бэк отбросит первые события демо как «устаревшие»
  (cd "$ROOT/backend" && docker compose exec -T db psql -U parking -d parking -q -c \
    "update parking_spot set status = 'UNKNOWN', confidence = null, updated_at = null, status_since = null where lot_id = $LOT_ID;")
  echo "Статусы парковки $LOT_ID сброшены. Обнови страницу в браузере."
  exit 0
fi

cd "$ROOT/inference"
source .venv/bin/activate
echo "Демо: старт с 41-й секунды видео, 4 с на кадр. Ctrl+C — остановить."
exec python -u run.py --video pklot_demo.mp4 --spots spots_all.json --lot-id "$LOT_ID" \
  --video-step 0.5 --interval 4 --confirm FREE=2,OCCUPIED=1,UNKNOWN=4 \
  --start 41 --end 64
