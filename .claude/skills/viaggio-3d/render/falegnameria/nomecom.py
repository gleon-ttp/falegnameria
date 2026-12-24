"""Il nome in piedi sul comodino. uso: nomecom.py o|v fermo | foto <spp> <legni> | dettagli <spp> <legni> | prova"""
import sys; z0=sys.argv; MD=z0[2]; NM='Ballico'
_s=open('lettere.py').read(); sys.argv=[z0[0],z0[1],NM,'fermo']; _a,_b2=_s.split("render(sc,RW,RH,SPP)",1); exec(_a)
LC=.455; GC=LC/LARG; GIU=min(c0[2]+V[:,2].min() for _,c0,V in LE)*GC; FC=np.array([-.005,WY-.47+.17,.5806-GIU])
def poggia():
    for o,c0,V in LE: o.location=FC+c0*GC; o.scale=(GC,)*3; o.rotation_euler=(0,0,0)
def scena_(w):
    essenza(w); pezzo('com'); intero('com'); poggia()
    for o in bpy.data.collections['sopra'].objects: o.hide_render=True
if MD=='fermo':
    exec("render(sc,RW,RH,SPP)"+_b2.split("GR=(1")[0]); mie=[l[0] for l in LE]
    exec("def riquadro"+_b2.split("def riquadro")[1].split("if FERMO")[0])
    render(sc,RW,RH,96); c.max_bounces=3; c.use_light_tree=False; sc.render.image_settings.color_mode='RGBA'; sc.render.resolution_percentage=260 if A=='v' else 160
    intero('com'); poggia(); cam.data.dof.use_dof=False; sc.view_settings.exposure=.45; bpy.context.view_layer.update(); M=cam.matrix_world
    for o,l in rig: o.location=M@Vector((l[0],l[2]*.9,-l[1]+.35)); o.rotation_euler=(M@Vector((0,0,-1.9))-o.location).to_track_quat('-Z','Y').to_euler(); o.data.energy*=.62
    for o in sc.objects:
        if o.type=='MESH' and o not in mie: o.hide_render=True
    for o in mie: o.hide_render=False
    q=riquadro(.012); sc.render.use_crop_to_border=True; json.dump(q,open(P+f'nomec_{A}.json','w')); fai(f'nomec_{A}.png'); print(q)
else:
    PR=MD=='prova'; sp=8 if PR else int(z0[3]); os.makedirs(P+'fn3',exist_ok=True)
    for w in (['rovere'] if PR else z0[4:]):
        scena_(w)
        if MD!='dettagli':
            for o,_,_ in LE: o.visible_camera=PR
            render(sc,*((2400,1350) if A=='o' else (1200,2400)),sp); sc.render.resolution_percentage=40 if PR else 100
            c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.04; n=f'pr_c{A}.png' if PR else f'fn3/{A}_com_{w}.png'
            if PR or not os.path.exists(P+n): fai(n)
        if MD=='dettagli' or PR and A=='o':
            for o,_,_ in LE: o.visible_camera=True
            render(sc,1800,1800,sp); sc.render.resolution_percentage=40 if PR else 100; c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.04
            for d in ('cassetto','venatura'):
                n=f'pr_{d}.png' if PR else f'fn3/com_{d}_{w}.png'
                if PR or not os.path.exists(P+n): dettaglio('com',d); fai(n)
