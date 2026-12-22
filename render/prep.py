import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G
a=np.asarray(Image.open('tex/disco.jpg').convert('RGB')).astype(np.float32)/255
l=a@np.array([.35,.5,.15],np.float32)
big=G(l,170); n=l/(big+.06); loc=np.sqrt(G((n-G(n,90))**2,120))+.12
n=np.clip(.5+(n-G(n,90))/loc*.24,0,1)
n=np.clip((n-.12)/.8,0,1)
h,w=l.shape; yy,xx=np.mgrid[0:h,0:w]; k=w/937
r=np.hypot(xx-431*k,yy-460*k)/(460*k)
xs=[0,.18,.42,.68,1.]
heart=np.array([[.05,.028,.018],[.21,.115,.066],[.47,.285,.165],[.70,.48,.30],[.88,.69,.48]])
sap=np.array([[.06,.036,.024],[.28,.175,.11],[.62,.44,.29],[.82,.65,.47],[.95,.83,.66]])
m=np.clip((r-.62)/.22,0,1); m=(m*m*(3-2*m))[...,None]
col=np.stack([np.interp(n,xs,heart[:,c]) for c in range(3)],-1)*(1-m)+np.stack([np.interp(n,xs,sap[:,c]) for c in range(3)],-1)*m
ch=a/(l[...,None]+.05); ch=np.stack([G(ch[...,c],12) for c in range(3)],-1); ch/=ch.mean((0,1)); col*=np.clip(ch,.6,1.5)**.05
col*=(.86+.28*np.clip(G(l,60)/G(l,400),.4,1.6)-.0)[...,None]
q=np.clip((.30-G(n,5))/.22,0,1); cr=G(q*q*(3-2*q),2); col*=(1-.8*cr)[...,None]
Image.fromarray((np.clip(col,0,1)*255).astype('uint8')).save('tex/disco_col.png')
hh=np.clip(1-(.17*(1-G(n,1.6))+.83*cr),0,1); Image.fromarray((hh*255).astype('uint8')).save('tex/disco_h.png')
T={'rovere':('oak_veneer_01',90,(178,150,100),1.3),'noce':('walnut_veneer',90,(98,74,55),1.8),'frassino':('ash_veneer',0,(214,199,171),1.25),'ciliegio':('cherry_veneer',0,(160,102,72),2.2),'moro':('black_oak_veneer',0,(58,48,42),2.1)}
for k,(s,rot,mean,g) in T.items():
    im=Image.open(f'tex/{s}_diff.jpg').convert('RGB')
    if rot: im=im.rotate(90,expand=True)
    b=np.asarray(im).astype(np.float32)/255+1e-3; l=b@np.array([.3,.6,.1],np.float32); c=b/l[...,None]; c/=c.mean((0,1)); t=np.array(mean,np.float32)/255
    o=t*((l/l.mean())**g)[...,None]*c**.8; o*=t.mean()/o.mean(); Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(f'tex/w_{k}.png',compress_level=1)
