# Riprese delle lavorazioni (Pexels, licenza gratuita)

Si scaricano da `https://www.pexels.com/download/video/<numero>/`, poi un fotogramma per file in `riprese/q_<nome>/%03d.jpg`.

| cartella | numero | da (s) | durata (s) | larghezza |
|---|---|---|---|---|
| lama | 6790000 | 6.6 | 3.2 | 2560 |
| leviga | 5972645 | 0 | 3.6 | 3200 |
| finitura | 41120505 | 0.2 | 3.6 | 2560 |
| vlama | 6789592 | 3.4 | 3 | 2160 |
| vleviga | 5758793 | 1 | 3 | 1800 |
| vfinitura | 41120505 | 0.75 | 2.9 | 3840 |

`maschere.py` fa le sagome delle tavole (posizioni 2000-5600, passo 100), `spot.py` monta il video. In `prova/` c'è il montaggio da approvare: non è ancora sul sito.

## Il nome in legno

1. `lettere.py o|v NOME` fa le lettere 3D trasparenti che esplodono e tornano sul mobile; `lettere.py o|v NOME fermo` fa il nome posato in alta risoluzione.
2. `nomecom.py o|v fermo|foto|dettagli` mette il nome in piedi sul comodino; `sprite.py <public/film> <src/nome.json>` prepara i nomi che reagiscono al tocco (`src/nome.js`). `verifiche/pos.cjs <indirizzo>` controlla che nome e "+" tornino al loro posto dopo la vista da vicino.
3. `film3.py o|v film 11` fa il finale con i mobili di `mobili.py`; `film3.py o|v cassetti 14` + `cuci.py` rifà i cassetti che escono ad ante aperte; `tinta.py` corregge la tinta di tutte le immagini.
4. `film3.py` con `fermi` e `dettagli` fa le foto dei mobili nei vari legni; `disegno.py`, `dis2.py` e `ritocco.py` fanno disegno e foto del confronto.
5. `spot.py` monta il video da vedere; `sito.py` fa i file per il sito (andata, ritorno, fotogrammi per lo scorrimento).

Per un'altra falegnameria basta cambiare NOME. `tempi.py` dà il ritmo del finale; `young.ttf` (Young Serif, licenza OFL) è il carattere.

## Film orizzontale in 1440p
`coda4.sh` calcola posizioni (`pos4.json`) e lettere a 2560×1440; `maschere4.py o 2000 5600 100` le sagome; `tinta.py h4o h4o2` i colori; `sito4.py h4o2 <public/film>` monta e comprime (`o-hd` 1440p, `o` 1080p); `fotohd.py <public/film>` rifà le foto finali. I primi 58 fotogrammi sono tutti calcolati davvero: stimarli lasciava un alone sul bordo delle tavole. Le riprese di lama e finitura vanno estratte dai file 4K in `clip/h_*`.
