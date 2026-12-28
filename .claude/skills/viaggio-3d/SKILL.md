---
name: viaggio-3d
description: Crea per un'attività (falegnameria, piscine, cucine, giardini, officine, qualsiasi mestiere) una pagina web con un film 3D fotorealistico che parte al primo tocco, attraversa la lavorazione e finisce sul prodotto col nome 3D dell'azienda, in 1440p su PC e fluido su telefono. Usare quando si chiede "lo stesso video/sito di Ballico", "il viaggio 3D", un film Blender per una landing page, o di rifarlo per un'altra ditta. Contiene motore di rendering, pagina collaudata, controlli ed errori già risolti.
---

# Viaggio 3D

Film di 6-7 secondi calcolato con Blender (senza scheda grafica) e pagina che lo fa andare da solo. Parlare con la persona in modo semplice, nella sua lingua: non è un tecnico.

## Regola principale
Il calcolo finale dura ore. **Non si lancia finché la persona non ha approvato immagini ferme e anteprima.** Ogni modifica chiesta dopo costa un altro calcolo.

## Percorso
1. **Domande, tutte insieme** (`riferimenti/materiale.md`). Se manca qualcosa, proporre e andare avanti: non fermarsi per dettagli.
2. **Storia in 3-4 momenti**: materiale grezzo ma bello → lavorazione → nome → prodotto finito nel suo ambiente. Scriverla in quattro righe e farla approvare.
3. **Scena**. Falegnameria: `riferimenti/falegnameria.md`, è quasi tutto pronto. Altro mestiere: `riferimenti/scena-nuova.md`, con `render/base/scena_piscina.py` come esempio funzionante.
4. **4-5 immagini ferme ad alta qualità** (`motore.py … provini`). Guardarle ingrandite, correggerle da soli finché reggono, poi mandarle. Aspettare l'ok.
5. **Anteprima del movimento** (`motore.py … anteprima`, circa 5 minuti). Mandarla dicendo che la grafica è brutta apposta e che si giudica solo il ritmo. Aspettare l'ok.
6. **Finale**, orizzontale e verticale (`coda.sh`), poi `monta.py`. Dire prima quanto ci vorrà, misurandolo su due fotogrammi.
7. **Pagina** da `sito/base`, controlli (sotto), pubblicazione su un indirizzo di prova con `noindex`. Il sito vero si tocca solo dopo un sì esplicito.

## Comandi
```
render/base/ambiente.sh LAVORO             # Blender e librerie, circa 430 MB
cd LAVORO; v/bin/python motore.py scena.py o provini     # o = PC (2560x1440), v = telefono (1080x2160)
v/bin/python motore.py scena.py o anteprima
bash coda.sh scena.py "o v" 12 2           # riprende da dove era; ultimo numero: 1 tutti veri, 2 uno sì e uno no
v/bin/python monta.py o 6.5 SITO/public/film ; v/bin/python monta.py v 6.5 SITO/public/film
bash comprimi.sh master_o.mp4 master_v.mp4 SITO/public/film/video   # AV1, HEVC, H.264: circa 15 minuti
```
`LAVORO` fuori dal progetto: pesa più di 1 GB e non va salvato su GitHub. Copiare però nel progetto il file della scena, altrimenti il film non si può più rifare.

**Tempi misurati** (4 processori): 80-110 s per immagine 1440p. Un film di 391 fotogrammi a passo 2 richiede circa 5 ore per formato. `coda.sh` va lanciato in secondo piano e rilanciato se la sessione lo ferma: non perde niente.

## Prima di dire "è pronto"
Leggere `riferimenti/errori.md` prima di cominciare la scena e di nuovo prima di pubblicare. Poi, con la pagina servita in locale:
```
node verifiche/pc.cjs URL                       # rotella, tasti, pulsanti, menu, ritorno
node verifiche/peso.cjs URL ; node verifiche/peso.cjs URL lenta   # formato e MB per dispositivo, linea lenta
node verifiche/auto.cjs URL                     # parte da solo, anche dove i video sono vietati, senza avvisi
node verifiche/scr.cjs URL                      # le scritte sopra il film, una schermata ciascuna
node verifiche/blocco.cjs URL                   # avvio vietato, rete che fallisce: il film deve partire lo stesso
node verifiche/v.cjs URL                        # telefono e iPad: fluidità (persi = fotogrammi saltati)
```
Misurare i fotogrammi persi a processore libero, un controllo alla volta: insieme ad altri lavori i numeri non valgono. Obiettivo: meno di 5 su 391. Guardare con gli occhi il primo, l'ultimo e una ventina di fotogrammi in mezzo. Dopo la pubblicazione ripetere sull'indirizzo pubblico.
Il browser di prova non legge l'HEVC (iPhone, Mac): lì ripiega sull'H.264. La prova su un iPhone vero la fa la persona, e va detto.

## Peso
Una visita intera deve stare intorno a 6 MB su PC e 4 MB su telefono: gli hosting fanno pagare o limitano il traffico. Non tornare all'H.264 pesante: a occhio l'AV1 a crf 42 è uguale e pesa un quinto.

## Scritte sopra il film
Il film racconta anche l'azienda: 2 dati, al massimo 3 (con 5 non si fa in tempo a leggerli), come targhette sottolineate che vengono avanti dal punto in cui va la cinepresa, nel carattere del sito. Stanno in `src/dati.js`, **mai dentro il video**: cambiarne una non costa un calcolo. Numero grande e al massimo 4 parole, almeno un secondo e mezzo l'una, niente scritte mentre c'è il nome 3D. I numeri li dà l'azienda; finché sono inventati `ESEMPIO = true` mostra "Dati di esempio" e la pagina resta su un indirizzo di prova con `noindex`.

## Licenze
Solo materiale Poly Haven (CC0) e Pexels/Unsplash, senza marchi in vista. Foto e telefono provvisori vanno dichiarati alla persona.

## Dove può girare
Serve una sessione di Claude Code (nel cloud o sul computer), non una chat normale: ffmpeg, Python 3.13, 4 processori, 16 GB di memoria e ore di calcolo. La rete deve permettere `pypi.org`, `files.pythonhosted.org`, `registry.npmjs.org`, `dl.polyhaven.org`, `www.pexels.com`, `videos.pexels.com`, `images.pexels.com`. Se un indirizzo è bloccato, dirlo subito alla persona: va aggiunto nelle impostazioni dell'ambiente.
