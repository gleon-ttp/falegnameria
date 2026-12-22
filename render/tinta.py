"""Corregge la tinta di ciliegio e noce: i rossi e i viola tornano verso il bruno caldo.
uso: tinta.py cartella_in cartella_out  oppure  tinta.py file_in file_out"""
import sys, os, glob, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
A, B = sys.argv[1:3]; SOGLIA = 24.
def corr(a, b):
    x = cv2.cvtColor(cv2.imread(a).astype(np.float32) / 255, cv2.COLOR_BGR2HSV)
    h = x[..., 0]; h = np.where(h > 180, h - 360, h)
    d = np.clip(SOGLIA - h, 0, 24) * np.clip((h + 60) / 25, 0, 1)      # quanto e' troppo rosso
    f = np.clip(x[..., 1] / .12, 0, 1)                                  # i neutri non si toccano
    x[..., 0] = (h + d * .85 * f) % 360
    x[..., 1] = np.clip(x[..., 1] * (1 + .028 * d * f), 0, 1)
    cv2.imwrite(b, np.round(cv2.cvtColor(x, cv2.COLOR_HSV2BGR) * 255).clip(0, 255).astype(np.uint8))
if os.path.isdir(A):
    os.makedirs(B, exist_ok=True)
    with ThreadPoolExecutor(6) as e: list(e.map(lambda p: corr(p, os.path.join(B, os.path.basename(p))), glob.glob(A + '/*.png')))
else: corr(A, B)
