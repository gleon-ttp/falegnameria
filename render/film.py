import sys,json
A=sys.argv[1]; mode=sys.argv[2]     # o=orizzontale v=verticale ; prova|film
exec(open('base.py').read())
from scipy.interpolate import PchipInterpolator as PI
c=sc.cycles; c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2
# modificatori applicati una volta sola: meno lavoro per fotogramma
dg=bpy.context.evaluated_depsgraph_get()
for o in [o for o in sc.objects if o.type=='MESH' and o.modifiers]:
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg); o.modifiers.clear(); o.data=me
#   u   posizione            mira               lente fuoco gap  ang  esp f
KO=[(0,(2.6,-10.7,2.15),(-.85,-5.6,1.25),40,5.0,0,0,.15,2.8),
(.20,(1.0,-9.5,1.7),(-.12,-5.8,1.33),38,3.7,0,0,.15,2.8),
(.36,(.06,-7.55,1.39),(0,-5.9,1.36),35,1.6,.0,0,.1,2.8),
(.44,(0,-7.15,1.38),(0,-5.5,1.36),31,1.25,.14,.012,.1,2.8),
(.56,(0,-6.35,1.38),(0,-4,1.36),26,1.3,.62,.04,.1,2.8),
(.72,(0,-3.6,1.38),(0,0,1.33),22,2.6,.80,.02,.15,2.8),
(.86,(.08,-.9,1.37),(.12,3,1.28),22,4.5,.86,.01,.7,3.5),
(1,(.55,.62,1.35),(.75,WY,1.2),25,4.0,.86,0,.85,5.6)]
KV=[(0,(2.3,-12.9,2.3),(.42,-5.8,2.05),38,7.0,0,0,.15,2.8),
(.20,(.9,-10.6,1.8),(.08,-5.8,1.62),36,4.8,0,0,.15,2.8),
(.36,(.05,-7.8,1.4),(0,-5.9,1.38),33,1.8,0,0,.1,2.8),
(.44,(0,-7.2,1.38),(0,-5.5,1.36),30,1.3,.14,.012,.1,2.8),
(.56,(0,-6.35,1.38),(0,-4,1.36),25,1.3,.62,.04,.1,2.8),
(.72,(0,-3.6,1.38),(0,0,1.33),22,2.6,.80,.02,.15,2.8),
(.86,(.02,-.9,1.37),(.02,3,1.1),21,4.5,.86,.01,.7,3.5),
(1,(.0,.15,1.38),(.0,WY,.52),20,4.4,.86,0,.85,5.6)]
K=KO if A=='o' else KV
tab=np.array([[*k[1],*k[2],*k[3:]] for k in K]); I=PI([k[0] for k in K],tab)
W,Hp=(1600,900) if A=='o' else (900,1800)
NA,NB=60,14
def quadro(i):
    u=min(1,i/(NA-1)); d=max(0,(i-NA+1)/NB); d=d*d*(3-2*d); v=I(u); p=v[:3].copy(); 
    if d>0: p[1]+=.16*d
    return p,v[3:6],v[6],v[7],v[8],v[9],v[10],v[11],1.62*d
def imposta(i):
    p,q,f,fo,g,an,ex,fs,ante=quadro(i); ap(g,an); cam.location=p; cam.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler(); cam.data.lens=f; cam.data.dof.focus_distance=fo; cam.data.dof.aperture_fstop=fs; sc.view_settings.exposure=ex
    for j,x in enumerate(pe): x.rotation_euler.z=-ante*(1 if j%2==0 else -1)*(1-.03*j)*(j>1)   # si apre solo la metà destra: a sinistra si legge la venatura delle ante
    bpy.data.collections['stanza'].hide_render=False
def fai(nome):
    sc.render.filepath=P+nome; t=time.time(); bpy.ops.render.render(write_still=True); print(nome,round(time.time()-t,1),flush=True)
os.makedirs(P+'hd'+A,exist_ok=True)
if mode=='prova':
    render(sc,W//4,Hp//4,4); c.use_light_tree=False
    render(sc,W,Hp,12); c.use_light_tree=False
    for i in ((0,) if A=="v" else (0,20,28,42)): imposta(i); fai(f'hd{A}/p_{i:03d}.png')
elif mode in ('film','tempi'):
    # posizioni lungo il viaggio, in centesimi: più fitte dove si passa tra le tavole e tutto si muove in fretta
    pos=[x for x in range(0,7301,25) if x%50==0 or 2600<=x<=5200]
    if mode=='tempi': pos=[7300]
    spp=int(sys.argv[3]) if len(sys.argv)>3 else 12
    render(sc,W,Hp,spp); c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.05
    # prima una passata rada su tutto il viaggio, poi si infittisce: se si ferma, quel che c'è è già usabile
    for x in sorted(pos,key=lambda x:(x%100!=0,x%50!=0,x)):
        n=f"hd{A}/{'t' if mode=='tempi' else 'p'}{x:04d}.png"
        if not os.path.exists(P+n): imposta(x/100); fai(n)
elif mode=='fermi':
    render(sc,W,Hp,40); c.use_light_tree=False
    for w in ('rovere','noce','frassino','ciliegio','moro'):
        m.node_tree.nodes['foto'].image=img(f'tex/w_{w}.png')
        for k in ('arm','com'):
            pezzo(k); imposta(NA+NB-1)
            if k=='com':
                go_=((.60,2.75,1.02),(.36,WY-.3,.47),36) if A=='o' else ((.42,2.55,1.0),(.02,WY-.3,.30),36)
                cam.location=go_[0]; cam.rotation_euler=(Vector(go_[1])-Vector(go_[0])).to_track_quat('-Z','Y').to_euler(); cam.data.lens=go_[2]; cam.data.dof.focus_distance=1.95; cam.data.dof.aperture_fstop=4
            n=f'hd{A}/{k}_{w}.png'
            if not os.path.exists(P+n): fai(n)
