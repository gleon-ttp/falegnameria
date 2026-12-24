"""Impiallacciature 8K -> stesse tinte del sito, col noce e il ciliegio già riportati al bruno caldo"""
import sys,numpy as np,cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
T={'rovere':('oak_veneer_01',90,(176,142,98),1.2),'noce':('walnut_veneer',90,(98,70,50),1.75),'frassino':('ash_veneer',0,(212,192,160),1.2),'ciliegio':('cherry_veneer',0,(166,112,76),1.8),'moro':('black_oak_veneer',0,(58,48,42),2.0)}
k=sys.argv[1]; s,rot,mean,g=T[k]; im=Image.open(f'tex8/{s}.jpg').convert('RGB')
if rot: im=im.rotate(90,expand=True)
b=np.asarray(im).astype(np.float32)/255+1e-3; l=b@np.array([.3,.6,.1],np.float32)
low=cv2.resize(cv2.GaussianBlur(cv2.resize(l,(512,512),interpolation=cv2.INTER_AREA),(0,0),40,borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT),l.shape[::-1]); l2=l/low*l.mean(dtype=np.float64)*.7+l*.3
c=b/l[...,None]; del b; c/=c.mean((0,1),dtype=np.float64).astype(np.float32); t=np.array(mean,np.float32)/255
o=t*((l2/l2.mean(dtype=np.float64))**g)[...,None]*c**.7; o=(o*(t.mean()/o.mean(dtype=np.float64))).astype(np.float32); Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(f'tex/x_{k}.png',compress_level=1); print(k,o.shape)
