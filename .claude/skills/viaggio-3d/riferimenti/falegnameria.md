# Un'altra falegnameria

Il film Ballico completo sta in `render/falegnameria`, la sua pagina in `sito/falegnameria` (mancano solo immagini e video, che si ricalcolano). Sono script cuciti sul caso: leggerli prima di cambiarli. Vanno lanciati dalla cartella di lavoro.

1. `render/base/ambiente.sh LAVORO`, copiarvi `render/falegnameria/*`, poi `bash materiali.sh` (circa 1,2 GB).
2. Mobili: `mobili.py` (`armadio`, `comodino`). Per quelli veri si cambiano misure, numero di ante, maniglie e profilo della cornice partendo dalle foto. Prove veloci: `film3.py o prova arm totale rovere 1200 16`.
3. Nome: `lettere.py o|v NOME`, posato: `lettere.py o|v NOME fermo`. In `nomecom.py` il nome è scritto nella variabile `NM`; in `coda4.sh` è "Ballico".
4. Orizzontale 1440p: `coda4.sh`, poi `maschere4.py o 2000 5600 100`, `tinta.py h4o h4o2`, `sito4.py h4o2 <public/film>`, `fotohd.py <public/film>`.
5. Verticale: `film.py`, `film3.py`, `maschere.py`, `lettere.py v NOME 1 20 0 168`, `spot.py`, `sito.py`; ordine dei passaggi in `riprese.md`. Le riprese verticali sono in `clip/q_v*`.
6. Foto dei legni e dettagli: `film3.py o fermi 40 rovere noce …` e `dettagli`; nome che reagisce al tocco: `sprite.py`.
7. Sito: dati in `src/config.js`, testi in `index.html` e `src/main.js`, posizioni di nome e "+" in `src/nome.json` e `src/punti.json`. Controlli in più: `verifiche/falegnameria/pos.cjs` e `dis.cjs`.

Se cambia solo il nome, si rifanno i passi 3, 4 (lettere e montaggio) e 7: tavole, stanza e mobili restano.
