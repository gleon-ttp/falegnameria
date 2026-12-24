#!/bin/bash
# Prepara la cartella di lavoro: Blender come modulo Python (niente programma da installare). uso: ambiente.sh <cartella>
set -e; D=${1:?cartella}; mkdir -p "$D"; cp -n "$(dirname "$0")"/* "$D"/ 2>/dev/null || true; cd "$D"
[ -x v/bin/python ] || python3.13 -m venv v
v/bin/python -c 'import bpy,cv2,scipy,PIL' 2>/dev/null || v/bin/pip install -q bpy==5.3.1 opencv-python-headless numpy pillow scipy
command -v ffmpeg >/dev/null || { echo "manca ffmpeg"; exit 1; }
v/bin/python -c 'import bpy;print("pronto, Blender",bpy.app.version_string)'; nproc; free -g | sed -n 2p
