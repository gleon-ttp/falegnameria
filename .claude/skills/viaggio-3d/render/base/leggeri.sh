#!/bin/bash
# Versioni leggere per le linee lente. uso: leggeri.sh <master_o> <master_v> <public/film/video>
C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -an"; R="select='not(mod(n,4))',reverse,setpts=N/30/TB,"
f(){ local s=$1 o=$2 z=$3 q=$4; x="-c:v libx264 -preset slow -crf $q -profile:v high -level 4.0 -g 60 -movflags +faststart"; w="-c:v libvpx-vp9 -crf 42 -b:v 0 -row-mt 1 -cpu-used 4"
 for e in "mp4|$x" "webm|$w"; do ffmpeg -nostdin -y -loglevel error -i $s -vf "fps=30,scale=$z:flags=lanczos,format=yuv420p" $C ${e#*|} $o-lieve.${e%%|*} & ffmpeg -nostdin -y -loglevel error -i $s -vf "${R}scale=$z:flags=lanczos,format=yuv420p" -r 30 $C ${e#*|} $o-lieve-ritorno.${e%%|*}; wait; done; }
f $1 $3/o 1280:720 27; f $2 $3/v 720:1440 27; ls -la $3/*lieve* | awk '{print $5,$9}'
