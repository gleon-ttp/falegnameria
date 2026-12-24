"""Punti da toccare sul mobile e disegno tecnico con la stessa inquadratura della foto. uso: disegno.py o|v punti|linee|foto"""
import sys; exec(open('film3.py').read()); from bpy_extras.object_utils import world_to_camera_view as wc
import numpy as np; from mobili import HA
def pr(p): bpy.context.view_layer.update(); v=wc(sc,cam,Vector(p)); return [round(v.x,4),round(1-v.y,4)]
if mode=='punti':
    out={}
    for k,pp in (('arm',{'maniglia':(-.555,FA-.03,1.06),'interno':(.54,FA-.17,.46),'venatura':(-.82,FA,1.50)}),('com',{'cassetto':(.16,WY-.58,.475),'gambe':(-.19,WY-.45,.11),'venatura':(-.20,WY-.47,.572)})):
        pezzo(k); render(sc,W,Hp,1); intero(k); out[k]={n:pr(p) for n,p in pp.items()}
    json.dump(out,open(f'punti_{A}.json','w')); print(out); sys.exit()
RW,RH=(2600,1180) if A=='o' else (1200,1500); imposta(NA+NB-1); pezzo('arm'); guarda((-1.0,.95,1.38),(.05 if A=='o' else .10,WY-.42,1.13),22.5 if A=='o' else 35,None,16,.80)
if mode=='foto':
    essenza('noce'); render(sc,RW,RH,14); c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.04; fai(f'dis_foto_{A}.png'); sys.exit()
render(sc,RW*2,RH*2,1); c.use_denoising=False; c.max_bounces=0; c.use_adaptive_sampling=False; sc.render.filter_size=.01
for n in ('arredo','comodino','sopra','stanza'): bpy.data.collections[n].hide_render=True
for l in sc.objects:
    if l.type=='LIGHT': l.hide_render=True
for e,_,_ in asse:
    for o in e.children: o.hide_render=True
# un colore piatto per ogni pezzo e per ogni faccia: i bordi tra colori sono le linee del disegno
m_,n_,b_=__import__('scena').mat('id'); em=n_.nodes.new('ShaderNodeEmission'); ge=n_.nodes.new('ShaderNodeNewGeometry'); oi=n_.nodes.new('ShaderNodeObjectInfo'); mx_=n_.nodes.new('ShaderNodeVectorMath'); mx_.operation='MULTIPLY_ADD'; mx_.inputs[1].default_value=(.2,.2,.2); mx_.inputs[2].default_value=(.3,.3,.3); n_.links.new(ge.outputs['Normal'],mx_.inputs[0]); sp=n_.nodes.new('ShaderNodeSeparateXYZ'); n_.links.new(mx_.outputs[0],sp.inputs[0])
co_=n_.nodes.new('ShaderNodeCombineXYZ'); ad=n_.nodes.new('ShaderNodeMath'); ad.operation='MULTIPLY_ADD'; ad.inputs[1].default_value=.35; n_.links.new(sp.outputs[1],ad.inputs[0]); n_.links.new(sp.outputs[2],ad.inputs[2]); n_.links.new(sp.outputs[0],co_.inputs[0]); n_.links.new(ad.outputs[0],co_.inputs[1]); n_.links.new(oi.outputs['Random'],co_.inputs[2]); n_.links.new(co_.outputs[0],em.inputs[0]); n_.links.new(em.outputs[0],n_.nodes['Material Output'].inputs[0])
sc.view_layers[0].material_override=m_; sc.view_settings.view_transform='Raw'; sc.view_settings.look='None'; sc.view_settings.exposure=0; sc.world.node_tree.nodes['Background'].inputs[1].default_value=0; sc.render.image_settings.color_depth='16'; fai(f'dis_id_{A}.png')
L2=1.1; y0=WY-.62-.055; q={'larg':[pr((-L2,y0,0)),pr((L2,y0,0))],'alt':[pr((-L2-.05,y0,0)),pr((-L2-.05,y0,HA))],'prof':[pr((L2+.05,y0,HA)),pr((L2+.05,WY-.02,HA))],'suolo':[pr((-2.9,WY,0)),pr((3.1,WY,0))],'cass':[pr((L2,FA-.02,.12)),pr((L2,FA-.02,.56))]}
json.dump(q,open(f'dis_{A}.json','w')); print(q)
