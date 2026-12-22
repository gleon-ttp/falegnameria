import json,os,sys,urllib.parse,subprocess
m=sys.argv[1];B='https://dl.polyhaven.org/file/ph-assets/Models/gltf/2k/'
def get(u,o): subprocess.run(['curl','-sf','-m','50','-o',o,u])
d=f'mod/{m}';os.makedirs(d+'/textures',exist_ok=True)
get(f'{B}{m}/{m}_2k.gltf',f'{d}/m.gltf')
try: j=json.load(open(f'{d}/m.gltf'))
except Exception: print('no',m);sys.exit()
get(f"{B}{m}/{j['buffers'][0]['uri']}",f"{d}/{j['buffers'][0]['uri']}")
for i in j['images']: get(f"https://dl.polyhaven.org/file/ph-assets/Models/jpg/2k/{m}/{os.path.basename(i['uri'])}",f"{d}/{i['uri']}")
print('ok',m,all(os.path.exists(f"{d}/{i['uri']}") for i in j['images']))
