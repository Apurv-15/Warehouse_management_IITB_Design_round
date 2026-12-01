#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_DIR="$ROOT_DIR/wms-api"
UI_DIR="$ROOT_DIR/wms-ui"

cleanup() {
  echo ""
  echo "Stopping WMS API and UI..."
  if [[ -n "${API_PID:-}" ]] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
  fi
  if [[ -n "${UI_PID:-}" ]] && kill -0 "$UI_PID" 2>/dev/null; then
    kill "$UI_PID" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
}

trap cleanup EXIT INT TERM

# Start Django API
echo "Starting wms-api on http://127.0.0.1:8000 ..."
(
  cd "$API_DIR"
  if [[ -f ".env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source .env
    set +a
  fi
  if [[ -x ".venv/bin/python" ]]; then
    .venv/bin/python manage.py runserver 127.0.0.1:8000
  else
    python3 manage.py runserver 127.0.0.1:8000
  fi
) &
API_PID=$!

# Start Vite UI
echo "Starting wms-ui on http://127.0.0.1:5173 ..."
(
  cd "$UI_DIR"
  npm run dev
) &
UI_PID=$!

echo "Both services started (API PID: $API_PID, UI PID: $UI_PID). Press Ctrl+C to stop."
wait
