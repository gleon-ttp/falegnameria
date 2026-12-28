#!/bin/bash
# Master -> video del sito, i più leggeri possibile a occhio uguale: AV1 (recenti), HEVC (iPhone, iPad), H.264 (tutti gli altri). Riprende da dove era.
# uso: comprimi.sh <master_o> <master_v> <public/film/video>      Il ritorno è unico per tutte le misure: dura metà e corre.
O=$1 V=$2 D=$3; mkdir -p $D; C="-colorspace bt709 -color_primaries bt709 -color_trc bt709 -an -movflags +faststart"; R="select='not(mod(n,2))',reverse,setpts=N/60/TB,"
e(){ local s=$1 f=$2 c=$3 q=$4 o=$5 x; [ -s $D/$o ] && return
 case $c in av1) x="-pix_fmt yuv420p10le -c:v libsvtav1 -preset 5 -crf $q -g 120 -svtav1-params tune=0";; hevc) x="-pix_fmt yuv420p -c:v libx265 -preset slow -crf $q -tag:v hvc1 -x265-params log-level=error:keyint=120:colorprim=bt709:transfer=bt709:colormatrix=bt709";; h264) x="-pix_fmt yuv420p -c:v libx264 -preset slower -crf $q -profile:v high -g 120";; esac
 ffmpeg -nostdin -y -loglevel error -i $s -vf "$f" $C -r ${6:-60} $x $D/t_$o 2>/dev/null && mv $D/t_$o $D/$o && echo "$o $(($(stat -c %s $D/$o)/1024)) KB"; }
o=scale=1920:1080:flags=lanczos; v=scale=1008:2016:flags=lanczos
e $O null av1 42 o-hd.av1.mp4; e $O null hevc 28 o-hd.hevc.mp4
e $O $o av1 40 o.av1.mp4; e $O $o hevc 27 o.hevc.mp4; e $O $o h264 27 o.h264.mp4
e $V $v av1 42 v.av1.mp4; e $V $v hevc 28 v.hevc.mp4; e $V $v h264 28 v.h264.mp4
for l in o v; do m=$O s=$o; [ $l = v ] && m=$V s=$v; e $m "$R$s" av1 46 $l-ritorno.av1.mp4; e $m "$R$s" hevc 31 $l-ritorno.hevc.mp4; e $m "$R$s" h264 30 $l-ritorno.h264.mp4; done
e $O fps=30,scale=1280:720:flags=lanczos av1 44 o-lieve.av1.mp4 30; e $O fps=30,scale=1280:720:flags=lanczos h264 28 o-lieve.h264.mp4 30
e $V fps=30,scale=720:1440:flags=lanczos av1 44 v-lieve.av1.mp4 30; e $V fps=30,scale=720:1440:flags=lanczos h264 28 v-lieve.h264.mp4 30
