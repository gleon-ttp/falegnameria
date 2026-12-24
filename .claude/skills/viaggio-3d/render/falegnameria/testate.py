"Testate delle tavole piallate: anelli, pori e raggi midollari calcolati dalla sezione vera di ogni tavola, colori presi dalle foto dei legni"
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G,map_coordinates
SP,AL=.26,2.3; h,w=4096,464; mpp=AL/h
C={'rovere':(1.,.8),'noce':(.55,.5),'frassino':(1.,.9),'ciliegio':(.12,.35),'moro':(.9,.6)}   # porosita dell'anello, raggi
def fai(nome,seme,cx,cy):
    r=np.random.default_rng(seme); por,rag=C[nome]
    base=np.asarray(Image.open(f'tex/w_{nome}.png').resize((256,256))).astype(np.float32).reshape(-1,3)/255; lo,mi,hi=[np.percentile(base,p,0) for p in (6,45,92)]
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); X=xx*mpp-SP/2-cx; Y=yy*mpp-AL/2-cy
    n=lambda s,a: (lambda q:a*q/q.std())(G(r.standard_normal((h//8+1,w//8+1)),s))
    up=lambda q: map_coordinates(q,[yy/8,xx/8],order=1)
    d=np.hypot(X,Y)+up(n(26,.007)+n(9,.0009)); th=np.arctan2(Y,X)
    # anelli di larghezza variabile
    bordi=np.cumsum(np.clip(r.normal(.0115,.0038,900),.004,.024)); k=np.searchsorted(bordi,d); b0=np.r_[0,bordi][k]; f=(d-b0)/(np.r_[bordi,bordi[-1]+1][k]-b0)
    tono_an=r.normal(0,.085,1100)[k]
    pri=np.exp(-f/.16)                              # legno primaverile, poroso
    t=.52+.30*f**1.5-.30*pri*(.35+.65*por)+tono_an
    pori=G((r.random((h,w))<(.10*pri*por+.012)).astype(np.float32),1.25)*5.2; t-=np.clip(pori,0,1)*(.16+.34*por)
    a=(th*d.mean()/mpp/3.2); ra=np.interp(a.ravel(),np.arange(-9000,9000),G(r.standard_normal(18000),.7)).reshape(h,w); t+=rag*.085*np.clip(ra,-1.2,2.2)
    t+=r.normal(0,.022,(h,w))+up(n(30,.04)); t=np.clip(t,0,1)[...,None]
    col=np.where(t<.5,lo*.62+(mi*.90-lo*.62)*t*2,mi*.90+(hi*.97-mi*.90)*(t-.5)*2)
    Image.fromarray((np.clip(col,0,1)*255).astype('uint8')).save(f'tex/t_{seme}.png')
if __name__=='__main__':
    import json; [fai(*v) for v in json.load(open('tavole.json'))]
