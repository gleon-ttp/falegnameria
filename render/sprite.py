"""Nome posato (nome_o/v.png) -> immagini per il sito, con l'ombra a parte. uso: sprite.py <public/film> <src/nome.json>"""
import cv2,json,sys,numpy as np
D={}
for A,W in (('o',1920),('v',1080)):
    exec('def corr(b):'+open('spot.py').read().split('def corr(b):')[1].split('def finale')[0]) if A=='o' else None
    L=cv2.imread(f'nome_{A}.png',-1).astype(np.float32); q=json.load(open(f'nome_{A}.json')); h,w=L.shape[:2]; P=int(h*.30); fx,fy=(q[2]-q[0])/w,(q[3]-q[1])/h; L=cv2.copyMakeBorder(L,P,P,P,P,cv2.BORDER_CONSTANT); D[A]=[q[0]-P*fx,q[1]-P*fy,q[2]+P*fx,q[3]+P*fy]; a=L[...,3]/255; h,w=a.shape; k=1/(fx*W)
    d=W*(.006 if A=='o' else .008)*k; o=cv2.warpAffine(a,np.float32([[1,0,d*1.3],[0,1,d]]),(w,h)); o=cv2.GaussianBlur(o,(0,0),d)*.34*(1-a); o[np.where((a>.5).any(1))[0].max()-2:]=0      # l'ombra sta sulla parete, non sul mobile
    cv2.imwrite(f'{sys.argv[1]}/nome-{A}.webp',np.dstack([corr(L[...,:3]),L[...,3:]]).clip(0,255).round().astype(np.uint8),[64,92]); cv2.imwrite(f'{sys.argv[1]}/nome-{A}-ombra.webp',np.dstack([np.zeros((h,w,3)),o*255]).round().astype(np.uint8),[64,80])
    p=cv2.copyMakeBorder(cv2.resize(cv2.imread(f'porte_{A}.png',-1)[...,3],(L.shape[1]-2*P,L.shape[0]-2*P)),P,P,P,P,cv2.BORDER_REPLICATE); p[:P]=0      # sagoma delle ante aperte, che passano davanti
    cv2.imwrite(f'{sys.argv[1]}/nome-{A}-porte.webp',np.dstack([p*0,p*0,p*0,p]),[64,85])
json.dump(D,open(sys.argv[2],'w'))
