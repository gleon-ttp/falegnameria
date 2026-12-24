"""Sagoma delle tavole (alfa) per montare le riprese dietro. uso: maschere.py o|v da a passo (centesimi)"""
import sys; a0=sys.argv; sys.argv=[a0[0],a0[1],'niente']; exec(open('film3.py').read())
render(sc,W,Hp,16); sc.render.resolution_percentage=160; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.use_light_tree=False
sc.render.film_transparent=True; sc.render.image_settings.color_mode='RGBA'
nero=flat('sagoma',(0,0,0)); 
for o in sc.objects:
    if o.type in('MESH','LIGHT'): o.hide_render= not (o.parent and o.parent in [e for e,_,_ in asse])
    if o.type=='MESH' and not o.hide_render:
        for s in o.material_slots: s.material=nero
for n in ('stanza','armadio','arredo'): bpy.data.collections[n].hide_render=True
os.makedirs(P+'mk4'+A,exist_ok=True)
for x in range(int(a0[2]),int(a0[3])+1,int(a0[4])):
    imposta(x/100); bpy.data.collections['stanza'].hide_render=True; n=f'mk4{A}/m{x:04d}.png'
    if not os.path.exists(P+n): fai(n)
