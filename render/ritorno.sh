#!/bin/sh
# Il viaggio al contrario e a velocità doppia, per tornare all'inizio. uso: ritorno.sh public/film/video/v
F="select='not(mod(n,2))',reverse,setpts=N/60/TB"; C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -pix_fmt yuv420p -r 60 -an"
ffmpeg -y -loglevel error -i "$1.mp4" -vf "$F" $C -c:v libx264 -preset slow -crf 24 -profile:v high -g 60 -movflags +faststart "$1-ritorno.mp4"
ffmpeg -y -loglevel error -i "$1.mp4" -vf "$F" $C -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 -cpu-used 4 "$1-ritorno.webm"
