"""Toglie il riflesso bianco sotto la cimasa dalle foto 'finito': fascia sottile lungo la linea (x0,y0)-(x1,y1)."""
import cv2,numpy as np
z=[]
for A,(x0,y0,x1,y1) in {'o':(1396,160,1706,177),'v':(668,364,956,381)}.items():
    a=cv2.imread(f'tt/dis_{A}.png'); b=np.zeros(a.shape[:2],np.uint8); cv2.line(b,(x0,y0),(x1,y1),1,13)
    b[:,:x0]=0; q=cv2.cvtColor(a,cv2.COLOR_BGR2HSV); m=((q[...,2]>112)&(q[...,1]<118)&(b>0)).astype(np.uint8); m=cv2.dilate(m,np.ones((5,3),np.uint8)); m[:,:x0]=0; print(A,m.sum())
    z.append(cv2.resize(a[y0-60:y0+90,x0-60:x0+400],None,fx=2.4,fy=2.4)); a=cv2.inpaint(a,m,4,cv2.INPAINT_TELEA)
    cv2.imwrite(f'tt/fin_{A}.png',a); z.append(cv2.resize(a[y0-60:y0+90,x0-60:x0+400],None,fx=2.4,fy=2.4))
cv2.imwrite('z.jpg',cv2.vconcat([cv2.hconcat(z[:2]),cv2.hconcat(z[2:])]))
