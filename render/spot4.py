"""Il viaggio con le tre lavorazioni tra le tavole. uso: spot.py o|v <png film> <uscita.mp4> [scala] [crf]"""
import sys,cv2,glob,subprocess,numpy as np
from functools import lru_cache
from concurrent.futures import ThreadPoolExecutor
A,src,dst=sys.argv[1:4]; SC=float(sys.argv[4]) if len(sys.argv)>4 else 1; crf=sys.argv[5] if len(sys.argv)>5 else '20'
W,H=(1920,1080) if A=='o' else (1080,2160); W,H=int(W*SC)//2*2,int(H*SC)//2*2
C='/tmp/claude-0/s/462887754625/scratchpad/clip/'
def rd(f,m=1):
    a=cv2.imread(f,m); return cv2.resize(a,(W,H),interpolation=cv2.INTER_AREA if a.shape[1]>=W else cv2.INTER_CUBIC)
F={int(f[-8:-4]):f for f in glob.glob(src+'/p*.png')}; K=sorted(F)
FN={int(f[-8:-4]):f for f in glob.glob('niente/p*.png')}; KN=sorted(FN); im=lru_cache(24)(lambda k: rd(F[k])); imn=lru_cache(24)(lambda k: rd(FN[k])); mk=lru_cache(40)(lambda p: rd(f'mk4{A}/m{p:04d}.png',-1)[...,3].astype(np.float32)/255)   # FN: finale con i mobili nuovi
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
FL,PR=1280,2
@lru_cache(12)
def flusso(ch,a,b):
    r=FL/W; g=lambda k:cv2.resize(cv2.cvtColor(im(k) if ch=='f' else imn(k) if ch=='N' else clipq(ch,k),6),None,fx=r,fy=r,interpolation=3); d=cv2.DISOpticalFlow_create(PR)
    su=lambda f:cv2.resize(f,(W,H),interpolation=1)/r; return su(d.calc(g(a),g(b),None)),su(d.calc(g(b),g(a),None))   # il movimento si stima in piccolo: a piena misura i salti sono troppo lunghi
def mezzo(ch,a,b,t):
    I,J=(im(a),im(b)) if ch=='f' else (imn(a),imn(b)) if ch=='N' else (clipq(ch,a),clipq(ch,b))
    t=float(t)
    if t<.02:return I
    if t>.98:return J
    f,g=flusso(ch,a,b); s=lambda I,k,s:cv2.remap(I,xx-s*k[...,0],yy-s*k[...,1],1,borderMode=1)
    return cv2.addWeighted(s(I,f,t),1-t,s(J,g,1-t),t,0)
def film(x):
    def da(ch,K):
        j=int(np.argmin(np.abs(np.array(K)-x*100)))
        if abs(K[j]-x*100)<=.51: return (im if ch=='f' else imn)(K[j])          # fotogramma vero, niente da stimare
        i=int(np.clip(np.searchsorted(K,x*100+1e-6,'right')-1,0,len(K)-2)); return mezzo(ch,K[i],K[i+1],(x*100-K[i])/(K[i+1]-K[i]))
    if x<=50 or not KN: return da('f',K)
    if x>=52.5: return da('N',KN)
    t=(x-50)/2.5; t=t*t*(3-2*t); return cv2.addWeighted(da('f',K),1-t,da('N',KN),t,0)     # lo scambio avviene dietro le lettere che esplodono
# riprese: cartella, primo fotogramma, velocità (fotogrammi sorgente per fotogramma video), centro del taglio, guadagno BGR, zoom iniziale/finale
CL=[('lama',8,1.0,(.5,.56),1,(.93,1.02,1.07),1.12),('leviga',4,.62,(.52,.60),1.06,(.97,1.02,1.07),1.05),('finitura',14,.8,(.46,.55),1,(.90,1.0,1.10),1.14)] if A=='o' else \
   [('vlama',6,1.0,(.57,.56),1.55,(.93,1.02,1.07),1.18),('vleviga',4,.62,(.53,.36),1.45,(.92,1.02,1.08),1.08),('vfinitura',6,.8,(.555,.55),1,(.90,1.0,1.10),1.14)]
def anonima(a):
    "via l'etichetta della marca dalla levigatrice"
    h,w=a.shape[:2]; Y,X0,X1=int(h*.24),int(w*.12),int(w*.66); r=a[:Y,X0:X1]; q=cv2.cvtColor(r,cv2.COLOR_BGR2HSV); m=((q[...,2]>95)&(q[...,1]<95)).astype(np.uint8)
    m=cv2.dilate(m,np.ones((17,17),np.uint8)); k=8; p=cv2.inpaint(cv2.resize(r,None,fx=1/k,fy=1/k,interpolation=3),cv2.resize(m,(r.shape[1]//k if r.shape[1]%k==0 else int(round(r.shape[1]/k)),int(round(r.shape[0]/k))),interpolation=0),6,cv2.INPAINT_TELEA)
    p=cv2.resize(p,(r.shape[1],r.shape[0]),interpolation=2); m=cv2.GaussianBlur(m.astype(np.float32),(0,0),5)[...,None]; b=a.copy(); b[:Y,X0:X1]=(r*(1-m)+p*m).astype(np.uint8); return b
@lru_cache(24)
def clipq(n,k):
    a=cv2.imread(f'{C}'+('h_' if n in('lama','finitura') else 'q_')+f'{n}/{k:03d}.jpg'); a=anonima(a) if n=='leviga' else a; c=[c for c in CL if c[0]==n][0]; h,w=a.shape[:2]; cw=min(w,h*W/H)/c[4]; ch=cw*H/W
    x=np.clip(c[3][0]*w-cw/2,0,w-cw); y=np.clip(c[3][1]*h-ch/2,0,h-ch); return cv2.resize(a[int(y):int(y+ch),int(x):int(x+cw)],(W,H),interpolation=cv2.INTER_AREA if cw>W else 2)
def clip(j,q,Q):
    n,k0,v,_,_,g,e=CL[j]; q=float(q); z0,z1=1.0,1.16; k=k0+q*v; a=int(k); I=mezzo(n,a,a+1,k-a).astype(np.float32)*np.array(g,np.float32)*e
    I=255*(1-np.exp(-I/255*1.25))/(1-np.exp(-1.25)); I=128+(I-128)*1.08           # luci morbide e un filo di contrasto, come il resto del film
    u=q/Q; z=1/(1-.26*u*(.55+.45*u)); M=cv2.getRotationMatrix2D((W/2,H/2),0,z); I=cv2.warpAffine(I,M,(W,H),flags=1,borderMode=1); sf=(1-min(1,q/24))**1.5*W*(.006 if A=='o' else .011)
    if sf>.4: I=cv2.GaussianBlur(I,(0,0),sf)
    return trucioli(I,j,q,z)
rng=np.random.default_rng(5); TR=rng.random((230,8))
def trucioli(I,j,q,z):
    "segatura e schegge sollevate dalla lama: punti chiari e morbidi, con la scia del loro movimento"
    if j!=0: return I
    s=W/1600 if A=='o' else W/900*.85; ox,oy=(W*(.79-.0042*max(0,q-20)),H*(.5+.115*z)) if A=='o' else (W*(.5-.0*z),H*(.5+.055*z)); L=np.zeros((H,W),np.float32); G=L.copy()
    for r in TR:
        t=(q-2-r[0]*50)/60.
        if not 0<t<.5: continue
        a=np.pi*(.60+.55*r[1]**1.3); v=(350+1500*r[2]**1.6)*s; p=lambda t:(ox+np.cos(a)*v*t*(1-.7*t),oy-np.sin(a)*v*t*(1-.7*t)+1100*s*t*t)
        x0,y0=p(t);x1,y1=p(max(0,t-.011)); f=r[3]**4; g=max(1,int(round((2+7*f)*s))); D=G if r[4]>.72 else L
        cv2.line(D,(int(x0*8),int(y0*8)),(int(x1*8),int(y1*8)),float(.30+.55*r[5])*min(1,(.5-t)*6),g*(3 if D is G else 1),cv2.LINE_AA,3)
    L=cv2.GaussianBlur(L,(0,0),.9*s+.2)+.6*cv2.GaussianBlur(G,(0,0),4.5*s); P=cv2.GaussianBlur(L,(0,0),38*s)*1.5
    k=np.clip(L*.9+P*.45,0,.9)[...,None]; return I*(1-k)+np.array([150,190,214],np.float32)*k
def picc(I,k=8): return cv2.resize(I,(W//k,H//k),interpolation=3)
def componi(T,a,B,luce=1.,forza=1.):
    "tavole davanti e ripresa dietro: le tavole fanno ombra sulla ripresa, la ripresa fa luce sulle tavole"
    sa=picc(a); o=cv2.resize(cv2.GaussianBlur(sa,(0,0),W/8*.05),(W,H))[...,None]; B=B*(1-.60*o)*luce
    sb=picc(B)*(1-sa[...,None]); G=sum(p*cv2.GaussianBlur(sb,(0,0),W/8*r) for p,r in ((.55,.035),(.45,.13)))   # alone vicino al bordo e chiarore largo
    G=cv2.resize(G,(W,H)); L=G/255; Tl=T/255
    T=255*(1-(1-Tl*(1-.10*forza)*(1+1.5*forza*L))*(1-.22*forza*L*(.35+Tl)))                          # si somma alla venatura, non la copre
    return T*a[...,None]+B*(1-a[...,None])
PO=np.random.default_rng(11).random((150,8))
def davanti(I,j,q):
    "segatura e polvere che ci vengono incontro, davanti alle tavole: grosse, sfocate, con la scia"
    if j>1: return I
    s=W/1600 if A=='o' else W/900; ox,oy=W*.5,H*(.60 if A=='o' else .52); K1=np.zeros((H,W),np.float32); K2=np.zeros((H//4,W//4),np.float32)
    for r in PO[:150 if j==0 else 90]:
        t=(q-9-r[0]*(30 if j==0 else 34))/(26 if j==0 else 44)
        if not 0<t<1: continue
        an=2*np.pi*r[1]*(.5 if j==0 else 1)+(np.pi if j==0 else 0); R=(.04+.30*r[2])*W; f=lambda t:1/(1.04-t*(.55+.4*r[3])); X0,Y0=ox+(r[6]-.5)*W*.34,oy+(r[7]-.5)*H*(.30 if A=='o' else .16); p=lambda t:(X0+np.cos(an)*R*(f(t)-.9)*(1 if A=='o' else 1.2),Y0+np.sin(an)*R*(f(t)-.9)*(.7 if A=='o' else 1.5)+(120*t*t*s if j==0 else -40*t*s))
        g=(.7+4.6*r[4]**3)*f(t)*s*(1 if j==0 else .8); al=min(1,t*5,(1-t)*3.5)*(.30+.5*r[5])*(1 if j==0 else .55); (x0,y0),(x1,y1)=p(t),p(t-(.035 if j==0 else .012))
        if g>4*s: cv2.line(K2,(int(x0*2),int(y0*2)),(int(x1*2),int(y1*2)),float(al*.55),max(1,int(g/4*1.6)),cv2.LINE_AA,3)
        else: cv2.line(K1,(int(x0*8),int(y0*8)),(int(x1*8),int(y1*8)),float(al),max(1,int(round(g))),cv2.LINE_AA,3)
    k=cv2.GaussianBlur(K1,(0,0),.9*s+.3)+cv2.resize(cv2.GaussianBlur(K2,(0,0),1.6*s+.4),(W,H)); k=np.clip(k,0,.8)[...,None]
    return I*(1-k)+np.array([140,184,214] if j==0 else [196,212,224],np.float32)*k
OP,TE,CH=34,12,9; Q=OP+TE+CH
def tappa(j,i): return davanti(scena(j,i),j,i)
def scena(j,i):
    B=clip(j,i,Q)
    if i<OP: x=2000+100*i; return componi(film(x/100).astype(np.float32),mk(x),B,.55+.45*min(1,i/18))
    if i<OP+TE: return B
    # due metà del blocco si richiudono: entrano dai lati accelerando, con la scia
    u=(i-OP-TE+1)/CH; T=im(2000).astype(np.float32); a=np.zeros((H,W),np.float32); R=np.zeros_like(T); ns=18
    for s in range(ns):
        w=max(0,u-(s/ns)*.5/CH); d=int(round((1-w**1.7)*W/2)); h=W//2
        if d<h: R[:,:h-d]+=T[:,d:h]; a[:,:h-d]+=1; R[:,h+d:]+=T[:,h:W-d]; a[:,h+d:]+=1
    q=a>0; R[q]/=a[q][:,None]; return componi(R,a/ns,B,1-.25*u,.6)
def dolce(x0,x1,n,v0,v1):   # da x0 a x1 in n fotogrammi, velocità iniziale e finale date
    t=np.linspace(0,1,n+1); m0,m1=v0*n,v1*n; return ((2*t**3-3*t**2+1)*x0+(t**3-2*t**2+t)*m0+(-2*t**3+3*t**2)*x1+(t**3-t**2)*m1)
S=[('f',x) for x in dolce(0,20,58,0,.62)[:-1]]
for j in range(3): S+=[(j,i) for i in range(Q)]
from tempi import FINE,RITORNO,PASSO,VOLO
S+=[('n',i) for i in range(len(FINE))]
def corr(b):
    "tinta del noce, come tinta.py"
    x=cv2.cvtColor((b/255).astype(np.float32),cv2.COLOR_BGR2HSV); h=np.where(x[...,0]>180,x[...,0]-360,x[...,0]); d=np.clip(24-h,0,24)*np.clip((h+60)/25,0,1); f=np.clip(x[...,1]/.12,0,1)
    x[...,0]=(h+d*.85*f)%360; x[...,1]=np.clip(x[...,1]*(1+.028*d*f),0,1); return cv2.cvtColor(x,cv2.COLOR_HSV2BGR)*255
def finale(i):
    I=film(float(FINE[i])).astype(np.float32); L=cv2.imread(f"nh{A}/n{i:03d}.png",-1)
    if L is None or not L[...,3].any(): return I
    L=cv2.resize(L,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32); a=L[...,3]/255; s=np.clip((i-RITORNO-10)/(VOLO+PASSO*6-10),0,1)
    if s>.3:                                         # ombra morbida sulla parete quando il nome si avvicina al mobile
        d=W*.006 if A=='o' else W*.008; o=cv2.warpAffine(a,np.float32([[1,0,d*1.3],[0,1,d]]),(W,H)); o=cv2.GaussianBlur(o,(0,0),d*(2.6-1.6*s)); o[np.where((a>.5).any(1))[0].max()-1:]*=1-s; I*=(1-.34*((s-.3)/.7)*o*(1-a))[...,None]
    return I*(1-a[...,None])+corr(L[...,:3])*a[...,None]
def quadro(s): return np.clip(film(s[1]) if s[0]=='f' else finale(s[1]) if s[0]=='n' else tappa(*s),0,255).astype(np.uint8)
if __name__=='__main__':
    print(len(S),'fotogrammi',len(S)/60,'s'); cv2.setNumThreads(1)
    if dst.endswith('.jpg'):
        n=[int(x) for x in np.linspace(*map(int,sys.argv[6].split(',')))]; I=[quadro(S[i]) for i in n]; k=4 if A=='o' else 8; I+= [I[0]*0]*(-len(I)%k); cv2.imwrite(dst,cv2.vconcat([cv2.hconcat(I[i:i+k]) for i in range(0,len(I),k)])); sys.exit()
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','medium','-crf',crf,'-movflags','+faststart',dst],stdin=subprocess.PIPE)
    with ThreadPoolExecutor(4) as e:
        for k in range(0,len(S),16):
            for q in e.map(quadro,S[k:k+16]): p.stdin.write(q.tobytes())
    p.stdin.close(); assert p.wait()==0
