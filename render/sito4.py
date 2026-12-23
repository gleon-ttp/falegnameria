"""Film in 1440p -> video per il computer (hd), video 1080p per tablet, immagine iniziale. uso: sito4.py <png film> <public/film>"""
import sys,subprocess,os
src,P=sys.argv[1:3]; sys.argv=['spot4.py','o',src,'x.mp4','1.33334']; exec(open('spot4.py').read().split("if __name__")[0])
cv2.setNumThreads(1); assert (W,H)==(2560,1440); col=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']; V=P+'/video/o'; M='master4_o.mp4'
p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r','60','-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p']+col+['-c:v','libx264','-preset','ultrafast','-crf','6',M],stdin=subprocess.PIPE)
if __name__=='__main__':
    with ThreadPoolExecutor(4) as e:
        for k in range(0,len(S),8):
            for j,q in enumerate(e.map(lambda i:quadro(S[i]),range(k,min(k+8,len(S))))):
                if k+j==0: cv2.imwrite(P+'/o/000.webp',q,[64,82])
                p.stdin.write(q.tobytes())
    p.stdin.close(); assert p.wait()==0; print(len(S),'fotogrammi',flush=True)
    G='format=yuv420p'; R="select='not(mod(n,2))',reverse,setpts=N/60/TB,format=yuv420p"; X=['-c:v','libx264','-preset','slow','-profile:v','high','-g','60','-movflags','+faststart']; h=X+['-crf','19','-maxrate','32M','-bufsize','32M','-level','5.1']; n=X+['-crf','23','-maxrate','14M','-bufsize','14M','-level','4.2']; v9=['-c:v','libvpx-vp9','-crf','35','-b:v','0','-row-mt','1','-cpu-used','4']; pic='scale=1920:1080:flags=lanczos,'
    for f,c,o in ((G,h,'-hd.mp4'),(R,h,'-hd-ritorno.mp4'),(pic+G,n,'.mp4'),(pic+R,n,'-ritorno.mp4'),(pic+G,v9,'.webm'),(pic+R,v9,'-ritorno.webm')):
        subprocess.run(['ffmpeg','-y','-loglevel','error','-i',M,'-vf',f,'-r','60','-an']+col+c+[V+o],check=True); print(o,os.path.getsize(V+o)//1024,'KB',flush=True)
