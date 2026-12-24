#!/bin/bash
# Scarica texture, modelli e riprese (Poly Haven CC0, Pexels licenza gratuita). uso: materiali.sh  (nella cartella di lavoro, dopo ambiente.sh)
set -u; T=https://dl.polyhaven.org/file/ph-assets/Textures/jpg; PY=${PY:-v/bin/python}; mkdir -p tex tex8 mod clip; male=0
g(){ [ -s "$2" ] || curl -sfL --retry 3 -m 300 -o "$2" "$1" || { echo "MANCA $2 <- $1"; rm -f "$2"; return 1; }; }
t(){ for m in $3; do g "$T/$2/$1/$1_${m}_$2.jpg" "tex/$1_$m.jpg"; done; }          # nome risoluzione mappe
for l in ash_veneer black_oak_veneer cherry_veneer walnut_veneer; do t $l 4k "diff rough" & done
t oak_veneer_01 4k "diff rough nor_gl disp" & t bark_brown_02 4k "diff rough nor_gl disp" &
t laminate_floor_02 2k "diff rough nor_gl" & t white_plaster_02 2k "diff rough nor_gl" & wait
for l in ash_veneer black_oak_veneer cherry_veneer oak_veneer_01 walnut_veneer; do g "$T/8k/$l/${l}_diff_8k.jpg" tex8/$l.jpg & done
g "https://images.pexels.com/photos/325333/pexels-photo-325333.jpeg?cs=srgb&w=3600" tex/disco.jpg & wait
for m in modern_arm_chair_01 potted_plant_04 ceramic_vase_03 book_encyclopedia_set_01; do $PY mod.py $m; done
[ -s tex/w_rovere.png ] || $PY prep.py; ls tex/t_*.png >/dev/null 2>&1 || $PY testate.py
for l in rovere noce frassino ciliegio moro; do [ -s tex/x_$l.png ] || $PY prep8.py $l; done
# riprese: cartella numero da durata larghezza (0 = originale)
while read n id da du w; do [ -d clip/$n ] && continue; g "https://www.pexels.com/download/video/$id/" clip/$id.mp4 || continue; mkdir -p clip/$n
  f="-q:v 2"; [ $w = 0 ] || f="-vf scale=$w:-2 $f"; ffmpeg -nostdin -y -loglevel error -ss $da -t $du -i clip/$id.mp4 $f clip/$n/%03d.jpg; echo "$n $(ls clip/$n | wc -l)"; done <<'R'
h_lama 6790000 6.6 3.2 0
q_leviga 5972645 0 3.6 3200
h_finitura 41120505 0.2 3.6 0
q_vlama 6789592 3.4 3 2160
q_vleviga 5758793 1 3 1800
q_vfinitura 41120505 0.75 2.9 3840
R
ls tex tex8 mod clip | wc -l
