import cv2,numpy as np,sys
for A in 'ov':
    a=cv2.imread(f'dis_id_{A}.png',-1)[...,:3].astype(np.float32)/65535; e=np.zeros(a.shape[:2],np.float32)
    for ax in (0,1): d=np.abs(np.diff(a,axis=ax)).max(-1); s=[slice(None)]*2; s[ax]=slice(0,-1); e[tuple(s)]=np.maximum(e[tuple(s)],np.clip((d-.035)/.05,0,1))
    e=cv2.dilate(e,np.ones((3,3))); e=cv2.resize(e,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); cv2.imwrite(f'{sys.argv[1]}/disegno-{A}.webp',(np.array([236,241,243.])*(1-e[...,None])+np.array([19,22,26.])*e[...,None]).round().astype(np.uint8),[64,88])
