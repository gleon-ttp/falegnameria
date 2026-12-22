"Fotogrammi PNG -> WebP del sito, con un fotogramma intermedio stimato tra ogni coppia. uso: monta.py <cartella png> <cartella sito> <qualita>"
import sys,glob,os
from concurrent.futures import ThreadPoolExecutor
import cv2,numpy as np
src,dst,q=sys.argv[1],sys.argv[2],int(sys.argv[3]); os.makedirs(dst,exist_ok=True)
F=sorted(f for f in glob.glob(src+'/[0-9]*.png')); I=[cv2.imread(f) for f in F]; h,w=I[0].shape[:2]; yy,xx=np.mgrid[0:h,0:w].astype(np.float32)
def flusso(a,b):
    d=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); d.setFinestScale(1); return d.calc(cv2.cvtColor(a,6),cv2.cvtColor(b,6),None)
def mezzo(a,b):
    f,g=flusso(a,b),flusso(b,a)
    A=cv2.remap(a,xx-.5*f[...,0],yy-.5*f[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE); B=cv2.remap(b,xx-.5*g[...,0],yy-.5*g[...,1],cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    # dove le due stime non concordano (bordi che si scoprono) prevale quella con flusso coerente
    ca=np.abs(f+cv2.remap(g,xx+f[...,0],yy+f[...,1],1)).sum(2); cb=np.abs(g+cv2.remap(f,xx+g[...,0],yy+g[...,1],1)).sum(2)
    dentro=lambda k: cv2.erode(((xx-.5*k[...,0]>=0)&(xx-.5*k[...,0]<=w-1)&(yy-.5*k[...,1]>=0)&(yy-.5*k[...,1]<=h-1)).astype(np.float32),np.ones((5,5)))
    # vicino al bordo il flusso dell'immagine che perde pixel e' inaffidabile: si usa quella che li contiene ancora
    da,db=dentro(f),dentro(g); wa=(np.exp(-cv2.GaussianBlur(ca,(0,0),3)/4)+1e-3)*(da+1e-6); wb=(np.exp(-cv2.GaussianBlur(cb,(0,0),3)/4)+1e-3)*(db+1e-6); t=(wa/(wa+wb))[...,None]; return np.clip(A*t+B*(1-t),0,255).astype(np.uint8)
def scrivi(k):
    im=I[k//2] if k%2==0 else mezzo(I[k//2],I[k//2+1]); cv2.imwrite(f'{dst}/{k:03d}.webp',im,[cv2.IMWRITE_WEBP_QUALITY,q if k<100 else 70])
with ThreadPoolExecutor(3) as e: list(e.map(scrivi,range(2*len(I)-1)))
print(2*len(I)-1,'fotogrammi',sum(os.path.getsize(f) for f in glob.glob(dst+'/[0-9]*.webp'))//1024,'KB')
