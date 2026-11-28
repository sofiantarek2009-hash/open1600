#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f "frontend/dist/index.html" ]; then
  echo "Building frontend production bundle..."
  (cd frontend && npm install && npm run build)
fi

echo "Starting Open1600 on http://127.0.0.1:8000 ..."
exec uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000
