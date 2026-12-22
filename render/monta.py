"""Fotogrammi PNG -> WebP per lo scorrimento da computer, uno ogni mezzo passo. uso: monta.py <cartella png> <cartella sito> <qualita>"""
import sys, glob, os, cv2
from concurrent.futures import ThreadPoolExecutor
src, dst, q = sys.argv[1], sys.argv[2], int(sys.argv[3]); os.makedirs(dst, exist_ok=True)
F = [f for f in sorted(glob.glob(src + '/p*.png')) if int(f[-8:-4]) % 50 == 0]
def scrivi(a): cv2.imwrite(f'{dst}/{a[0]:03d}.webp', cv2.imread(a[1]), [cv2.IMWRITE_WEBP_QUALITY, q if a[0] < len(F) * .68 else q + 8])
with ThreadPoolExecutor(3) as e: list(e.map(scrivi, enumerate(F)))
print(len(F), 'fotogrammi', sum(os.path.getsize(f) for f in glob.glob(dst + '/[0-9]*.webp')) // 1024, 'KB')
