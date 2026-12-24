#!/bin/bash
# Calcolo finale in due file di lavoro; si può rilanciare quante volte si vuole, riprende da dove era. uso: coda.sh scena.py "o v" [campioni] [passo]
cd "$(dirname "$0")"; e=0
for l in $2; do v/bin/python motore.py $1 $l finale 0/2 ${3:-12} ${4:-1} > coda_${l}0.txt 2>&1 & A=$!; v/bin/python motore.py $1 $l finale 1/2 ${3:-12} ${4:-1} > coda_${l}1.txt 2>&1 & B=$!; wait $A || e=1; wait $B || e=1; echo "$l: $(ls finale_$l | wc -l) fotogrammi"; done; exit $e
