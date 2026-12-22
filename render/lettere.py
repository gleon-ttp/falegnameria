"""Il nome in lettere di legno, con trasparenza, da montare sull'ultimo passaggio.
uso: lettere.py o|v NOME [ogni quanti fotogrammi] [campioni] [da] [a]"""
import sys; a0=sys.argv; sys.argv=[a0[0],a0[1],'niente']; exec(open('film.py').read())
from tempi import *; NOME=a0[2]; OGNI=int(a0[3]) if len(a0)>3 else 1; SPP=int(a0[4]) if len(a0)>4 else 24; DA=int(a0[5]) if len(a0)>5 else 0; AA=int(a0[6]) if len(a0)>6 else N
cu=bpy.data.curves.new('nome','FONT'); cu.body=NOME; cu.font=bpy.data.fonts.load(P+'archivo.ttf'); cu.align_x='CENTER'; cu.extrude=.055; cu.bevel_depth=.006; cu.bevel_resolution=3; cu.resolution_u=24; cu.size=1
t=bpy.data.objects.new('nome',cu); sc.collection.objects.link(t); bpy.context.view_layer.update(); me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(t)
V=np.array([v.co for v in me.vertices]); LARG=.94 if len(NOME)>4 else .6; k=LARG/(V[:,0].max()-V[:,0].min()); V[:,0]-=(V[:,0].max()+V[:,0].min())/2; V*=k
V=np.stack([V[:,0],-V[:,2],V[:,1]],1); ALT=V[:,2].max(); V[:,2]-=min(0,V[:,2].min()); me.vertices.foreach_set('co',V.astype(np.float32).ravel()); me.update()
uv=me.uv_layers.get('UV') or me.uv_layers.new(name='UV'); L_=np.array([l.vertex_index for l in me.loops]); uv.data.foreach_set('uv',np.stack([V[L_,0]+V[L_,1]+.35,V[L_,2]+V[L_,1]*.6+.2],1).astype(np.float32).ravel()); me.uv_layers.active=uv; uv.active_render=True
ln=legno('noce',1.1); me.materials.clear(); me.materials.append(ln); ln.node_tree.nodes['foto'].image=img('tex/w_noce.png'); w=bpy.data.objects.new('nome',me); sc.collection.objects.link(w); print('altezza lettere',ALT,flush=True)
for p in me.polygons: p.use_smooth=False
fl=bpy.data.lights.new('nome','AREA'); fl.size=1.2; fl.color=(1,.95,.88); lo=bpy.data.objects.new('luce_nome',fl); sc.collection.objects.link(lo); lo.visible_camera=False
render(sc,W,Hp,SPP); c.use_light_tree=False; c.max_bounces=3; c.diffuse_bounces=2; c.glossy_bounces=2; c.adaptive_threshold=.06
sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'; sc.render.use_border=True; sc.render.use_crop_to_border=False
tav=[o for o in sc.objects if o.type=='MESH' and o.parent and o.parent in [e for e,_,_ in asse]]
for o in tav: o.is_holdout=True
altri=[o for o in sc.objects if o.type=='MESH' and o is not w and o not in tav]
for o in altri: o.is_holdout=True
bpy.data.objects['sole'].hide_render=True
from bpy_extras.object_utils import world_to_camera_view as wc
os.makedirs(P+'nm'+A,exist_ok=True); DM=.46 if A=='o' else .86; FIN=np.array([-.55,WY-.62+.02+.055*k-.012,2.372])
for f in range(DA,AA,OGNI):
    n=f'nm{A}/n{f:03d}.png'
    if os.path.exists(P+n): continue
    imposta(FINE[f]); bpy.context.view_layer.update(); C=np.array(cam.location); q=np.array(cam.matrix_world.to_3x3()@Vector((0,0,-1)))
    # davanti all'obiettivo, fermo sulla soglia finché non gli siamo addosso
    d=max(.12-C[1],DM)/q[1]; A0=C+q*d-np.array([0,0,ALT/2]); s=float(np.clip((f-STACCO)/(POSA-STACCO),0,1)); s=s*s*s*(s*(6*s-15)+10)
    p=A0*(1-s)+FIN*s+np.array([0,-.25,.10])*np.sin(np.pi*s)*(1-s); w.location=p; w.rotation_euler=(0,0,-math.atan2(q[0],q[1])*(1-s))
    lo.location=C+np.array([.7,-.2,.9]); lo.rotation_euler=(Vector(p)-lo.location).to_track_quat('-Z','Y').to_euler(); fl.energy=float(min(60,4+5*np.sum((p-C)**2)))*(1-.8*s)
    for x in ('comodino','sopra'): bpy.data.collections[x].hide_render=True
    bpy.context.view_layer.update(); b=[wc(sc,cam,w.matrix_world@Vector((x,y,z))) for x in(V[:,0].min(),V[:,0].max()) for y in(V[:,1].min(),V[:,1].max()) for z in(0,ALT)]; m=.06
    X=[v.x for v in b]; Y=[v.y for v in b]; r=sc.render; r.border_min_x,r.border_max_x,r.border_min_y,r.border_max_y=max(0,min(X)-m),min(1,max(X)+m),max(0,min(Y)-m),min(1,max(Y)+m); fai(n)
