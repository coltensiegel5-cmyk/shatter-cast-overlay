#!/bin/bash
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  echo "Python 3 is required for the local fallback. The Render site does not need Python installed on your Mac."
  read -r -p "Press Enter to close."
  exit 1
fi
(sleep 1; open "http://127.0.0.1:8765/control") &
python3 server.py
