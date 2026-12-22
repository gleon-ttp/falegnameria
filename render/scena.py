import bpy,numpy as np,math,random,os
from mathutils import Vector
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
Image.MAX_IMAGE_PIXELS=None
P=os.path.dirname(os.path.abspath(__file__))+'/'
AX=1.35; R=1.2; Y0=-6.0; Y1=-.12          # tronco lungo Y, asse ad altezza AX
WY=5.2                                     # parete di fondo della stanza
def img(f,col=True):
    i=bpy.data.images.load(P+f,check_existing=True); i.colorspace_settings.name='sRGB' if col else 'Non-Color'; return i
def mat(name):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; return m,n,n.nodes['Principled BSDF']
def tex(n,f,col=True,uv=None):
    t=n.nodes.new('ShaderNodeTexImage'); t.image=img(f,col); t.interpolation='Linear'
    if uv: n.links.new(uv,t.inputs['Vector'])
    return t
def scale(n,sx,sy,rot=0):
    u=n.nodes.new('ShaderNodeTexCoord'); m=n.nodes.new('ShaderNodeMapping'); m.inputs['Scale'].default_value=(sx,sy,1); m.inputs['Rotation'].default_value=(0,0,rot); n.links.new(u.outputs['UV'],m.inputs['Vector']); return m.outputs['Vector']
def pbr(name,diff,rough=None,nor=None,s=(1,1),rot=0,tint=None,rk=None,spec=.5,ns=1,gain=1,sat=1):
    m,n,b=mat(name); uv=scale(n,*s,rot); t=tex(n,diff,True,uv); out=t.outputs['Color']
    h=n.nodes.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; h.inputs['Value'].default_value=gain; n.links.new(out,h.inputs['Color']); out=h.outputs['Color']
    if tint:
        x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; x.inputs[7].default_value=(*tint,1); n.links.new(out,x.inputs[6]); out=x.outputs[2]
    n.links.new(out,b.inputs['Base Color'])
    if rough: n.links.new(tex(n,rough,False,uv).outputs['Color'],b.inputs['Roughness'])
    if rk is not None: b.inputs['Roughness'].default_value=rk
    if nor:
        k=n.nodes.new('ShaderNodeNormalMap'); k.inputs['Strength'].default_value=ns; n.links.new(tex(n,nor,False,uv).outputs['Color'],k.inputs['Color']); n.links.new(k.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Specular IOR Level'].default_value=spec; return m
def flat(name,c,r=.5,metal=0,em=None):
    m,n,b=mat(name); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=metal
    if em: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=em
    return m
def griglia(name,X,Y,Z,U,V,m,coll,flip=False):
    a,b=X.shape; idx=np.arange(a*b).reshape(a,b); q=np.stack([idx[:-1,:-1],idx[1:,:-1],idx[1:,1:],idx[:-1,1:]],-1).reshape(-1,4)
    if flip: q=q[:,::-1]
    me=bpy.data.meshes.new(name); me.vertices.add(a*b); me.vertices.foreach_set('co',np.stack([X,Y,Z],-1).astype(np.float32).ravel())
    me.loops.add(q.size); me.loops.foreach_set('vertex_index',q.ravel().astype(np.int32)); me.polygons.add(len(q)); me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype=np.int32))
    me.update(calc_edges=True); uv=me.uv_layers.new(name='UV'); uv.data.foreach_set('uv',np.stack([U,V],-1).reshape(-1,2)[q.ravel()].astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(q),bool)); me.materials.append(m); o=bpy.data.objects.new(name,me); coll.objects.link(o); return o
def pulisci():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene

def tronco(sc):
    rng=np.random.default_rng(4); W=2906/937
    pts=np.array([(480,10),(555,8),(610,40),(690,75),(760,110),(815,150),(845,215),(880,290),(880,355),(903,365),(910,440),(918,510),(905,590),(880,660),(845,730),(805,785),(745,830),(690,880),(610,925),(540,935),(480,945),(430,948),(350,930),(270,890),(200,850),(140,800),(100,745),(75,695),(45,640),(30,580),(22,550),(10,470),(10,420),(30,350),(50,290),(75,220),(110,180),(165,120),(200,90),(260,55),(310,20),(380,15),(430,20)],float)
    c=np.array([431.,460.]); d=pts-c; an=np.arctan2(-d[:,1],d[:,0]); ra=np.hypot(d[:,0],d[:,1]); o=np.argsort(an); an,ra=an[o],ra[o]
    ra=ra-10; tt=np.linspace(-np.pi,np.pi,2049)[:-1]; rt=np.interp(tt,np.r_[an-2*np.pi,an,an+2*np.pi],np.r_[ra,ra,ra]); rt=gaussian_filter(rt,14,mode='wrap')
    for g,q in ((22,2.2),(6,1.3),(2.2,.6)): z_=gaussian_filter(rng.standard_normal(2048),g,mode='wrap'); rt+=q*z_/z_.std()
    Rp=lambda t: np.interp((t+np.pi)%(2*np.pi)-np.pi,np.r_[tt,np.pi],np.r_[rt,rt[0]])
    K=R/470.                                    # metri per pixel anteprima
    H=np.asarray(Image.open(P+'tex/disco_h.png')).astype(np.float32)/255; ih,iw=H.shape
    # la spaccatura segue la crepa vera della foto: scostamento x in funzione di y (px anteprima, y verso l'alto)
    cy=np.array([-490,-240,-100,0,100,160,220,440]); cx=np.array([19,16,12,0,2,-1,-3,1]); crepa=lambda y: np.interp(y,cy,cx)
    face,n,b=mat('disco'); t=tex(n,'tex/disco_col.png'); n.links.new(t.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.85; b.inputs['Specular IOR Level'].default_value=.08
    bark=pbr('corteccia','tex/bark_brown_02_diff.jpg','tex/bark_brown_02_rough.jpg','tex/bark_brown_02_nor_gl.jpg',ns=.8,gain=.62,sat=.55,tint=(1,.80,.62),spec=.2)
    # interno spaccato: fibra di rovere grezzo, piu scura verso il cuore
    fib,n,b=mat('fibra'); uv=scale(n,1,1); t=tex(n,'tex/w_rovere.png',True,uv); g=n.nodes.new('ShaderNodeVertexColor'); g.layer_name='tono'
    x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs[0].default_value=1; n.links.new(t.outputs['Color'],x.inputs[6]); n.links.new(g.outputs['Color'],x.inputs[7]); n.links.new(x.outputs[2],b.inputs['Base Color'])
    bm=n.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.7; bm.inputs['Distance'].default_value=.007; n.links.new(t.outputs['Color'],bm.inputs['Height']); n.links.new(bm.outputs['Normal'],b.inputs['Normal']); b.inputs['Roughness'].default_value=.58; b.inputs['Specular IOR Level'].default_value=.4
    BD=np.asarray(Image.open(P+'tex/bark_brown_02_disp.jpg').convert('F'))/255.; BD=gaussian_filter(BD,4)
    def bdisp(u,v): return map_coordinates(BD,[((1-v)%1)*BD.shape[0],(u%1)*BD.shape[1]],order=1,mode='wrap')
    # rumore di strappo, allungato lungo la fibra
    def strappo(ny,nz):
        s=np.zeros((ny,nz),np.float32)
        for (a,bz,w) in [(70,260,1.),(26,190,.55),(9,150,.24),(3.2,110,.13),(1.1,60,.075)]:
            q=gaussian_filter(rng.standard_normal((ny,nz)).astype(np.float32),(a,bz),mode='nearest'); s+=w*q/q.std()
        return s
    NY,NZ=900,1500; S=strappo(NY,NZ)*.0125; S*=np.clip((np.linspace(0,1,NZ))*14,0,1)[None]  # sul taglio combacia con la foto
    ys=np.linspace(-1.13*R,1.13*R,NY)
    parti=[]
    for lato in (1,-1):
        co=bpy.data.collections.new('meta%+d'%lato); sc.collection.children.link(co); e=bpy.data.objects.new('perno%+d'%lato,None); sc.collection.objects.link(e); e.location=(0,Y1,AX)
        NT,NR=1150,620; rr=np.linspace(0,1,NR)**.9
        t=np.linspace(-np.pi/2,np.pi/2,NT) if lato>0 else np.linspace(np.pi/2,3*np.pi/2,NT)
        TT,RR=np.meshgrid(t,rr,indexing='ij'); Rm=Rp(TT)*RR
        px=Rm*np.cos(TT); py=Rm*np.sin(TT); peso=np.exp(-np.abs(px)/26); X=px+crepa(py)*peso
        h=map_coordinates(H,[(c[1]-py)*W,(c[0]+X)*W],order=1); inv=np.clip((1-RR)*14,0,1)
        h=1-(1-h)*(1-np.exp(-np.abs(px)/9)); Y=Y0+.06*(1-h)+.02*(1-inv)+.012*np.sin(TT*3+RR*4)
        U=((c[0]+X)*W)/iw; V=1-((c[1]-py)*W)/ih
        parti.append(griglia('faccia',X*K,Y-Y1,py*K,U,V,face,co,flip=lato>0 and False))
        # corteccia
        zz=np.linspace(0,1,1300); T2,Z2=np.meshgrid(np.linspace(t[0],t[-1],1500),zz,indexing='ij'); arc=T2*R/1.885; al=Z2*(Y1-Y0)/1.885
        D=bdisp(arc,al); bordo=np.clip(Z2*40,0,1)**.5; RB=Rp(T2)*K+(.012+.10*D+.02*np.sin(T2*5+Z2*7))*(.35+.65*bordo)
        cre=np.exp(-np.abs(np.cos(T2)*3))*0
        parti.append(griglia('corteccia',RB*np.cos(T2)+crepa(RB*np.sin(T2)/K)*K*np.exp(-np.abs(RB*np.cos(T2)/K)/26),Y0-Y1+Z2*(Y1-Y0)+.03*(1-bordo),RB*np.sin(T2),arc,al,bark,co))
        # orlo tra legno e corteccia
        s=np.linspace(0,1,6); T3,S3=np.meshgrid(np.linspace(t[0],t[-1],1500),s,indexing='ij'); Ra=Rp(T3)*K; Rb=RB[:,0][:,None]; Rr=Ra*(1-S3)+Rb*S3
        parti.append(griglia('orlo',Rr*np.cos(T3),Y0-Y1+.05+.02*np.sin(S3*3)+0*T3-.045*S3,Rr*np.sin(T3),arc[:,:1]+0*S3,S3*.05,bark,co))
        # superficie interna
        YS,ZS=np.meshgrid(ys,np.linspace(0,1,NZ),indexing='ij'); lim=np.clip(YS,-Rp(np.array(-np.pi/2))*K-.02,Rp(np.array(np.pi/2))*K+.02)
        ox=crepa(lim/K)*K+S
        o=griglia('interno',ox,Y0-Y1+.006*(1-np.clip(ZS*60,0,1))+ZS*(Y1-Y0),lim,ZS*(Y1-Y0)/2.3,lim/2.3+(.1 if lato>0 else .43),fib,co)
        k=np.clip(np.abs(lim)/R,0,1); tono=(.62+.5*k**.8)*(1+.0*S); rg=np.stack([tono,tono*(.93+.07*k),tono*(.86+.14*k),np.ones_like(tono)],-1).reshape(-1,4)
        ca=o.data.color_attributes.new('tono','FLOAT_COLOR','POINT'); ca.data.foreach_set('color',rg.astype(np.float32).ravel()); parti.append(o)
        for p in co.objects: p.parent=e
    return bpy.data.objects['perno+1'],bpy.data.objects['perno-1']

# ---------- tavole piallate ----------
def assi(sc):
    "blocco di tavole finite: quattro a destra e quattro a sinistra del passaggio"
    import json; T=json.load(open(P+'tavole.json')); c=bpy.data.collections.new('assi'); sc.collection.children.link(c); SP,AL=.26,2.3; out=[]; Lg=Y1-Y0
    for i,(nome,seme,_,_) in enumerate(T):
        lato=-1 if i<4 else 1; n=(3-i) if i<4 else i-4
        m=legno(nome,2.3); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.18; b.inputs['Coat Roughness'].default_value=.22
        t,nt,bb=mat('testata'); im=tex(nt,f'tex/t_{seme}.png'); nt.links.new(im.outputs['Color'],bb.inputs['Base Color']); bb.inputs['Roughness'].default_value=.5; bb.inputs['Coat Weight'].default_value=.10; bb.inputs['Coat Roughness'].default_value=.3
        bw=nt.nodes.new('ShaderNodeRGBToBW'); bm=nt.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.12; bm.inputs['Distance'].default_value=.001; nt.links.new(im.outputs['Color'],bw.inputs[0]); nt.links.new(bw.outputs[0],bm.inputs['Height']); nt.links.new(bm.outputs['Normal'],bb.inputs['Normal'])
        e=bpy.data.objects.new('perno_asse',None); c.objects.link(e); e.location=(0,Y1,AX)
        o=tavola(c,m,lato*(n+.5)*SP,-Lg/2+(.0,.035,.012,.05)[n]*.5,0,SP-.003,Lg,AL,1,.010,e,4); me=o.data; me.materials.append(t)
        for p in me.polygons:
            if p.normal.y<-.9:
                p.material_index=1
                for li in p.loop_indices: v=me.vertices[me.loops[li].vertex_index].co; me.uv_layers[0].data[li].uv=(v.x/SP+.5,v.z/AL+.5)
        out.append((e,lato,n))
    nero=flat('ferro',(.012,.011,.010),.45,.6)
    for y in (Y0+.9,-1.2): tavola(c,nero,0,y,.1,2.6,.22,.2-.002)
    return out

# ---------- mobili ----------
random.seed(3)
def legno(nome,scale_=1.45):
    m,n,b=mat('legno'); uv=scale(n,1/scale_,1/scale_); t=tex(n,f'tex/w_{nome}.png',True,uv); t.name='foto'; n.links.new(t.outputs['Color'],b.inputs['Base Color'])
    r=n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.5; r.inputs['To Max'].default_value=.34; bw=n.nodes.new('ShaderNodeRGBToBW'); n.links.new(t.outputs['Color'],bw.inputs[0]); n.links.new(bw.outputs[0],r.inputs['Value']); n.links.new(r.outputs[0],b.inputs['Roughness'])
    bm=n.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.22; bm.inputs['Distance'].default_value=.0015; n.links.new(bw.outputs[0],bm.inputs['Height']); n.links.new(bm.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=.12; b.inputs['Coat Roughness'].default_value=.28; b.inputs['Specular IOR Level'].default_value=.45; return m
def tavola(coll,m,x,y,z,sx,sy,sz,fibra=None,bev=.002,parent=None,seg=3):
    "scatola con spigoli smussati, x/y/z = centro; fibra = asse della venatura"
    v=[(a*sx/2,b*sy/2,c*sz/2) for a in(-1,1) for b in(-1,1) for c in(-1,1)]; f=[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
    me=bpy.data.meshes.new('t'); me.from_pydata(v,[],f); uv=me.uv_layers.new(name='UV'); fb=fibra if fibra is not None else int(np.argmax([sx,sy,sz])); ou,ov=random.random()*4,random.random()*4
    for p in me.polygons:
        na=int(np.argmax([abs(q) for q in p.normal])); al=[i for i in range(3) if i!=na]; gu=fb if fb in al else al[0]; gv=[i for i in al if i!=gu][0]
        for li in p.loop_indices:
            co=me.vertices[me.loops[li].vertex_index].co; uv.data[li].uv=(co[gu]+ou,co[gv]+ov+na*.37)
    me.materials.append(m); o=bpy.data.objects.new('t',me); coll.objects.link(o); o.location=(x,y,z)
    b=o.modifiers.new('b','BEVEL'); b.width=min(bev,min(sx,sy,sz)*.45); b.segments=seg; b.limit_method='NONE'; b.harden_normals=True; me.polygons.foreach_set('use_smooth',[True]*6)
    if parent: o.parent=parent
    return o
def cil(coll,m,p0,p1,r0,r1,parent=None,n=32):
    p0,p1=Vector(p0),Vector(p1); bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r0,radius2=r1,depth=(p1-p0).length); o=bpy.context.object
    for c in o.users_collection: c.objects.unlink(o)
    coll.objects.link(o); o.location=(p0+p1)/2; o.rotation_mode='QUATERNION'; o.rotation_quaternion=(p1-p0).to_track_quat('Z','Y'); o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth=len(p.vertices)==4
    b=o.modifiers.new('b','BEVEL'); b.width=min(r0,r1)*.25; b.segments=3; b.limit_method='ANGLE'
    # uv lungo l'asse
    uv=o.data.uv_layers.active
    for l in o.data.loops: co=o.data.vertices[l.vertex_index].co; uv.data[l.index].uv=(co.z,math.atan2(co.y,co.x)*r0)
    if parent: o.parent=parent
    return o
def anta(coll,m,w,h,perno,verso,ottone,ry,maniglia=True):
    "anta a telaio con pannello rientrato; perno sullo spigolo cerniera"
    s=.085; t=.024; g=lambda x,z,sx,sz,fb,sy=t,yy=0,bv=.0025: tavola(coll,m,x*verso,yy,z,sx,sy,sz,fb,bv,perno)
    g(s/2,h/2,s,h,2); g(w-s/2,h/2,s,h,2)
    for z in (s/2,h-s/2): g(w/2,z,w-2*s,s,0)
    g(w/2,h/2,w-2*s+.004,h-2*s+.004,2,.010,.004,.0008)
    if maniglia:
        x=(w-s*.5)*verso
        for z in (ry-.13,ry+.13): cil(coll,ottone,(x,-t/2,z),(x,-t/2-.032,z),.005,.005,perno,20)
        cil(coll,ottone,(x,-t/2-.034,ry-.17),(x,-t/2-.034,ry+.17),.0065,.0065,perno,24)
def armadio(sc,m,m2,ottone):
    c=bpy.data.collections.new('armadio'); sc.collection.children.link(c); root=bpy.data.objects.new('armadio',None); c.objects.link(root); root.location=(0,WY-.62,0)
    L,Hh,D=2.2,2.36,.6; s=.026; T=lambda *a,**k: tavola(c,k.pop('m',m),*a,parent=root,**k)
    for x in (-L/2+s/2,L/2-s/2): T(x,D/2,Hh/2,s,D,Hh)
    T(0,D/2-.004,Hh-.02,L+.05,D+.03,.04,bev=.004); T(0,D/2+.03,.045,L-.04,D-.08,.09); T(0,D/2,.10,L-2*s,D,s)
    T(0,D-.008,Hh/2,L-.04,.012,Hh-.1,fibra=2)
    for x in (0,-.5*L/2,.5*L/2)[:1]: T(x,D/2+.01,Hh/2+.03,s,D-.03,Hh-.17)
    z0=.115; zt=Hh-.042; w=(L-.006)/4
    # ripiani a destra e sinistra
    for lx in (-1,1):
        for z in ((.50,.86,1.22,1.58,1.94) if lx<0 else (.34,.57,1.94)): T(lx*(L/4),D/2+.02,z,L/2-1.6*s,D-.05,.022)
    for z in (.225,.455): 
        T(L/4,.035,z,L/2-1.6*s-.006,.02,.205,fibra=0); cil(c,ottone,(L/4-.09,.012,z),(L/4+.09,.012,z),.0055,.0055,root)
    cil(c,ottone,(.03,D/2,1.84),(L/2-.03,D/2,1.84),.012,.012,root)
    perni=[]
    for i,(x,v) in enumerate([(-L/2,1),(0,-1),(0,1),(L/2,-1)]):
        p=bpy.data.objects.new(f'perno_anta{i}',None); c.objects.link(p); p.parent=root; p.location=(x+v*.002,-.014,z0); anta(c,m,w-.003,zt-z0,p,v,ottone,1.0); perni.append(p)
    # luce interna calda
    for x in (-L/4,L/4):
        l=bpy.data.lights.new('led','AREA'); l.shape='RECTANGLE'; l.size=L/2-.12; l.size_y=.02; l.energy=6; l.color=(1,.93,.82); o=bpy.data.objects.new('led',l); c.objects.link(o); o.parent=root; o.location=(x,.05,Hh-.06); o.rotation_euler=(math.radians(-18),0,0)
    lino=[flat('lino%d'%i,q,.95) for i,q in enumerate([(.72,.67,.58),(.42,.44,.42),(.80,.77,.72),(.10,.14,.22),(.45,.30,.20)])]
    for q in lino:
        n=q.node_tree; b=n.nodes['Principled BSDF']; b.inputs['Sheen Weight'].default_value=.35; no=n.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=900; bm=n.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.35; bm.inputs['Distance'].default_value=.001; n.links.new(no.outputs[0],bm.inputs['Height']); n.links.new(bm.outputs[0],b.inputs['Normal'])
    def pila(x,z,k,w=.34,d=.32,q0=0):
        for i in range(k):
            h=random.uniform(.028,.042); o=tavola(c,lino[(q0+i)%5] if random.random()<.45 else lino[q0],x+random.uniform(-.008,.008),.28+random.uniform(-.01,.01),z+h/2,w*random.uniform(.95,1.03),d,h,bev=h*.46,parent=root,seg=5)
            u=o.modifiers.new('s','SUBSURF'); u.subdivision_type='SIMPLE'; u.levels=u.render_levels=4; tx=bpy.data.textures.get('piega') or bpy.data.textures.new('piega','CLOUDS'); tx.noise_scale=.11; dd=o.modifiers.new('d','DISPLACE'); dd.texture=tx; dd.strength=.012; dd.texture_coords='GLOBAL'; z+=h*.96
    pila(-L/4-.24,.511,5,q0=0); pila(-L/4+.2,.511,3,q0=2); pila(-L/4-.22,.871,4,q0=1); pila(-L/4+.22,.871,6,q0=2); pila(-L/4+.22,1.231,3,q0=3); pila(-L/4-.2,1.591,3,q0=2); pila(L/4-.2,1.951,3,q0=0); pila(-L/4-.22,.113,4,q0=2); pila(-L/4+.22,.113,3,q0=0)
    # abiti appesi: teli con pieghe
    for i in range(9):
        x=.16+i*.093+random.uniform(-.012,.012); lung=random.choice([.78,.9,1.02]); q=lino[[2,0,3,1,2,4,0,3,2][i]]
        u=np.linspace(0,2*np.pi,150); v=np.linspace(0,1,70); U,V=np.meshgrid(u,v,indexing='ij'); f=random.random()*6
        sp=np.clip(V/.13,0,1)**.6; larg=(.05+.165*sp)*(1+.10*V); spes=(.012+.022*sp)*(1+.35*V)
        amp=.010*V**1.1; X=x+np.sin(U)*spes+amp*(np.sin(U*7+f)+.6*np.sin(U*12+f*2)); Yy=.30+np.cos(U)*larg; Z=1.80-.02-V*lung+.03*(1-sp)*0-.075*(np.abs(np.cos(U))*sp*np.exp(-V*6))
        o=griglia('abito',X,Yy,Z,U/3,V*lung,q,c); o.parent=root
        cil(c,ottone,(x,.30,1.852),(x,.30,1.765),.0022,.0022,root,10)
    return root,perni
def comodino(sc,m,ottone):
    c=bpy.data.collections.new('comodino'); sc.collection.children.link(c); root=bpy.data.objects.new('comodino',None); c.objects.link(root); root.location=(0,WY-.47,0)
    L,D,z0,Hh=.54,.42,.20,.58; s=.022; T=lambda *a,**k: tavola(c,m,*a,parent=root,**k)
    T(0,D/2,Hh-s/2,L,D,s,fibra=0,bev=.004); T(0,D/2,z0+s/2,L,D,s,fibra=0,bev=.004)
    for x in (-1,1): T(x*(L/2-s/2),D/2,(z0+Hh)/2,s,D,Hh-z0-2*s,fibra=2)
    T(0,D-.01,(z0+Hh)/2,L-2*s,.01,Hh-z0-2*s,fibra=0); T(0,D/2,(z0+Hh)/2,L-2*s,D-.02,.018,fibra=0)
    hc=(Hh-z0-2*s-.018)/2
    for z in (z0+s+hc/2,Hh-s-hc/2):
        T(0,.022,z,L-2*s-.005,.02,hc-.005,fibra=0); cil(c,ottone,(0,.012,z),(0,-.010,z),.0045,.0045,root,20); cil(c,ottone,(0,-.010,z),(0,-.022,z),.012,.0135,root)
    for x in (-1,1):
        for y in (.055,D-.055): cil(c,m,(x*(L/2-.03),y+(.03 if y>.2 else -.03),0),(x*(L/2-.065),y,z0),.011,.019,root)
    return root,Hh
def modello(sc,nome,loc,rz=0,s=1,coll=None):
    prima=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{P}mod/{nome}/m.gltf'); nuovi=[o for o in bpy.data.objects if o not in prima]
    e=bpy.data.objects.new(nome,None); (coll or sc.collection).objects.link(e)
    for o in nuovi:
        for c in o.users_collection: c.objects.unlink(o)
        (coll or sc.collection).objects.link(o)
        if o.parent is None: o.parent=e
    e.location=loc; e.rotation_euler=(0,0,rz); e.scale=(s,)*3; return e

def stanza(sc):
    c=bpy.data.collections.new('stanza'); sc.collection.children.link(c)
    muro=pbr('muro','tex/white_plaster_02_diff.jpg',None,'tex/white_plaster_02_nor_gl.jpg',s=(.5,.5),gain=1,sat=.35,rk=.92,ns=.45,spec=.2)
    n=muro.node_tree; hs=[k for k in n.nodes if k.type=='HUE_SAT'][0]; b=n.nodes['Principled BSDF']; x=n.nodes.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[0].default_value=.80; x.inputs[7].default_value=(.80,.74,.65,1); n.links.new(hs.outputs[0],x.inputs[6]); n.links.new(x.outputs[2],b.inputs['Base Color'])
    pav=pbr('pav','tex/laminate_floor_02_diff.jpg','tex/laminate_floor_02_rough.jpg','tex/laminate_floor_02_nor_gl.jpg',s=(.42,.42),rot=math.pi/2,ns=.6,tint=(1.0,.90,.78),gain=1.0,sat=1.05)
    bianco=flat('bianco',(.80,.78,.74),.45); nero=flat('nero',(.004,.004,.004),1)
    A,B=-2.9,3.1; Hh=2.85; t=.3; Q=lambda m,x0,x1,y0,y1,z0,z1,**k: tavola(c,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,bev=.002,**k)
    Q(pav,A-.4,B+.4,-.3,WY+.4,-.1,0,fibra=0); Q(muro,A-.4,B+.4,WY,WY+t,0,Hh,fibra=0); Q(muro,B,B+t,-.1,WY,0,Hh,fibra=1); Q(bianco,A-.4,B+.4,-.1,WY+.3,Hh,Hh+.2)
    # due finestre a tutta altezza a sinistra
    F=[(.7,1.9),(2.75,3.95)]; y=-.1
    for a,d in F: Q(muro,A-t,A,y,a,0,Hh,fibra=1); Q(muro,A-t,A,a,d,2.5,Hh,fibra=1); Q(muro,A-t,A,a,d,0,.12,fibra=1); y=d
    Q(muro,A-t,A,y,WY,0,Hh,fibra=1)
    for a,d in F:
        m=(a+d)/2; xx=A-.2
        for yy,w in ((a+.03,.06),(m,.09),(d-.03,.06)): Q(bianco,xx-.03,xx+.03,yy-w/2,yy+w/2,.12,2.5)
        for z in (.15,1.0,2.47): Q(bianco,xx-.028,xx+.028,a,d,z-.03,z+.03)
        Q(bianco,A-t,A+.03,a-.03,d+.03,.10,.13)
    Q(bianco,A,B,WY-.016,WY,0,.10); Q(bianco,B-.016,B,0,WY,0,.10); Q(bianco,A,A+.016,F[0][1],F[1][0],0,.10); Q(bianco,A,A+.016,F[1][1],WY,0,.10)
    # parete dietro di noi, forata dove finisce il tronco, e studio buio attorno al tronco
    k=.98; Q(nero,-15,-k,-.12,-.1,-.1,9); Q(nero,k,15,-.12,-.1,-.1,9); Q(nero,-k,k,-.12,-.1,AX+k,9); Q(nero,-k,k,-.12,-.1,-.1,AX-k)
    for a in ((-15.1,-15,-22,-.12,-1,9),(15,15.1,-22,-.12,-1,9),(-15,15,-22,-.12,8.9,9),(-15,15,-22.1,-22,-1,9)): Q(nero,*a)
    terra=flat('terra',(.006,.005,.0045),.33); Q(terra,-15,15,-22,-.12,-.1,-.0)
    # tenda di lino
    ten,n,b=mat('tenda'); b.inputs['Base Color'].default_value=(.86,.82,.75,1); b.inputs['Roughness'].default_value=.9; b.inputs['Transmission Weight'].default_value=0; tr=n.nodes.new('ShaderNodeBsdfTranslucent'); tr.inputs[0].default_value=(.85,.80,.70,1); mx=n.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=.5; ou=n.nodes['Material Output']; n.links.new(b.outputs[0],mx.inputs[1]); n.links.new(tr.outputs[0],mx.inputs[2]); n.links.new(mx.outputs[0],ou.inputs[0])
    for a,d in ((.42,.80),(1.83,2.2),(2.46,2.86),(3.86,4.25)):
        u=np.linspace(0,1,260); v=np.linspace(0,1,50); U,V=np.meshgrid(u,v,indexing='ij'); f=a*9
        griglia('tenda',A+.10+(.026+.012*V)*np.sin(U*2*np.pi*6+f+.5*np.sin(V*3+f))+.012*np.sin(U*31),a+(d-a)*U,2.62-V*2.60,U,V,ten,c)
    cil(c,flat('asta',(.03,.028,.025),.4,1),(A+.10,.3,2.64),(A+.10,4.4,2.64),.011,.011)
    # luce: cielo e sole
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; n=w.node_tree; bg=n.nodes['Background']; bg.inputs[0].default_value=(.62,.78,1,1); bg.inputs[1].default_value=2.2
    s=bpy.data.lights.new('sole','SUN'); s.energy=16; s.angle=math.radians(.9); s.color=(1,.86,.70); o=bpy.data.objects.new('sole',s); c.objects.link(o); o.rotation_euler=Vector((1,.62,-.56)).to_track_quat('-Z','Y').to_euler()
    for a,d in F:
        l=bpy.data.lights.new('fin','AREA'); l.shape='RECTANGLE'; l.size=2.3; l.size_y=d-a; l.energy=150; l.color=(.86,.93,1); o=bpy.data.objects.new('fin',l); c.objects.link(o); o.location=(A-.32,(a+d)/2,1.3); o.rotation_euler=(0,math.radians(-90),0); o.visible_camera=False
    return c
def arredo(sc):
    c=bpy.data.collections.new('arredo'); sc.collection.children.link(c); M=lambda n,l,r=0,s=1: modello(sc,n,l,r,s,c)
    M('modern_arm_chair_01',(-2.05,WY-1.15,0),math.radians(38)); M('potted_plant_04',(1.62,WY-.5,0),.4,4.0)
    d=bpy.data.collections.new('sopra'); sc.collection.children.link(d); M2=lambda n,l,r=0,s=1: modello(sc,n,l,r,s,d); y=WY-.47
    M2('ceramic_vase_03',(-.17,y+.24,.58),.3,.8); M2('book_encyclopedia_set_01',(-.03,y+.22,.58),math.radians(4),.62)
    for e in list(c.objects)+list(d.objects):
        if e.type=='EMPTY' and e.parent is None:
            bpy.context.view_layer.update(); bb=[k.matrix_world@Vector(v) for k in e.children_recursive if k.type=='MESH' for v in k.bound_box]; print(e.name,[tuple(round(f(v[i] for v in bb),2) for i in range(3)) for f in (min,max)])
def studio(sc):
    def L(n,loc,dir,sz,e,col):
        l=bpy.data.lights.new(n,'AREA'); l.shape='RECTANGLE'; l.size,l.size_y=sz; l.energy=e; l.color=col; o=bpy.data.objects.new(n,l); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(dir)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
    return {'radente':L('radente',(-4.2,-6.9,3.6),(0,-6,1.35),(1.2,2.6),420,(1,.86,.70)),'taglio':L('taglio',(3.6,-3.2,3.9),(.6,-4,1.6),(3.6,1.0),520,(.80,.89,1)),'dentro':L('dentro',(0,-3,3.5),(0,-3,0),(.7,5.2),150,(1,.93,.85)),'fronte':L('fronte',(1.5,-11,3.0),(0,-6,1.3),(2.4,2.4),190,(1,.92,.84))}
def render(sc,w,h,spp=40):
    sc.render.engine='CYCLES'; c=sc.cycles; c.device='CPU'; c.samples=spp; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.diffuse_bounces=4; c.glossy_bounces=3; c.transmission_bounces=2; c.sample_clamp_indirect=6; c.caustics_reflective=c.caustics_refractive=False; c.blur_glossy=1
    sc.render.use_persistent_data=True; sc.render.resolution_x,sc.render.resolution_y=w,h; sc.render.threads_mode='AUTO'; sc.render.image_settings.file_format='PNG'
    sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'
def camera(sc):
    k=bpy.data.cameras.new('cam'); o=bpy.data.objects.new('cam',k); sc.collection.objects.link(o); sc.camera=o; k.sensor_width=36; k.sensor_fit='AUTO'; k.dof.use_dof=True; k.clip_start=.01; return o
