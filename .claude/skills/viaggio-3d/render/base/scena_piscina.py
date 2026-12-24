"""Esempio di scena: vasca vuota in mosaico -> l'acqua sale -> il nome si posa sul bordo. Punto di partenza da arricchire, non un lavoro finito."""
import math, os, bpy, numpy as np
from motore import *
NOME = 'Azzurra'; DURATA = 6.5; PROVINI = [0, 1.6, 3.2, 4.6, 6.4]; RIMBALZI = 8
LX, LY, PR = 5., 9., 1.5                       # vasca in metri: larga, lunga, profonda; bordo a z=0
G = {}
def costruisci(sc, lato):
    cam = camera(sc); w = sc.world; w.use_nodes = True; nt = w.node_tree; bg = nt.nodes['Background']
    if os.path.exists('tex/cielo.hdr'):
        e = nt.nodes.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(os.path.abspath('tex/cielo.hdr')); nt.links.new(e.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .75
    else: bg.inputs[0].default_value = (.35, .55, .85, 1); bg.inputs[1].default_value = .9
    s = bpy.data.lights.new('sole', 'SUN'); s.energy = 3.2; s.angle = .009; s.color = (1, .93, .82); o = bpy.data.objects.new('sole', s); sc.collection.objects.link(o); o.rotation_euler = (math.radians(48), 0, math.radians(38))
    # mosaico: tessere da 5 cm con fughe e tinta che varia
    def mosaico(asse):
        m, n, b = materiale('mosaico'+asse, ruvido=.16); c = n.nodes.new('ShaderNodeTexCoord'); sp = n.nodes.new('ShaderNodeSeparateXYZ'); co = n.nodes.new('ShaderNodeCombineXYZ'); n.links.new(c.outputs['Object'], sp.inputs[0])
        for i, a in enumerate({'z': 'XY', 'y': 'XZ', 'x': 'YZ'}[asse]): n.links.new(sp.outputs[a], co.inputs[i])
        k = n.nodes.new('ShaderNodeTexBrick'); k.offset = 0; k.inputs['Scale'].default_value = 1; k.inputs['Brick Width'].default_value = k.inputs['Row Height'].default_value = .05; k.inputs['Mortar Size'].default_value = .0022; k.inputs['Mortar Smooth'].default_value = .2; n.links.new(co.outputs[0], k.inputs[0])
        k.inputs['Color1'].default_value = (.09, .34, .42, 1); k.inputs['Color2'].default_value = (.22, .55, .60, 1); k.inputs['Mortar'].default_value = (.62, .66, .64, 1); n.links.new(k.outputs['Color'], b.inputs['Base Color'])
        u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .5; u.inputs['Distance'].default_value = .002; u.invert = True; n.links.new(k.outputs['Fac'], u.inputs['Height']); n.links.new(u.outputs[0], b.inputs['Normal']); return m
    mz, my, mx = mosaico('z'), mosaico('y'), mosaico('x'); q = .2
    scatola(sc, 'fondo', (0, LY/2, -PR-q/2), (LX, LY, q), mz, 0)
    for s_ in (-1, 1): scatola(sc, 'lato', (s_*(LX/2+q/2), LY/2, -PR/2-.02), (q, LY+2*q, PR-.02), mx, 0)
    for y in (-q/2, LY+q/2): scatola(sc, 'testa', (0, y, -PR/2-.02), (LX, q, PR-.02), my, 0)
    for i in range(3): scatola(sc, 'gradino', (0, LY-.18-.36*i, -PR+(PR-.30*(i+1))/2), (LX, .36, PR-.30*(i+1)), mz, 0); bpy.context.object.data.materials.append(my); [setattr(f, 'material_index', 1) for f in bpy.context.object.data.polygons if abs(f.normal.y) > .5]
    # bordo e pavimento in pietra, prato
    pie, _, _ = materiale('pietra', (.62, .56, .47), .6); immagine(pie, 'tex/pietra', .5)
    for s_ in (-1, 1): scatola(sc, 'bordo', (s_*(LX/2+.9), LY/2, -.03), (1.8, LY+3.6, .1), pie, .012)
    for y, h in ((-.9, 1.8), (LY+.9, 1.8)): scatola(sc, 'bordo', (0, y, -.03), (LX, h, .1), pie, .012)
    pr, _, _ = materiale('prato', (.10, .20, .05), .9); immagine(pr, 'tex/prato', .6, (.42, .95, .38))
    scatola(sc, 'prato', (0, LY+13.8, -.06), (60, 24, .08), pr, 0)
    for s_ in (-1, 1): scatola(sc, 'prato', (s_*(LX/2+1.8+12), LY/2-3, -.06), (24, LY+10, .08), pr, 0)
    mu, _, _ = materiale('muro', (.78, .74, .67), .8); scatola(sc, 'muro', (0, LY+5.5, .75), (40, .3, 1.7), mu, .01)
    # acqua: volume che assorbe il rosso; le ombre la attraversano, cosi' il sole illumina il fondo senza caustiche
    ac = bpy.data.materials.new('acqua'); ac.use_nodes = True; n = ac.node_tree; n.nodes.clear(); out = n.nodes.new('ShaderNodeOutputMaterial'); gl = n.nodes.new('ShaderNodeBsdfGlass'); gl.inputs['IOR'].default_value = 1.33; gl.inputs['Roughness'].default_value = 0
    tr = n.nodes.new('ShaderNodeBsdfTransparent'); lp = n.nodes.new('ShaderNodeLightPath'); mi = n.nodes.new('ShaderNodeMixShader'); n.links.new(lp.outputs['Is Shadow Ray'], mi.inputs[0]); n.links.new(gl.outputs[0], mi.inputs[1]); n.links.new(tr.outputs[0], mi.inputs[2]); n.links.new(mi.outputs[0], out.inputs['Surface'])
    va = n.nodes.new('ShaderNodeVolumeAbsorption'); va.inputs['Color'].default_value = (.30, .80, .92, 1); va.inputs['Density'].default_value = .45; n.links.new(va.outputs[0], out.inputs['Volume'])
    a = scatola(sc, 'acqua', (0, LY/2, 0), (LX+.02, LY+.02, 1), ac, 0)
    c = n.nodes.new('ShaderNodeTexCoord'); m = n.nodes.new('ShaderNodeMapping'); n.links.new(c.outputs['Object'], m.inputs[0]); noi = n.nodes.new('ShaderNodeTexNoise'); noi.noise_dimensions = '4D'; noi.inputs['Scale'].default_value = 1.6; noi.inputs['Detail'].default_value = 3; n.links.new(m.outputs[0], noi.inputs['Vector']); bu = n.nodes.new('ShaderNodeBump'); bu.inputs['Distance'].default_value = .05; n.links.new(noi.outputs[0], bu.inputs['Height']); n.links.new(bu.outputs[0], gl.inputs['Normal'])
    for v in a.data.vertices: v.co.z = 0. if v.co.z > 0 else -1.      # l'origine sta sul pelo dell'acqua
    G.update(cam=cam, acqua=a, onda=noi, forza=bu)
    le, n2, b2 = materiale('lettere', (.93, .92, .89), .28); b2.inputs['Coat Weight'].default_value = .5; G['nome'] = nome3d(sc, NOME, le, 3.4 if lato == 'o' else 2.6, .05)
def posa(sc, t, lato):
    cam, a = G['cam'], G['acqua']; k = tra(t, 1.0, 4.4); liv = -PR+.02+k*(PR-.14); a.location.z = liv; a.scale.z = max(.01, liv+PR+.01); a.hide_render = k < .002
    G['onda'].inputs['W'].default_value = t*.55; G['forza'].inputs['Strength'].default_value = .16+.5*k*(1-k)*2
    u, v = tra(t, 0, 3.4), tra(t, 2.6, 6.2)      # dentro la vasca, poi su e indietro
    P0, P1, P2 = (np.array(p) for p in ((-1.4, 1.2, -1.0), (0., .6, -.05), (0., -2.6, 1.9) if lato == 'o' else (0., -3.6, 2.6))); Q0, Q1, Q2 = (np.array(p) for p in ((.9, 5.5, -1.25), (0, 6.5, -.7), (0, 6.5, .05)))
    p = (P0*(1-u)+P1*u)*(1-v)+P2*v; q = (Q0*(1-u)+Q1*u)*(1-v)+Q2*v; p[2] = max(p[2], liv+.22)           # la camera resta sempre sopra il pelo dell'acqua
    guarda(cam, p, q, 24 if lato == 'o' else 26, diaframma=11); sc.view_settings.exposure = -.1
    for j, (o, c) in enumerate(G['nome']):       # le lettere cadono una dopo l'altra sul bordo in fondo
        g = tra(t, 4.2+.1*j, 5.3+.1*j); o.location = c+np.array([0, LY+.9, .03+(1-g)*2.6]); o.rotation_euler = ((1-g)*-1.1, 0, (1-g)*(.5 if j % 2 else -.5)); o.hide_render = g <= 0
