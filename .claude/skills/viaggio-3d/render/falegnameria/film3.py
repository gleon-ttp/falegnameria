"""film.py con i mobili nuovi (mobili.py) e l'inquadratura finale più larga. uso: film3.py o|v dettagli|film|fermi [...]"""
import sys
_b=open('base.py').read().replace('from scena import *','from scena import *\nfrom mobili import armadio,comodino,essenza,LIB')
_f=open('film.py').read(); exec(_f[:_f.index("if mode=='prova'")].replace("exec(open('base.py').read())","exec(_b)"))
_v=quadro; sm=lambda t:(lambda t:t*t*t*(t*(6*t-15)+10))(min(1,max(0,t)))
NUOVA={'o':((.62,.42,1.38),(.74,WY,1.34),26),'v':((.0,.10,1.40),(.0,WY,.70),24)}[A]; X0,X1=57.2,68.   # la camera fa un passo indietro mentre le lettere tornano
def quadro(i):
    p,q,f,*r=_v(i); w=sm((i-X0)/(X1-X0)); P1,Q1,F1=NUOVA; return p*(1-w)+np.array(P1)*w,np.array(q)*(1-w)+np.array(Q1)*w,f*(1-w)+F1*w,*r
def guarda(p,q,f,fuoco=None,fs=8,ex=None):
    cam.location=p; cam.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=f; cam.data.dof.use_dof=True; cam.data.dof.focus_distance=fuoco or (Vector(q)-Vector(p)).length; cam.data.dof.aperture_fstop=fs
    if ex is not None: sc.view_settings.exposure=ex
FA=WY-.62-.026   # piano delle ante
# nome: posizione, mira, lente, diaframma, luce di taglio (posizione, energia), esposizione
DET={'arm':[('maniglia',(-.26,FA-.50,.90),(-.60,FA,1.09),31,9,((-1.9,FA-.40,1.7),26),.45),('interno',(.20,FA-.98,1.34),(.64,FA+.04,.66),34,11,((.55,FA-1.5,2.1),16),.80),('venatura',(-1.16,FA-.27,1.36),(-.66,FA,1.10),36,9,((.2,FA-.30,1.9),24),.42)],
     'com':[('cassetto',(.60,WY-1.13,.80),(.13,WY-.52,.47),50,11,((-1.2,WY-1.1,1.2),14),.62),('gambe',(-.52,WY-1.15,.34),(-.11,WY-.47,.19),50,10,((1.1,WY-1.0,.9),12),.62),('venatura',(-.40,WY-.86,.74),(-.06,WY-.44,.55),48,9,((.9,WY-.55,.85),12),.50)]}
_tl=bpy.data.lights.new('taglio_d','AREA'); _tl.shape='RECTANGLE'; _tl.size=.35; _tl.size_y=1.1; _tl.color=(1,.95,.88); _to=bpy.data.objects.new('taglio_d',_tl); sc.collection.objects.link(_to); _to.visible_camera=False; _to.hide_render=True
def dettaglio(k,n):
    d=[x for x in DET[k] if x[0]==n][0]; guarda(*d[1:4],None,d[4],d[6]); _to.hide_render=False; _to.location=d[5][0]; _tl.energy=d[5][1]; _to.rotation_euler=(Vector(d[2])-_to.location).to_track_quat('-Z','Y').to_euler()
def intero(k):
    _to.hide_render=True; imposta(NA+NB-1)
    if k=='com': guarda(*(((.60,2.75,1.02),(.36,WY-.3,.47),36) if A=='o' else ((.42,2.55,1.0),(.02,WY-.3,.30),36)),1.95,4)
if __name__=='__main__':
    if mode=='prova':       # prova.. dettaglio|totale legno larghezza campioni
        k,n,w,W1,spp=sys.argv[3],sys.argv[4],sys.argv[5],int(sys.argv[6]),int(sys.argv[7]); essenza(w); pezzo(k); intero(k)
        if n=='totale': render(sc,W1,int(W1*Hp/W),spp)
        else: render(sc,W1,W1,spp); dettaglio(k,n)
        c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; fai(f'pr_{A}_{k}_{n}_{w}.png')
    if mode=='film':
        os.makedirs(P+'hdn'+A,exist_ok=True); render(sc,W,Hp,int(sys.argv[3])); c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.05
        for x in sorted([*range(5000,5700,50),*range(5700,5900,25),*range(5900,7301,50)],key=lambda x:(x%100!=0,x)):
            n=f'hdn{A}/p{x:04d}.png'
            if not os.path.exists(P+n): imposta(x/100); fai(n)
    if mode in('fermi','dettagli'):       # legni come argomento
        os.makedirs(P+'fn',exist_ok=True); fz=mode=='fermi'; render(sc,*((2400,1350) if A=='o' else (1200,2400)) if fz else (1800,1800),int(sys.argv[3])); c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.04
        for w in sys.argv[4:]:
            essenza(w)
            for k in ('arm','com'):
                pezzo(k); intero(k)
                for d in ([None] if fz else [x[0] for x in DET[k]]):
                    n=f'fn/{A}_{k}_{w}.png' if fz else f'fn/{k}_{d}_{w}.png'
                    if os.path.exists(P+n): continue
                    if d: dettaglio(k,d)
                    fai(n)
    if mode=='cassetti':     # rifà solo la zona dei cassetti: escono quando le ante sono aperte, non prima
        d=f'hdn{A}c/'; os.makedirs(P+d,exist_ok=True); render(sc,W,Hp,int(sys.argv[3])); c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.05
        from bpy_extras.object_utils import world_to_camera_view as wc
        CS=sorted([o for o in bpy.data.objects if o.name.startswith('cassetto') and o.parent and o.parent.name=='armadio'],key=lambda o:o.location.z); assert len(CS)==2 and abs(CS[1].location.y+.158)<.002,[(o.name,tuple(o.location)) for o in CS]
        bx=json.load(open(d+'box.json')) if os.path.exists(d+'box.json') else {}
        for x in [int(a) for a in sys.argv[4:]] or sorted([*range(5000,5700,50),*range(5700,5900,25),*range(5900,7301,50)]):
            imposta(x/100); an=quadro(x/100)[8]; u=sm((x/100-65.5)/(72.6-65.5)); print(x,round(math.degrees(an),1),round(u,3),flush=True)
            if u>.9995: continue
            CS[0].location.y=.012+.06*(1-u); CS[1].location.y=.012+.06*(1-u)-.17*u; bpy.context.view_layer.update()
            v=[wc(sc,cam,Vector((X,Y,Z))) for X in (-.02,1.18) for Y in (FA-.62,FA+.1) for Z in (-.0,.72)]; r=sc.render
            q=[max(0,min(a.x for a in v)-.012),max(0,min(a.y for a in v)-.012),min(1,max(a.x for a in v)+.012),min(1,max(a.y for a in v)+.012)]
            r.use_border=r.use_crop_to_border=True; r.border_min_x,r.border_min_y,r.border_max_x,r.border_max_y=q; bx[str(x)]=[round(q[0]*W),round((1-q[3])*Hp),round(q[2]*W),round((1-q[1])*Hp)]
            if not os.path.exists(P+d+f'p{x:04d}.png'): fai(d+f'p{x:04d}.png')
            json.dump(bx,open(d+'box.json','w'))
