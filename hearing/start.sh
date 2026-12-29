#!/usr/bin/env bash
# Starts the letter reader (hear.py) and starts it again if it stops. Does nothing if one is already running.
#   bash hearing/start.sh [port]
cd "$(dirname "$0")/.." || exit 1
port="${1:-8130}"
libs="$(python3 -c 'import os, site; print(os.path.join(site.getusersitepackages(), "nvidia"))')"
export PYTHONDONTWRITEBYTECODE=1 LD_LIBRARY_PATH="$libs/cublas/lib:$libs/cudnn/lib:$LD_LIBRARY_PATH"
while ! curl -s -m 3 -o /dev/null "http://127.0.0.1:$port/health"; do
  python3 hearing/hear.py "$port"
  sleep 30
done
