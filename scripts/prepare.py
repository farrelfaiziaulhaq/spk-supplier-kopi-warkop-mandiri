"""Pasang dependensi jika berubah, lalu build kecuali dalam mode live."""

import hashlib
import os
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
os.chdir(root)
os.environ["NEXT_TELEMETRY_DISABLED"] = "1"
web = Path("web")
env = Path("ml-service/.venv")
python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
npm = "npm.cmd" if os.name == "nt" else "npm"
if not python.exists():
    subprocess.run([sys.executable, "-m", "venv", env], check=True)


def changed(path, stamp):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    return digest if not stamp.exists() or stamp.read_text() != digest else ""


req = Path("ml-service/requirements.txt")
stamp = env / "installed.sha256"
if digest := changed(req, stamp):
    subprocess.run([python, "-m", "ensurepip", "--upgrade"], check=True)
    subprocess.run([python, "-m", "pip", "install", "-r", req, "bcrypt"], check=True)
    stamp.write_text(digest)
stamp = web / "node_modules/.wm-installed"
if digest := changed(web / "package-lock.json", stamp):
    subprocess.run([npm, "ci", "--no-fund", "--no-audit"], cwd=web, check=True)
    stamp.write_text(digest)
if "--live" not in sys.argv:
    subprocess.run([npm, "run", "build"], cwd=web, check=True)
