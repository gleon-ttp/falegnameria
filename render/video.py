"""Il viaggio come video a 60 fotogrammi al secondo, per telefoni e tablet.
uso: video.py <cartella png> <uscita senza estensione> [secondi]
Legge i fotogrammi veri (p0000.png...); quelli in mezzo sono stimati dal movimento."""
import sys, glob, subprocess, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
src, dst = sys.argv[1:3]; SEC = float(sys.argv[3]) if len(sys.argv) > 3 else 6.5; FPS = 60
F = sorted(glob.glob(src + '/p*.png')); X = np.array([int(f[-8:-4]) for f in F]) / 100   # il nome è la posizione nel viaggio, in centesimi
h, w = cv2.imread(F[0]).shape[:2]; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
im = lru_cache(12)(lambda i: cv2.imread(F[i]))
@lru_cache(8)
def coppia(i):
    d = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(0)
    a, b = (cv2.cvtColor(im(k), cv2.COLOR_BGR2GRAY) for k in (i, i + 1))
    f, g = d.calc(a, b, None), d.calc(b, a, None)
    e = lambda p, q: np.abs(p + cv2.remap(q, xx + p[..., 0], yy + p[..., 1], 1, borderMode=cv2.BORDER_REPLICATE)).sum(2)
    return f, g, np.exp(-cv2.GaussianBlur(e(f, g), (0, 0), 3) / 4) + 1e-3, np.exp(-cv2.GaussianBlur(e(g, f), (0, 0), 3) / 4) + 1e-3
def quadro(x):
    i = int(np.clip(np.searchsorted(X, x, 'right') - 1, 0, len(F) - 2)); t = (x - X[i]) / (X[i + 1] - X[i])
    if t < .02: return im(i)
    if t > .98: return im(i + 1)
    f, g, ca, cb = coppia(i)
    def sposta(I, k, s):
        X, Y = xx - s * k[..., 0], yy - s * k[..., 1]
        d = cv2.erode(((X >= 0) & (X <= w - 1) & (Y >= 0) & (Y <= h - 1)).astype(np.float32), np.ones((5, 5)))
        return cv2.remap(I, X, Y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), d + 1e-6
    A, da = sposta(im(i), f, t); B, db = sposta(im(i + 1), g, 1 - t)
    wa, wb = ca * da * (1 - t), cb * db * t; k = (wa / (wa + wb))[..., None]
    return np.clip(A * k + B * (1 - k), 0, 255).astype(np.uint8)
N = int(SEC * FPS); s = np.linspace(0, 1, N); v = np.clip(s / .14, 0, 1) * np.clip((1 - s) / .14, 0, 1)   # parte e si ferma dolcemente
v = v * v * (3 - 2 * v) + 1e-6; pos = np.cumsum(v); pos = (pos - pos[0]) / (pos[-1] - pos[0]) * X[-1]
base = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-an',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
usc = [subprocess.Popen(base + a, stdin=subprocess.PIPE) for a in (
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-profile:v', 'high', '-g', '60', '-movflags', '+faststart', dst + '.mp4'],
    ['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', dst + '.webm'])]
for x in pos:
    b = quadro(float(x)).tobytes()
    for u in usc: u.stdin.write(b)
for u in usc: u.stdin.close(); assert u.wait() == 0
print(N, 'fotogrammi da', len(F), 'renderizzati')
