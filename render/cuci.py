"""Ricuce la zona dei cassetti rifatta (hdn{A}c) sul finale (hdn{A}) con un bordo sfumato, poi corregge la tinta. uso: cuci.py o|v"""
import sys,json,cv2,numpy as np,os,glob
A=sys.argv[1]; bx=json.load(open(f'hdn{A}c/box.json')); os.makedirs(f'hdn{A}s',exist_ok=True)
for f in sorted(glob.glob(f'hdn{A}/p*.png')):
    I=cv2.imread(f).astype(np.float32); k=str(int(f[-8:-4])); g=f'hdn{A}c/p{f[-8:-4]}.png'
    if k in bx and os.path.exists(g):
        r=cv2.imread(g).astype(np.float32); h,w=r.shape[:2]; x0,y0,x1,y1=bx[k]; H,W=I.shape[:2]
        S=[(dx,dy) for dx in (-1,0,1) for dy in (-1,0,1) if 0<=x0+dx<=W-w and 0<=y0+dy<=H-h]     # arrotondamento del ritaglio: si prende lo scarto che combacia sul bordo
        e=lambda d:np.abs(I[y0+d[1]:y0+d[1]+h,x0+d[0]:x0+d[0]+w][:10]-r[:10]).mean(); d=min(S,key=e); x,y=x0+d[0],y0+d[1]
        m=np.ones((h+2,w+2),np.uint8); m[0]=m[-1]=m[:,0]=m[:,-1]=0
        if y+h>=H-1: m[-1]=1
        if x+w>=W-1: m[:,-1]=1
        if x<=1: m[:,0]=1
        m=np.clip(cv2.distanceTransform(m,cv2.DIST_L2,5)[1:-1,1:-1]/10,0,1)[...,None]; I[y:y+h,x:x+w]=I[y:y+h,x:x+w]*(1-m)+r*m; print(k,d,round(float(e(d)),2),(w,h))
    cv2.imwrite(f'hdn{A}s/{os.path.basename(f)}',I.round().astype(np.uint8))
os.system(f'{sys.executable} tinta.py hdn{A}s hdn{A}2')
