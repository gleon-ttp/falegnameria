"""Foto corrette (fn2) -> webp del sito. uso: foto.py <public/film>"""
import sys,cv2,glob,os
P=sys.argv[1]; os.makedirs(P+'/dett',exist_ok=True); n=0
for f in glob.glob('fn2/*.png'):
    b=os.path.basename(f)[:-4]; d=f'{P}/{b[0]}/{b[2:]}.webp' if b[1]=='_' else f'{P}/dett/{b}.webp'; cv2.imwrite(d,cv2.imread(f),[64,82]); n+=os.path.getsize(d)
print(n//1024,'KB')
