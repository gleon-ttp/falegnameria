"""Foto orizzontali dei mobili a qualità alta; quella in rovere è l'ultimo fotogramma del film 1440p, senza il nome. uso: fotohd.py <public/film>"""
import sys;D=sys.argv[1];sys.argv=['x','o','h4o2','x','1.33334'];exec(open('spot4.py').read().split("if __name__")[0]);import os
for f in glob.glob('fn2/o_*.png'):
    a=cv2.imread(f) if 'arm_rovere' not in f else film(float(FINE[-1])); d=f'{D}/o/{f[6:-4]}.webp'; cv2.imwrite(d,a,[64,86]); print(d[-18:],a.shape,os.path.getsize(d)//1024)
