"""Il viaggio come video a 60 fotogrammi al secondo, per telefoni e tablet.
uso: video.py <cartella png> <uscita senza estensione>
Legge i fotogrammi veri (p0000.png...); quelli in mezzo sono stimati dal movimento."""
import sys, glob, subprocess, cv2, numpy as np
from concurrent.futures import ThreadPoolExecutor
from functools import lru_cache
src, dst = sys.argv[1:3]; FPS = 60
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
    i = int(np.clip(np.searchsorted(X, x, 'right') - 1, 0, len(F) - 2)); t = float((x - X[i]) / (X[i + 1] - X[i]))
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
# velocità costante di un quarto di passo per fotogramma: tra 26 e 52, dove si passa tra le tavole, ogni
# fotogramma del video è uno renderizzato. Partenza e arrivo dolci.
def rampa(n): u = (np.arange(n) + .5) / n; return np.cumsum(.25 * u * u * (3 - 2 * u))
def tratto(lungo, n):   # posizioni da 0 a `lungo`, ferme all'inizio e a velocità piena alla fine
    r = rampa(n); piene = int((lungo - r[-1]) / .25); r = r * (lungo - piene * .25) / r[-1]
    return np.concatenate([[0], r, r[-1] + .25 * np.arange(1, piene + 1)])
pos = np.concatenate([tratto(26, 54), np.arange(26.25, 52, .25), (X[-1] - tratto(X[-1] - 52, 90))[::-1]]); N = len(pos)
base = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-an',
        '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
usc = [subprocess.Popen(base + a, stdin=subprocess.PIPE) for a in (
    ['-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-profile:v', 'high', '-g', '60', '-movflags', '+faststart', dst + '.mp4'],
    ['-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', '-cpu-used', '3', dst + '.webm'])]
with ThreadPoolExecutor(4) as e:
    for k in range(0, N, 16):      # a blocchi, per non tenere tutto in memoria
        for q in e.map(quadro, map(float, pos[k:k + 16])):
            for u in usc: u.stdin.write(q.tobytes())
for u in usc: u.stdin.close(); assert u.wait() == 0
print(N, 'fotogrammi da', len(F), 'renderizzati')
