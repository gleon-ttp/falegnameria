"""Tutto il viaggio orizzontale in 2560x1440 con i mobili nuovi. uso: film4.py film|maschere <spp> [resto/lanes] | tempi"""
import sys; z=sys.argv; MD=z[1]; sys.argv=['film3.py','o','niente']; exec(open('film3.py').read())
def pronto(spp): render(sc,W,Hp,spp); sc.render.resolution_percentage=160; c.use_light_tree=False; c.max_bounces=4; c.diffuse_bounces=3; c.glossy_bounces=2; c.adaptive_threshold=.05
CS=sorted([o for o in bpy.data.objects if o.name.startswith('cassetto') and o.parent and o.parent.name=='armadio'],key=lambda o:o.location.z); assert len(CS)==2 and abs(CS[1].location.y+.158)<.002
def metti(x):
    imposta(x/100); u=sm((x/100-65.5)/(72.6-65.5)); CS[0].location.y=.012+.06*(1-u); CS[1].location.y=.012+.06*(1-u)-.17*u     # i cassetti escono ad ante aperte
if __name__=='__main__':
    os.makedirs(P+'h4o',exist_ok=True)
    if MD=='tempi':
        pronto(11)
        for x in (0,2000,3400): metti(x); fai(f'h4o/t{x:04d}.png')
    if MD=='film':
        pronto(int(z[2])); r,q=map(int,z[3].split('/')); PO=json.load(open('pos4.json'))
        for x in PO[r::q]:
            n=f'h4o/p{x:04d}.png'
            if not os.path.exists(P+n): metti(x); fai(n)
