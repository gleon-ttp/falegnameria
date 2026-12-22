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
