"""Nome posato -> immagini per il sito. nome_* sull'armadio (ombra sulla parete a parte, ante davanti), nomec_* sul comodino (l'ombra è già nella foto).
uso: sprite.py <public/film> <src/nome.json>"""
import cv2,json,sys,numpy as np
D={}; exec('def corr(b):'+open('spot3.py' if __import__('os').path.exists('spot3.py') else 'spot.py').read().split('def corr(b):')[1].split('def finale')[0]); O=sys.argv[1]
def scrivi(n,bgr,a,q): cv2.imwrite(f'{O}/nome-{n}.webp',np.dstack([bgr,a]).clip(0,255).round().astype(np.uint8),[64,q])
for A,W in (('o',1920),('v',1080)):
    for s,com in (('nome_',0),('nomec_',1)):
        L=cv2.imread(f'{s}{A}.png',-1).astype(np.float32); q=json.load(open(f'{s}{A}.json')); h,w=L.shape[:2]; P=int(h*.30); fx,fy=(q[2]-q[0])/w,(q[3]-q[1])/h; n='c'+A if com else A
        L=cv2.copyMakeBorder(L,P,P,P,P,cv2.BORDER_CONSTANT); D[n]=[q[0]-P*fx,q[1]-P*fy,q[2]+P*fx,q[3]+P*fy]; a=L[...,3]/255; h,w=a.shape; k=1/(fx*W); scrivi(n,corr(L[...,:3]),L[...,3],92)
        if com:
            for x in ('ombra','porte'): scrivi(f'{n}-{x}',np.zeros((8,8,3)),np.zeros((8,8)),80)
            continue
        d=W*(.006 if A=='o' else .008)*k; o=cv2.warpAffine(a,np.float32([[1,0,d*1.3],[0,1,d]]),(w,h)); o=cv2.GaussianBlur(o,(0,0),d)*.34*(1-a); o[np.where((a>.5).any(1))[0].max()-2:]=0      # l'ombra sta sulla parete, non sul mobile
        scrivi(n+'-ombra',np.zeros((h,w,3)),o*255,80)
        p=cv2.copyMakeBorder(cv2.resize(cv2.imread(f'porte_{A}.png',-1)[...,3],(w-2*P,h-2*P)),P,P,P,P,cv2.BORDER_REPLICATE); p[:P]=0      # sagoma delle ante aperte, che passano davanti
        scrivi(n+'-porte',np.zeros((h,w,3)),p,85)
json.dump(D,open(sys.argv[2],'w'))
