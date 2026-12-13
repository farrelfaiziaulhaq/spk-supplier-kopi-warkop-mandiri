#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ ${1:-} == setup ]]; then
  sudo apt-get update
  sudo env DEBIAN_FRONTEND=noninteractive apt-get install -y python3-venv
  docker pull mysql:8.0
  python3 scripts/prepare.py --live
else
  mkdir -p .demo
  nohup ml-service/.venv/bin/python scripts/demo.py --live >.demo/live.log 2>&1 </dev/null &
fi
