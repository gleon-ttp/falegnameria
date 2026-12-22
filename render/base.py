import sys,time;sys.path.insert(0,'.');t0=time.time()
from scena import *
sc=pulisci();a,b=tronco(sc);st=stanza(sc);lu=studio(sc);ott=flat('ottone',(.55,.38,.17),.28,1);m=legno('rovere');arm,pe=armadio(sc,m,m,ott);com,hc=comodino(sc,m,ott);arredo(sc)
def pezzo(k):
    for n in ('comodino','sopra'): bpy.data.collections[n].hide_render=k!='com'
    for n in ('armadio','arredo'): bpy.data.collections[n].hide_render=k=='com'
pezzo('arm')
cam=camera(sc);render(sc,960,540,24);print('costruita',time.time()-t0,flush=True)
def ap(g,ang): 
    a.location.x=g/2;b.location.x=-g/2;a.rotation_euler.z=ang;b.rotation_euler.z=-ang
def go(n,p,q,f,fo,ex,g,an,ante=0,fs=2.8):
    ap(g,an);cam.location=p;cam.rotation_euler=(Vector(q)-Vector(p)).to_track_quat('-Z','Y').to_euler();cam.data.lens=f;cam.data.dof.focus_distance=fo;cam.data.dof.aperture_fstop=fs;sc.view_settings.exposure=ex
    for i,x in enumerate(pe): x.rotation_euler.z=-ante*(1 if i%2==0 else -1)
    sc.render.filepath=P+f'o_{n}.png';t=time.time();bpy.ops.render.render(write_still=True);print(n,round(time.time()-t,1),flush=True)
