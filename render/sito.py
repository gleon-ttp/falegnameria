"""Film montato -> file del sito. uso: sito.py o|v <png film> <public/film> : video, ritorno e fotogrammi per lo scorrimento (uno ogni due)"""
import sys,subprocess,os,glob
A,src,P=sys.argv[1:4]; sys.argv=['spot.py',A,src,'x.mp4']; exec(open('spot.py').read().split("if __name__")[0])
cv2.setNumThreads(1); w,h=(1920,1080) if A=='o' else (1008,2016); col=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']; vf='scale=out_color_matrix=bt709:out_range=tv,format=yuv420p'
x4=['-c:v','libx264','-preset','slow','-crf','23','-maxrate','14M','-bufsize','14M','-profile:v','high','-level','4.2','-g','60','-movflags','+faststart']; v9=['-c:v','libvpx-vp9','-crf','35','-b:v','0','-row-mt','1','-cpu-used','4']
inp=lambda r=60:['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{w}x{h}','-r',str(r),'-i','-','-an','-vf',vf]+col
V=f'{P}/video/{A}'; T='./'
p=[subprocess.Popen(inp()+x4+[V+'.mp4'],stdin=subprocess.PIPE),subprocess.Popen(inp()+['-c:v','libx264','-preset','ultrafast','-crf','8',T+f'master_{A}.mp4'],stdin=subprocess.PIPE)]
for f in glob.glob(f'{P}/{A}/[0-9]*.webp'): os.remove(f)
IDX=sorted(set([*range(0,len(S),2),len(S)-1])); pos={i:k for k,i in enumerate(IDX)}
def fai(i):
    I=quadro(S[i])
    if i in pos: cv2.imwrite(f'{P}/{A}/{pos[i]:03d}.webp',I if A=='o' else cv2.resize(I,(720,1440),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,84 if i==len(S)-1 else 58])
    return cv2.resize(I,(w,h),interpolation=cv2.INTER_AREA) if I.shape[1]!=w else I
with ThreadPoolExecutor(4) as e:
    for k in range(0,len(S),16):
        for q in e.map(fai,range(k,min(k+16,len(S)))):
            for u in p: u.stdin.write(q.tobytes())
for u in p: u.stdin.close(); assert u.wait()==0
print(len(S),'fotogrammi',len(S)/60,'s;',len(IDX),'per lo scorrimento',sum(os.path.getsize(f) for f in glob.glob(f'{P}/{A}/[0-9]*.webp'))//1024,'KB',flush=True)
M=T+f'master_{A}.mp4'; R=['-vf',"select='not(mod(n,2))',reverse,setpts=N/60/TB,format=yuv420p",'-r','60','-an']+col; F=['ffmpeg','-y','-loglevel','error','-i',M]
J=[F+['-an']+col+v9+[V+'.webm'],F+R+x4+[V+'-ritorno.mp4'],F+R+v9+[V+'-ritorno.webm']]
for c in J: subprocess.run(c,check=True)
