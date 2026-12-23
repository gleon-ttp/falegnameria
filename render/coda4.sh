#!/bin/bash
# tutto il film orizzontale in 1440p: due file di lavoro in parallelo, riprende da dove era rimasto
cd "$(dirname "$0")"; PY=v/bin/python
una() { $PY film4.py film 8 $1/2 && $PY lettere4.py o Ballico 2 11 $1 168; }
una 0 > q40.txt 2>&1 & A=$!; una 1 > q41.txt 2>&1 & B=$!; wait $A; a=$?; wait $B; b=$?; echo "uscite $a $b"; ls h4o | grep -c ^p; ls nho | wc -l; [ $a$b = 00 ]
