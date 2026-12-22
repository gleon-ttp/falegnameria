"""Fotogrammi PNG -> WebP del sito. uso: monta.py <cartella png> <cartella sito> <qualita>
Se ci sono anche i mezzi fotogrammi (m000.png...) li alterna agli altri."""
import sys, glob, os, cv2
from concurrent.futures import ThreadPoolExecutor
src, dst, q = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(dst, exist_ok=True)
F = sorted(glob.glob(src + '/[0-9]*.png')); M = sorted(glob.glob(src + '/m*.png'))
if M: assert len(M) == len(F) - 1; F = [x for p in zip(F, M + [None]) for x in p if x]
def scrivi(a): cv2.imwrite(f'{dst}/{a[0]:03d}.webp', cv2.imread(a[1]), [cv2.IMWRITE_WEBP_QUALITY, q if a[0] < len(F) * .68 else q + 10])
with ThreadPoolExecutor(3) as e: list(e.map(scrivi, enumerate(F)))
print(len(F), 'fotogrammi', sum(os.path.getsize(f) for f in glob.glob(dst + '/[0-9]*.webp')) // 1024, 'KB')
