#!/usr/bin/env bash
set -euo pipefail
cd /home/ubuntu/one-html/onehtml

PID_FILE=".data/onehtml.pid"
LOG_FILE=".data/onehtml.log"

mkdir -p .data

if [ -f "$PID_FILE" ]; then
  OLD_PID=$(cat "$PID_FILE" 2>/dev/null || true)
  if [ -n "$OLD_PID" ] && kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Stopping existing OneHTML server (PID $OLD_PID)..."
    kill "$OLD_PID" || true
    sleep 1
  fi
  rm -f "$PID_FILE"
fi

echo "Starting OneHTML background daemon..."
nohup bash scripts/start-service.sh >> "$LOG_FILE" 2>&1 &

PID=$!
echo "$PID" > "$PID_FILE"
echo "OneHTML daemon successfully detached with PID $PID."
sleep 2
tail -n 10 "$LOG_FILE"
