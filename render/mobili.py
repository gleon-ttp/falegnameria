"""Mobili da vicino: venatura 8K, testate, cornici con profilo, incastri a coda di rondine, ferramenta. Sostituisce armadio/comodino di scena.py"""
import bpy,math,random,numpy as np
from mathutils import Vector
import scena as S
from scena import mat,tex,scale,P,cil
SEME={'rovere':13,'noce':11,'frassino':10,'ciliegio':12,'moro':15}; HA=2.20; LIB={}
def _legno(nome,testa):
    m,n,b=mat('testa' if testa else 'legno8'); L=n.links.new
    if testa: uv=scale(n,1,1); t=tex(n,f'tex/t_{SEME[nome]}.png',True,uv)
    else: uv=scale(n,1/1.45,1/1.45); t=tex(n,f'tex/x_{nome}.png',True,uv)
    t.name='foto'; oi=n.nodes.new('ShaderNodeObjectInfo'); hs=n.nodes.new('ShaderNodeHueSaturation'); r=n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.88*(.8 if testa else 1); r.inputs['To Max'].default_value=1.10*(.8 if testa else 1); L(oi.outputs['Random'],r.inputs['Value']); L(r.outputs[0],hs.inputs['Value'])
    r2=n.nodes.new('ShaderNodeMapRange'); r2.inputs['To Min'].default_value=.494; r2.inputs['To Max'].default_value=.505; L(oi.outputs['Random'],r2.inputs['Value']); L(r2.outputs[0],hs.inputs['Hue']); L(t.outputs['Color'],hs.inputs['Color']); L(hs.outputs[0],b.inputs['Base Color'])
    bw=n.nodes.new('ShaderNodeRGBToBW'); L(t.outputs['Color'],bw.inputs[0]); q=n.nodes.new('ShaderNodeMapRange'); q.inputs['To Min'].default_value=.62; q.inputs['To Max'].default_value=.36; L(bw.outputs[0],q.inputs['Value']); L(q.outputs[0],b.inputs['Roughness'])
    # il poro è un solco vero, più un'onda larga appena percettibile: la luce radente non trova un piano perfetto
    bm=n.nodes.new('ShaderNodeBump'); bm.inputs['Strength'].default_value=.45; bm.inputs['Distance'].default_value=.0011; L(bw.outputs[0],bm.inputs['Height'])
    tc=n.nodes.new('ShaderNodeTexCoord'); nz=n.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=7; nz.inputs['Detail'].default_value=1; L(tc.outputs['Object'],nz.inputs['Vector']); b2=n.nodes.new('ShaderNodeBump'); b2.inputs['Strength'].default_value=.10; b2.inputs['Distance'].default_value=.004; L(nz.outputs[0],b2.inputs['Height']); L(b2.outputs['Normal'],bm.inputs['Normal']); L(bm.outputs['Normal'],b.inputs['Normal'])
    b.inputs['Coat Weight'].default_value=.10; b.inputs['Coat Roughness'].default_value=.33; b.inputs['Specular IOR Level'].default_value=.42; return m
def essenza(nome):
    "cambia legno a tutti i mobili"
    LIB['m'].node_tree.nodes['foto'].image=S.img(f'tex/x_{nome}.png'); LIB['t'].node_tree.nodes['foto'].image=S.img(f'tex/t_{SEME[nome]}.png')
def ottone():
    m,n,b=mat('ottone8'); b.inputs['Base Color'].default_value=(.62,.42,.18,1); b.inputs['Metallic'].default_value=1; tc=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(900,900,14); nz=n.nodes.new('ShaderNodeTexNoise'); nz.inputs['Detail'].default_value=2
    n.links.new(tc.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],nz.inputs['Vector']); r=n.nodes.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=.20; r.inputs['To Max'].default_value=.38; n.links.new(nz.outputs[0],r.inputs['Value']); n.links.new(r.outputs[0],b.inputs['Roughness']); return m
def _posto(c,me,parent,loc=(0,0,0),bev=0,seg=3):
    o=bpy.data.objects.new('p',me); c.objects.link(o); o.location=loc; o.parent=parent
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'; b.harden_normals=True
    return o
def T(c,x,y,z,sx,sy,sz,fibra=None,bev=.0016,parent=None,seg=3):
    "asse con le testate vere alle estremità"
    o=S.tavola(c,LIB['m'],x,y,z,sx,sy,sz,fibra,bev,parent,seg); me=o.data; me.materials.append(LIB['t']); fb=fibra if fibra is not None else int(np.argmax([sx,sy,sz])); al=[i for i in range(3) if i!=fb]; u0,v0=random.random(),random.random()
    if (sx,sy,sz)[al[0]]>(sx,sy,sz)[al[1]]: al=al[::-1]
    for p in me.polygons:
        if abs(p.normal[fb])>.9:
            p.material_index=1
            for li in p.loop_indices: q=me.vertices[me.loops[li].vertex_index].co; me.uv_layers[0].data[li].uv=(q[al[0]]/.26+u0,q[al[1]]/2.3+v0)
    return o
def prisma(c,parent,quad,x0,x1,fibra,m):
    "quadrilatero nel piano y-z estruso in x"
    v=[(x,*q) for x in (x0,x1) for q in quad]; f=[(0,1,2,3),(7,6,5,4)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)]; me=bpy.data.meshes.new('i'); me.from_pydata(v,[],f); me.materials.append(m); uv=me.uv_layers.new(name='UV'); ou,ov=random.random(),random.random()
    for p in me.polygons:
        for li in p.loop_indices:
            q=v[me.loops[li].vertex_index]; uv.data[li].uv=(q[1]+ou,q[2]+ov) if fibra==1 else (q[1]/.26+ou,q[2]/2.3+ov)
    import bmesh; b=bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(me); b.free(); return _posto(c,me,parent,bev=.0003,seg=1)
def profilo(c,m,parent,path,prof,chiuso,verso=1,loc=(0,0,0),piano='xy'):
    "modanatura: prof=(sporgenza,quota) lungo un percorso con tagli a 45 gradi"
    n=len(path); Q=[Vector((*p,0)) for p in path]; tr=range(n if chiuso else n-1)
    for i in tr:
        a,b=Q[i],Q[(i+1)%n]; d=(b-a).normalized(); nn=Vector((d.y,-d.x,0))*verso
        def mit(j,altro):
            if altro is None: return nn
            e=altro.normalized(); k=Vector((e.y,-e.x,0))*verso; s=nn+k; return s/(s.dot(nn))
        pa=Q[i]-Q[i-1] if (chiuso or i>0) else None; pb=Q[(i+2)%n]-Q[(i+1)%n] if (chiuso or i<n-2) else None; ma,mb=mit(i,pa),mit(i+1,pb)
        v=[]; ln=np.r_[0,np.cumsum([math.hypot(prof[k+1][0]-prof[k][0],prof[k+1][1]-prof[k][1]) for k in range(len(prof)-1)])]; ou,ov=random.random()*3,random.random()*3; U=[]
        for p,mm in ((a,ma),(b,mb)):
            for k,(s_,z_) in enumerate(prof):
                w=p+mm*s_; v.append((w.x,w.y,z_) if piano=='xy' else (w.x,z_,w.y)); U.append(((w-a).dot(d)+ou,ln[k]+ov))
        K=len(prof); f=[(k,k+1,K+k+1,K+k) for k in range(K-1)]; me=bpy.data.meshes.new('pr'); me.from_pydata(v,[],f); uv=me.uv_layers.new(name='UV')
        for l in me.loops: uv.data[l.index].uv=U[l.vertex_index]
        me.materials.append(m)
        for p in me.polygons: p.use_smooth=True
        me.set_sharp_from_angle(angle=math.radians(32)); _posto(c,me,parent,loc)
def arco(cx,cy,r,a0,a1,n=9): return [(cx+r*math.cos(math.radians(a)),cy+r*math.sin(math.radians(a))) for a in np.linspace(a0,a1,n)]
def tornito(c,m,parent,p0,p1,prof,n=64):
    "prof=(raggio, posizione 0..1 lungo p0-p1)"
    p0,p1=Vector(p0),Vector(p1); L_=(p1-p0).length; q=(p1-p0).to_track_quat('Z','Y'); v=[];U=[]; ou=random.random()
    for r,t in prof:
        for j in range(n+1): a=2*math.pi*j/n; v.append((r*math.cos(a),r*math.sin(a),t*L_)); U.append((t*L_+ou,a*max(p[0] for p in prof)))
    f=[(i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j) for i in range(len(prof)-1) for j in range(n)]; me=bpy.data.meshes.new('to'); me.from_pydata(v,[],f); uv=me.uv_layers.new(name='UV')
    for l in me.loops: uv.data[l.index].uv=U[l.vertex_index]
    me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(35)); o=_posto(c,me,parent,p0); o.rotation_mode='QUATERNION'; o.rotation_quaternion=q; return o
def pomolo(c,ott,parent,x,y,z,k=1):
    tornito(c,ott,parent,(x,y,z),(x,y-.030*k,z),[(.0001,0),(.0115*k,0),(.0118*k,.05),(.0100*k,.10),(.0055*k,.16),(.0050*k,.40),(.0062*k,.50),(.0125*k,.60),(.0152*k,.70),(.0158*k,.80),(.0150*k,.90),(.0115*k,.97),(.005*k,1),(.0001,1)])
def maniglia(c,ott,parent,a,b,sp=.034,r=.0058):
    "barra con attacchi torniti; a,b = punti sul piano del frontale (y verso di noi negativo)"
    a,b=Vector(a),Vector(b); d=(b-a).normalized()
    for p in (a+d*.035,b-d*.035): tornito(c,ott,parent,p,p+Vector((0,-sp,0)),[(.0001,0),(.0105,0),(.0108,.05),(.0098,.10),(.0052,.16),(.0048,.8),(.0056,1)],40)
    e=Vector((0,-sp,0)); L_=(b-a).length; q=.004/L_; tornito(c,ott,parent,a+e,b+e,[(.0001,0),(r*.7,0),(r*.95,q*.4),(r,q),(r,1-q),(r*.95,1-q*.4),(r*.7,1),(.0001,1)],48)
def anta(c,w,h,perno,v,ott,zm):
    s=.082; t=.024; g=lambda x,z,sx,sz,fb,sy=t,y=0,bv=.0013: T(c,x*v,y,z,sx,sy,sz,fb,bv,perno)
    g(s/2,h/2,s,h,2); g(w-s/2,h/2,s,h,2)
    for z in (s/2,h-s/2): g(w/2,z,w-2*s-.0002,s,0)
    g(w/2,h/2,w-2*s+.004,h-2*s+.004,2,.009,.004,.0005)
    x0,x1=sorted((s*v,(w-s)*v)); F=-t/2; pr=[(0,F+.0012),(.0022,F+.0012)]+[(.0022+.0062*(1-math.cos(k)),F+.0022+.0062*math.sin(k)) for k in np.linspace(0,math.pi/2,7)]+[(.0100,F+.0084),(.0125,F+.0098),(.0138,-.0004)]
    for lato in (1,):
        profilo(c,LIB['m'],perno,[(x0,s),(x1,s),(x1,h-s),(x0,h-s)],pr,True,-1,(0,0,0),'xz')
        profilo(c,LIB['m'],perno,[(x0,s),(x1,s),(x1,h-s),(x0,h-s)],[(a,-b_+.0) for a,b_ in pr],True,-1,(0,.0,0),'xz')
    maniglia(c,ott,perno,((w-s*.5)*v,-t/2,zm-.18),((w-s*.5)*v,-t/2,zm+.18))
    for z in (.22,h/2,h-.22): tornito(c,ott,perno,(0,-t/2-.001,z-.034),(0,-t/2-.001,z+.034),[(.0001,0),(.0030,.0),(.0042,.04),(.0036,.08),(.0052,.09),(.0052,.36),(.0045,.365),(.0052,.37),(.0052,.63),(.0045,.635),(.0052,.64),(.0052,.91),(.0036,.92),(.0042,.96),(.003,1),(.0001,1)],28)
def cassetto(c,parent,cx,cz,y0,w,h,prof,fuori,ott,mani):
    "frontale a filo, fianchi uniti a coda di rondine"
    e=bpy.data.objects.new('cassetto',None); c.objects.link(e); e.parent=parent; e.location=(cx,y0-fuori,cz); sp=.013; hb=h-.026; zb=-.004
    T(c,0,.003,0,w,.006,h,0,.0012,e); T(c,0,.014,0,w-2*sp,.016,h,0,.0004,e)
    for s in (-1,1):
        xa,xb=s*(w/2-sp),s*w/2-s*.0004; n=4 if h>.17 else 3; pas=hb/n; z=zb-hb/2
        # zone sopra e sotto l'incastro: ancora frontale
        for a,b in ((-h/2,z),(z+hb,h/2)): prisma(c,e,[(.006,a),(.022,a),(.022,b),(.006,b)],xa,xb,0,LIB['t'])
        for i in range(n):
            a=z+i*pas; b=a+pas; k0,k1=.10*pas,.22*pas         # stretta alla base, larga in punta
            prisma(c,e,[(.0062,a+k0),(.022,a+k1),(.022,b-k1),(.0062,b-k0)],xa,xb,1,LIB['m'])
            if i==0: prisma(c,e,[(.006,a),(.022,a),(.022,a+k1),(.006,a+k0)],xa,xb,0,LIB['t'])
            prisma(c,e,[(.006,b-k0),(.022,b-k1),(.022,b+(k1 if i<n-1 else 0)),(.006,b+(k0 if i<n-1 else 0))],xa,xb,0,LIB['t'])
        T(c,s*(w/2-sp/2)-s*.0002,(.022+prof)/2,zb,sp-.0004,prof-.022,hb,1,.0009,e)
    T(c,0,prof-.007,zb,w-2*sp,.012,hb-.01,0,.0008,e); T(c,0,prof/2,-h/2+.022,w-2*sp+.002,prof-.03,.006,0,.0004,e)
    mani(e)
def armadio(sc,m,m2,_):
    LIB['m'],LIB['t'],LIB['o']=_legno('rovere',0),_legno('rovere',1),ottone(); ott=LIB['o']; random.seed(11)
    c=bpy.data.collections.new('armadio'); sc.collection.children.link(c); root=bpy.data.objects.new('armadio',None); c.objects.link(root); root.location=(0,S.WY-.62,0)
    L,Hh,D=2.2,HA,.6; s=.026; t=lambda *a,**k: T(c,*a,parent=root,**k)
    for x in (-L/2+s/2,L/2-s/2): t(x,D/2,Hh/2,s,D,Hh)
    t(0,D/2,.10,L-2*s,D,s); t(0,D/2,Hh-.045,L-2*s,D,.022); t(0,D-.008,Hh/2,L-.04,.012,Hh-.1,fibra=2); t(0,D/2+.01,Hh/2+.03,s,D-.03,Hh-.17)
    # zoccolo e cimasa profilati, girati anche sui fianchi
    U=[(-L/2,D),(-L/2,-.0),(L/2,-.0),(L/2,D)]
    profilo(c,LIB['m'],root,U,[(-.05,.0),(.004,.0),(.004,.064)]+arco(.004,.076,.012,-90,0,5)[1:2]+[(.002,.078),(-.006,.086),(-.03,.088)],False,1)
    z=Hh-.040; pr=[(-.03,z-.022),(.026,z-.022),(.026,z-.017)]+[(.030+.020*(1-math.cos(a)),z-.015+.020*math.sin(a)) for a in np.linspace(0,math.pi/2,8)]+[(.052,z+.007),(.052,z+.010)]+arco(.050,z+.021,.011,-80,80,9)+[(.049,z+.034),(.046,z+.038),(-.03,z+.040)]
    profilo(c,LIB['m'],root,U,pr,False,1); t(0,D/2-.012,Hh-.012,L+.06,D+.035,.0238,bev=.002)
    for lx in (-1,1):
        for z in ((.46,.80,1.14,1.48,1.80) if lx<0 else (.34,.575,1.80)): t(lx*(L/4),D/2+.02,z,L/2-1.6*s,D-.05,.022,bev=.002)
    def mb(e): maniglia(c,ott,e,(-.13,0,0),(.13,0,0),.030)
    cassetto(c,root,L/4,.227,.012,L/2-1.6*s-.008,.200,.48,0,ott,mb); cassetto(c,root,L/4,.4575,.012,L/2-1.6*s-.008,.205,.48,.17,ott,mb)
    tornito(c,ott,root,(.013,D/2,1.70),(L/2-.026,D/2,1.70),[(.022,0),(.022,.006),(.0125,.0062),(.0125,.9938),(.022,.994),(.022,1)])
    perni=[]; z0=.112; zt=Hh-.066; w=(L-.006)/4
    for i,(x,v) in enumerate([(-L/2,1),(0,-1),(0,1),(L/2,-1)]):
        p=bpy.data.objects.new(f'perno_anta{i}',None); c.objects.link(p); p.parent=root; p.location=(x+v*.002,-.014,z0); anta(c,w-.003,zt-z0,p,v,ott,.95); perni.append(p)
    l=bpy.data.lights.new('led','AREA'); l.shape='RECTANGLE'; l.size=L/2-.12; l.size_y=.02; l.energy=4; l.color=(1,.95,.88); o=bpy.data.objects.new('led',l); c.objects.link(o); o.parent=root; o.location=(L/4,.05,Hh-.075); o.rotation_euler=(math.radians(-18),0,0)
    l=bpy.data.lights.new('fronte','AREA'); l.shape='RECTANGLE'; l.size=1.1; l.size_y=1.5; l.energy=11; l.color=(1,.98,.95); l.spread=math.radians(75); o=bpy.data.objects.new('fronte',l); c.objects.link(o); o.location=(.62,S.WY-2.6,1.45); o.rotation_euler=(math.radians(90),0,0); o.visible_camera=False; o.visible_glossy=False
    return root,perni
def comodino(sc,m,_):
    ott=LIB['o']; c=bpy.data.collections.new('comodino'); sc.collection.children.link(c); root=bpy.data.objects.new('comodino',None); c.objects.link(root); root.location=(0,S.WY-.47,0)
    L,D,z0,Hh=.54,.42,.20,.58; s=.022; t=lambda *a,**k: T(c,*a,parent=root,**k)
    t(0,D/2,Hh-s/2,L,D,s,fibra=0,bev=.0045,seg=5); t(0,D/2,z0+s/2,L,D,s,fibra=0,bev=.0035,seg=4)
    for x in (-1,1): t(x*(L/2-s/2),D/2,(z0+Hh)/2,s,D,Hh-z0-2*s,fibra=2,bev=.0012)
    t(0,D-.01,(z0+Hh)/2,L-2*s,.01,Hh-z0-2*s,fibra=0); t(0,D/2,(z0+Hh)/2,L-2*s,D-.02,.018,fibra=0)
    hc=(Hh-z0-2*s-.018)/2
    for z,f in ((z0+s+hc/2,0),(Hh-s-hc/2,.105)): cassetto(c,root,0,z,.010,L-2*s-.004,hc-.004,.36,f,ott,lambda e: pomolo(c,ott,e,0,0,0,1.15))
    G=[(.0001,0),(.0085,0),(.0098,.02),(.0100,.05),(.0092,.07),(.0115,.10),(.0118,.13),(.0100,.15),(.0135,.45),(.0172,.80),(.0165,.84),(.0205,.87),(.0212,.91),(.0200,.94),(.0225,.955),(.0225,1)]
    for x in (-1,1):
        for y in (.055,D-.055): tornito(c,LIB['m'],root,(x*(L/2-.03),y+(.03 if y>.2 else -.03),0),(x*(L/2-.065),y,z0),G)
    return root,Hh
