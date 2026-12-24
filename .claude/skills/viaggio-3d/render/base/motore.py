"""Motore del viaggio 3D, uguale per ogni attività. La scena sta in un file a parte che definisce:
  DURATA                 secondi del film
  PROVINI                istanti (secondi) delle immagini ferme da far approvare
  costruisci(sc, lato)   crea oggetti, luci, camera (sc.camera); lato = 'o' (16:9) o 'v' (1:2, telefono)
  posa(sc, t, lato)      mette camera e oggetti all'istante t; dipende SOLO da t, mai dalla posa precedente
uso: motore.py <scena.py> o|v provini   [campioni]        -> provini_<lato>/       alta qualità, da approvare per primi
     motore.py <scena.py> o|v anteprima                   -> anteprima_<lato>.mp4  piccola e veloce, per il ritmo
     motore.py <scena.py> o|v finale <r/n> [campioni] [passo] -> finale_<lato>/    riprende da dove era; r/n = file di lavoro
passo 1 = ogni fotogramma calcolato davvero; 2 = uno sì e uno no, gli altri li stima monta.py"""
import sys, os, time, math, runpy, subprocess
import bpy, numpy as np
from mathutils import Vector
FPS = 60; MISURE = {'o': (2560, 1440), 'v': (1080, 2160)}
morbido = lambda t: (lambda t: t*t*t*(t*(6*t-15)+10))(min(1., max(0., float(t))))
tra = lambda t, a, b: morbido((t-a)/(b-a))                    # 0 prima di a, 1 dopo b, dolce in mezzo

def pulisci():
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.world = bpy.data.worlds.new('mondo'); return sc
def camera(sc):
    k = bpy.data.cameras.new('cam'); o = bpy.data.objects.new('cam', k); sc.collection.objects.link(o); sc.camera = o
    k.sensor_width = 36; k.sensor_fit = 'AUTO'; k.clip_start = .01; k.dof.use_dof = True; return o
def guarda(cam, da, a, lente=28, fuoco=None, diaframma=8):
    cam.location = da; cam.rotation_euler = (Vector(a)-Vector(da)).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = lente
    cam.data.dof.focus_distance = fuoco or (Vector(a)-Vector(da)).length; cam.data.dof.aperture_fstop = diaframma
def luce(sc, nome, da, a, misura, energia, colore=(1, 1, 1)):
    l = bpy.data.lights.new(nome, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = misura; l.energy = energia; l.color = colore
    o = bpy.data.objects.new(nome, l); sc.collection.objects.link(o); o.location = da; o.rotation_euler = (Vector(a)-Vector(da)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
def materiale(nome, colore=(.8, .8, .8), ruvido=.5, metallo=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*colore, 1); b.inputs['Roughness'].default_value = ruvido; b.inputs['Metallic'].default_value = metallo; return m, m.node_tree, b
def immagine(m, base, scala=1., tinta=None):
    "tinta = colore che moltiplica la foto (prato secco -> verde); texture Poly Haven base_diff/_rough/_nor_gl.jpg, proiettata sulle coordinate dell'oggetto (1 = 1 metro)"
    nt = m.node_tree; b = nt.nodes['Principled BSDF']; tc = nt.nodes.new('ShaderNodeTexCoord'); mp = nt.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (scala,)*3; nt.links.new(tc.outputs['Object'], mp.inputs[0])
    def tx(s, colore):
        if not os.path.exists(f'{base}_{s}.jpg'): return None
        n = nt.nodes.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(os.path.abspath(f'{base}_{s}.jpg')); n.projection = 'BOX'; n.projection_blend = .1
        if not colore: n.image.colorspace_settings.name = 'Non-Color'
        nt.links.new(mp.outputs[0], n.inputs[0]); return n
    d, r, g = tx('diff', True), tx('rough', False), tx('nor_gl', False)
    if d and tinta: x = nt.nodes.new('ShaderNodeVectorMath'); x.operation = 'MULTIPLY'; x.inputs[1].default_value = tinta; nt.links.new(d.outputs[0], x.inputs[0]); d = x
    if d: nt.links.new(d.outputs[0], b.inputs['Base Color'])
    if r: nt.links.new(r.outputs[0], b.inputs['Roughness'])
    if g: n = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(g.outputs[0], n.inputs['Color']); nt.links.new(n.outputs[0], b.inputs['Normal'])
def scatola(sc, nome, centro, misura, mat, smusso=.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=centro); o = bpy.context.object; o.name = nome; o.scale = misura; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if smusso: b = o.modifiers.new('s', 'BEVEL'); b.width = smusso; b.segments = 3; b.limit_method = 'ANGLE'       # niente spigoli a coltello: tradiscono il finto
    o.data.materials.append(mat); return o
def nome3d(sc, testo, mat, larghezza=1.5, spessore=.05, font=None):
    "una mesh per lettera, in piedi (x = destra, z = alto), centrata sull'origine; ritorna [(oggetto, posto)] : la lettera a riposo sta in base+posto"
    ft = bpy.data.fonts.load(os.path.abspath(font or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'young.ttf')))
    def mesh(s):
        cu = bpy.data.curves.new('n', 'FONT'); cu.body = s; cu.font = ft; cu.extrude = spessore; cu.bevel_depth = .0075; cu.bevel_resolution = 5; cu.offset = -.0045; cu.resolution_u = 32
        o = bpy.data.objects.new('n', cu); sc.collection.objects.link(o); bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o)
        return me, np.array([v.co for v in me.vertices])
    T = mesh(testo)[1]; k = larghezza/np.ptp(T[:, 0]); cx = (T[:, 0].max()+T[:, 0].min())/2; fuori = []
    for j, ch in enumerate(testo):
        if ch == ' ': continue
        me, V = mesh(ch); V[:, 0] += mesh(testo[:j+1])[1][:, 0].max()-V[:, 0].max()-cx; V = np.stack([V[:, 0], -V[:, 2], V[:, 1]], 1)*k; c = (V.max(0)+V.min(0))/2; c[1] = 0
        me.vertices.foreach_set('co', (V-c).astype(np.float32).ravel()); me.update(); me.materials.clear(); me.materials.append(mat)
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(28)); o = bpy.data.objects.new(f'lettera{j}', me); sc.collection.objects.link(o); fuori.append((o, c))
    return fuori
def qualita(sc, w, h, campioni, veloce=False, rimbalzi=6):
    r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = campioni; c.use_adaptive_sampling = True; c.adaptive_threshold = .1 if veloce else .05; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = rimbalzi; c.diffuse_bounces = 3; c.glossy_bounces = 2; c.transmission_bounces = rimbalzi; c.sample_clamp_indirect = 6; c.caustics_reflective = c.caustics_refractive = False; c.blur_glossy = 1; c.use_light_tree = False
    r.use_persistent_data = True; r.resolution_x, r.resolution_y, r.resolution_percentage = w, h, 100; r.image_settings.file_format = 'PNG'; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
def scatta(sc, f):
    t = time.time(); prov = f[:-4]+'.parte.png'; sc.render.filepath = os.path.abspath(prov); bpy.ops.render.render(write_still=True); os.replace(prov, f); print(f, round(time.time()-t, 1), 's', flush=True)

if __name__ == '__main__':
    F, lato, modo = sys.argv[1:4]; sys.modules['motore'] = sys.modules['__main__']; S = runpy.run_path(F); W, H = MISURE[lato]; N = round(S['DURATA']*FPS)
    sc = pulisci(); S['costruisci'](sc, lato); R = S.get('RIMBALZI', 6)
    if modo == 'provini':
        os.makedirs(f'provini_{lato}', exist_ok=True); qualita(sc, W, H, int(sys.argv[4]) if len(sys.argv) > 4 else 24, rimbalzi=R)
        for t in S['PROVINI']: S['posa'](sc, t, lato); scatta(sc, f'provini_{lato}/{t:05.2f}.png')
    elif modo == 'anteprima':
        d = f'anteprima_{lato}'; os.makedirs(d, exist_ok=True); qualita(sc, *((640, 360) if lato == 'o' else (270, 540)), 4, True, R)
        for i in range(0, N, 4): S['posa'](sc, i/FPS, lato); scatta(sc, f'{d}/{i//4:04d}.png')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-r', str(FPS//4), '-i', d+'/%04d.png', '-vf', 'format=yuv420p', '-crf', '20', d+'.mp4'], check=True)
    elif modo == 'finale':
        r, n = map(int, sys.argv[4].split('/')); passo = int(sys.argv[6]) if len(sys.argv) > 6 else 1; os.makedirs(f'finale_{lato}', exist_ok=True); qualita(sc, W, H, int(sys.argv[5]) if len(sys.argv) > 5 else 12, rimbalzi=R)
        for i in sorted({*range(0, N, passo), N-1})[r::n]:
            f = f'finale_{lato}/{i:04d}.png'
            if not os.path.exists(f): S['posa'](sc, i/FPS, lato); scatta(sc, f)
