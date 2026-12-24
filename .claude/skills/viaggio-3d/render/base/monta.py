"""Fotogrammi -> file del sito, con controlli. uso: monta.py o|v <secondi> <public/film>
Esce: <lato>/000.webp (prima immagine), <lato>/ultimo.webp (l'ultima, da mostrare a film finito), video/<lato>.mp4 .webm e -ritorno, e per 'o' anche -hd (1440p)"""
import sys, os, glob, subprocess, cv2, numpy as np
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
A, N, P = sys.argv[1], round(float(sys.argv[2])*60), sys.argv[3]; W, H = {'o': (2560, 1440), 'v': (1080, 2160)}[A]; cv2.setNumThreads(1)
F = {int(os.path.basename(f)[:4]): f for f in glob.glob(f'finale_{A}/[0-9][0-9][0-9][0-9].png')}; K = sorted(F); assert K and K[0] == 0 and K[-1] == N-1, f'mancano il primo o l\'ultimo fotogramma: {K[:1]} {K[-1:]} su {N}'
buchi = [(a, b) for a, b in zip(K, K[1:]) if b-a > 2]; assert not buchi, f'buchi nel film, rilanciare coda.sh: {buchi[:5]}'
@lru_cache(24)
def im(k): a = cv2.imread(F[k]); assert a is not None and a.shape == (H, W, 3), F[k]; return a
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); r = 1280/max(W, H)
def quadro(i):
    if i in F: return im(i)
    a, b = i-1, i+1; g = lambda k: cv2.resize(cv2.cvtColor(im(k), 6), None, fx=r, fy=r, interpolation=3); d = cv2.DISOpticalFlow_create(2)   # il movimento si stima in piccolo: a piena misura sbaglia i bordi
    s = lambda I, f: cv2.remap(I, xx-.5*f[..., 0], yy-.5*f[..., 1], 1, borderMode=1); su = lambda f: cv2.resize(f, (W, H), interpolation=1)/r
    return cv2.addWeighted(s(im(a), su(d.calc(g(a), g(b), None))), .5, s(im(b), su(d.calc(g(b), g(a), None))), .5, 0)
col = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']; M = f'master_{A}.mp4'; os.makedirs(P+'/video', exist_ok=True); os.makedirs(f'{P}/{A}', exist_ok=True)
p = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', '60', '-i', '-', '-an', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p']+col+['-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '6', M], stdin=subprocess.PIPE)
D = []; prima = None
with ThreadPoolExecutor(4) as e:
    for k in range(0, N, 8):
        for j, q in enumerate(e.map(quadro, range(k, min(k+8, N))), k):
            if j in (0, N-1): cv2.imwrite(f'{P}/{A}/{"000" if j == 0 else "ultimo"}.webp', q, [64, 84])
            m = cv2.resize(q, (W//8, H//8), interpolation=3).astype(np.float32); D.append(0 if prima is None else float(np.abs(m-prima).mean())); prima = m; p.stdin.write(q.tobytes())
p.stdin.close(); assert p.wait() == 0
D = np.array(D); s = [i for i in range(3, N-3) if D[i] > 2 and D[i] > 2.5*max(D[i-2], D[i-1], D[i+1], D[i+2])]; print(N, 'fotogrammi; salti da guardare a occhio:', s or 'nessuno', flush=True)
G = 'format=yuv420p'; R = "select='not(mod(n,2))',reverse,setpts=N/60/TB,format=yuv420p"; X = ['-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-g', '60', '-movflags', '+faststart']
hd = X+['-crf', '19', '-maxrate', '32M', '-bufsize', '32M', '-level', '5.1']; no = X+['-crf', '23', '-maxrate', '14M', '-bufsize', '14M', '-level', '4.2']; v9 = ['-c:v', 'libvpx-vp9', '-crf', '35', '-b:v', '0', '-row-mt', '1', '-cpu-used', '4']
# telefono 1008x2016: oltre, il livello 4.2 non basta e certi telefoni vanno a scatti
pic = f'scale={"1920:1080" if A == "o" else "1008:2016"}:flags=lanczos,'
for f, c, o in ([(G, hd, '-hd.mp4'), (R, hd, '-hd-ritorno.mp4')] if A == 'o' else [])+[(pic+G, no, '.mp4'), (pic+R, no, '-ritorno.mp4'), (pic+G, v9, '.webm'), (pic+R, v9, '-ritorno.webm')]:
    u = f'{P}/video/{A}{o}'; subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', M, '-vf', f, '-r', '60', '-an']+col+c+[u], check=True); print(u, os.path.getsize(u)//1024, 'KB', flush=True)
