"""Il nome in lettere di legno separate, con trasparenza, da montare sull'ultimo passaggio.
uso: lettere.py o|v NOME [ogni quanti] [campioni] [da] [a] [scala%]   |   lettere.py o|v NOME fermo (il nome posato, ad alta risoluzione, per il tocco)"""
import sys; a0=sys.argv; sys.argv=[a0[0],a0[1],'niente']; exec(open('film3.py').read())
from tempi import *; NOME=a0[2]; FERMO=len(a0)>3 and a0[3]=='fermo'; num=lambda i,d:int(a0[i]) if len(a0)>i and not FERMO else d
OGNI,SPP,DA,AA,PC=num(3,1),num(4,20),num(5,0),num(6,N),num(7,100); RW,RH=(2560,1440) if A=='o' else (1080,2160)
FONT=bpy.data.fonts.load(P+'young.ttf'); PROF,SM=.05,.0075
def testo(s):
    cu=bpy.data.curves.new('n','FONT'); cu.body=s; cu.font=FONT; cu.extrude=PROF; cu.bevel_depth=SM; cu.bevel_resolution=5; cu.offset=-SM*.6; cu.resolution_u=32
    t=bpy.data.objects.new('n',cu); sc.collection.objects.link(t); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t); return me,np.array([v.co for v in me.vertices])
tot=testo(NOME)[1]; LARG=.96 if len(NOME)>4 else .6; k=LARG/np.ptp(tot[:,0]); cx=(tot[:,0].max()+tot[:,0].min())/2; ALT=tot[:,1].max()*k
ln=legno('noce',.62); nt=ln.node_tree; b=nt.nodes['Principled BSDF']; b.inputs['Coat Weight'].default_value=.45; b.inputs['Coat Roughness'].default_value=.16
# fibra fine, per restare nitido anche a pochi centimetri
tc=nt.nodes.new('ShaderNodeTexCoord'); mp=nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(9,260,1); nz=nt.nodes.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=6; nz.inputs['Detail'].default_value=6; nt.links.new(tc.outputs['UV'],mp.inputs[0]); nt.links.new(mp.outputs[0],nz.inputs['Vector'])
mr=nt.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=.3; mr.inputs['From Max'].default_value=.7; mr.inputs['To Min'].default_value=.78; mr.inputs['To Max'].default_value=1.12; nt.links.new(nz.outputs[0],mr.inputs[0])
mx=nt.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; nt.links.new(nt.nodes['foto'].outputs['Color'],mx.inputs[0]); nt.links.new(mr.outputs[0],mx.inputs['Scale']); nt.links.new(mx.outputs[0],b.inputs['Base Color'])
rg=np.random.default_rng(7); LE=[]
for j,ch in enumerate(NOME):
    if ch==' ': continue
    me,V=testo(ch); dx=testo(NOME[:j+1])[1][:,0].max()-V[:,0].max(); V[:,0]+=dx-cx; V=V*k; V=np.stack([V[:,0],-V[:,2],V[:,1]],1); c0=(V.max(0)+V.min(0))/2; c0[1]=0; V-=c0
    me.vertices.foreach_set('co',V.astype(np.float32).ravel()); me.update(); uv=me.uv_layers.get('UV') or me.uv_layers.new(name='UV'); L_=np.array([l.vertex_index for l in me.loops]); of=rg.random(2)
    uv.data.foreach_set('uv',np.stack([V[L_,0]+V[L_,1]*.7+of[0],V[L_,2]+V[L_,1]*.7+of[1]],1).astype(np.float32).ravel()); me.uv_layers.active=uv; uv.active_render=True
    me.materials.clear(); me.materials.append(ln)
    for p in me.polygons: p.use_smooth=True
    me.set_sharp_from_angle(angle=math.radians(28)); o=bpy.data.objects.new('L%d'%j,me); sc.collection.objects.link(o); LE.append((o,c0,V))
# dove finisce ogni lettera quando esplode: x,y in mezzi schermi, distanza in metri, rotazioni in gradi
SP={'o':[(-.66,.02,.25,-28,24,-9),(-.27,-.62,.33,30,-22,14),(-.10,.55,.36,-34,16,-16),(.13,-.28,.24,18,34,12),(.36,.62,.38,38,-26,-20),(.55,-.52,.30,-24,-34,18),(.86,.20,.22,26,30,-10)],
    'v':[(-.46,.60,.27,-24,26,-10),(.50,.40,.33,28,-24,14),(-.62,.13,.30,-34,18,-18),(.10,.02,.25,16,34,10),(.70,-.17,.34,36,-26,-22),(-.36,-.42,.29,-24,-32,16),(.42,-.72,.25,24,30,-12)]}[A]
def sparsa(j):
    if len(LE)==7: return SP[j]
    t=j/(len(LE)-1)*2-1; z=1 if j%2 else -1; return (t*.8 if A=='o' else z*.45,z*.45 if A=='o' else -t*.75,.25+.1*rg.random(),25*z,-22*z,14*z)
SPV=[sparsa(j) for j in range(len(LE))]
render(sc,RW,RH,SPP); sc.render.resolution_percentage=PC; c.use_light_tree=False; c.max_bounces=3; c.diffuse_bounces=2; c.glossy_bounces=2; c.adaptive_threshold=.05
sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
tav=[o for o in sc.objects if o.type=='MESH' and o.parent and o.parent in [e for e,_,_ in asse]]; mie=[l[0] for l in LE]
for o in tav: o.is_holdout=True
for o in sc.objects:
    if o.type in('MESH','LIGHT') and o not in tav and o not in mie: o.hide_render=True
wd=sc.world.node_tree.nodes['Background']; wd.inputs[0].default_value=(1,.95,.89,1); wd.inputs[1].default_value=.40
rig=[]
for n,loc,sz,e,col in (('finestra',(-1.5,.2,.7),(1.1,1.7),30,(.96,.98,1)),('alto',(.4,.4,1.5),(1.6,.5),16,(1,.95,.88)),('filo',(1.5,.9,.3),(.35,1.6),11,(1,.90,.78))):
    l=bpy.data.lights.new(n,'AREA'); l.shape='RECTANGLE'; l.size,l.size_y=sz; l.energy=e; l.color=col; o=bpy.data.objects.new(n,l); sc.collection.objects.link(o); o.visible_camera=False; rig.append((o,loc))
import mathutils
morb=lambda t:t*t*t*(t*(6*t-15)+10); cl=lambda t:float(np.clip(t,0,1))
GR=(1.42/LARG); FIN=np.array([0,WY-.62+.02+PROF*k*GR-.012,2.204])   # sul mobile il nome cresce: largo 1,80 m, centrato
PORTE=[o for o in sc.objects if o.type=='MESH' and o.parent in pe[2:]]
def posa(f):
    imposta(FINE[f]); cam.data.dof.use_dof=False; sc.view_settings.exposure=.45; bpy.context.view_layer.update(); C=np.array(cam.location); Rm=cam.matrix_world.to_3x3(); r_,u_,q=(np.array(Rm@Vector(v)) for v in ((1,0,0),(0,1,0),(0,0,-1)))
    hx=18/cam.data.lens if A=='o' else 9/cam.data.lens; hy=hx*RH/RW; yaw=-math.atan2(q[0],q[1])
    for j,(o,c0,V) in enumerate(LE):
        d=max(.12-C[1],.80)/q[1]; A0=C+q*d+r_*c0[0]+u_*(c0[2]-ALT/2)
        X,Y,D,rx,ry,rz=SPV[j]; h=cl((f-SCOPPIO)/(RITORNO+PASSO*j+8-SCOPPIO)); D2=D*(1.14-.34*h); B0=C+q*D2+r_*(X*hx*D2*(.94+.10*h))+u_*(Y*hy*D2*(.94+.10*h))
        s=cl((f-SCOPPIO-(j%3))/(APERTE-SCOPPIO)); s=1-(1-s)**3.2; s*=min(1,(f-SCOPPIO)/4) if f>SCOPPIO else 0
        t=cl((f-RITORNO-PASSO*j)/VOLO); g=morb(t)**.8; F0=FIN+c0*GR
        # verso di noi la distanza si accorcia in proporzione: la crescita sullo schermo resta fluida
        da=np.dot(A0-C,q); dist=math.exp(math.log(da)*(1-s)+math.log(D2)*s); lat=((A0-C)-q*da)/da*(1-s)+((B0-C)-q*D2)/D2*s; p=C+(q+lat)*dist
        if t>0:
            dp=np.dot(p-C,q); df=np.dot(F0-C,q); dm=math.exp(math.log(dp)*(1-g)+math.log(df)*g); la=((p-C)-q*dp)/dp*(1-g)+((F0-C)-q*df)/df*g; p=C+(q+la)*dm; p=p+np.array([0,0,.10])*math.sin(math.pi*g)*g
        o.location=p; o.scale=(1+(GR-1)*(g if t>0 else 0),)*3; w_=s*(1-g); sp=1+.35*h; o.rotation_euler=mathutils.Euler((math.radians(rx*sp)*w_,math.radians(ry*sp)*w_,math.radians(rz*sp)*w_+yaw*(1-g)))
    M=cam.matrix_world
    for o,l in rig: o.location=M@Vector((l[0],l[2]*.9,-l[1]+.35)); o.rotation_euler=(M@Vector((0,0,-1.0 if f<RITORNO else -3.0))-o.location).to_track_quat('-Z','Y').to_euler()
    m_=cl((f-RITORNO)/50); 
    for (o,l),e in zip(rig,(30,16,11)): o.data.energy=e*(1-.25*m_)
    for o in tav: o.hide_render=f>50
    for o in PORTE: o.hide_render=f<RITORNO; o.is_holdout=True
def riquadro(m):
    from bpy_extras.object_utils import world_to_camera_view as wc
    bpy.context.view_layer.update(); b=[wc(sc,cam,o.matrix_world@Vector(x)) for o in mie for x in o.bound_box]; X=[v.x for v in b]; Y=[v.y for v in b]; cc=lambda v:min(1,max(0,v))
    r=sc.render; r.use_border=True; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=cc(min(X)-m),cc(max(X)+m),cc(min(Y)-m),cc(max(Y)+m); return [r.border_min_x,1-r.border_max_y,r.border_max_x,1-r.border_min_y]
if FERMO:
    render(sc,RW,RH,96); c.max_bounces=3; c.use_light_tree=False; sc.render.image_settings.color_mode='RGBA'; sc.render.resolution_percentage=260 if A=='v' else 160; posa(N-1); [setattr(o,'hide_render',True) for o in PORTE]; q=riquadro(.012); sc.render.use_crop_to_border=True; json.dump(q,open(P+f'nome_{A}.json','w')); fai(f'nome_{A}.png'); print(q)
    c.samples=6; [setattr(o,'hide_render',True) for o in mie]; [(setattr(o,'hide_render',False),setattr(o,'is_holdout',False)) for o in PORTE]; fai(f'porte_{A}.png')
else:
    os.makedirs(P+'nh'+A,exist_ok=True)
    for f in range(DA,AA,OGNI):
        n=f'nh{A}/n{f:03d}.png'
        if not os.path.exists(P+n): posa(f); riquadro(.01); fai(n)
