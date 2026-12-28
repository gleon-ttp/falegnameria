# Errori già fatti, da non ripetere

| Sintomo | Causa | Regola |
|---|---|---|
| Va a scatti | immagini fatte avanzare dallo scorrimento | video vero che parte da solo, scaricato tutto prima, su ogni dispositivo |
| Sfocato su PC | 1600 px molto compressi | 2560×1440, in AV1 o HEVC da PC; 1080p su tablet; 1008×2016 su telefono |
| Alone sui bordi | fotogrammi stimati dove il movimento è ampio | calcolare davvero il tratto iniziale e veloce (passo 1); stimare il movimento a 1280 px, mai a piena misura |
| Salto quando il film diventa foto | foto finale diversa dall'ultimo fotogramma | la foto è l'ultimo fotogramma, qualità webp 84 o più |
| Nome e "+" fuori posto dopo uno zoom | misure prese durante l'animazione | usare `offsetWidth`, non `getBoundingClientRect`, mentre qualcosa si muove |
| Il cassetto passa attraverso l'anta | tempi uguali | prima si apre, poi esce |
| Colori rossi o viola nel legno | texture più AgX | correggere la tinta (`tinta.py`), confrontando con una foto vera |
| La rotella spinge via la pagina | il gesto continua dopo l'arrivo | bloccare fino a un gesto nuovo (già in `viaggio.js`) |
| Scorrendo si salta all'arrivo senza film | il telefono in risparmio energetico vieta l'avvio, o lo scaricamento fallisce o tarda, e la pagina rinunciava | mai saltare: aspettare un tocco vero, riprovare, dire a che punto è (già in `viaggio.js`; provare con `verifiche/blocco.cjs`) |
| Linea lenta, il film salta | video HD troppo pesante | si passa da soli al leggero (già in `viaggio.js`) |
| Processo ucciso | tre rendering insieme | massimo due, circa 1-4 GB l'uno; mai montare il film mentre girano |
| Calcolo rifatto più volte | modifiche chieste a film finito | far approvare immagini ferme e anteprima prima |
| "Troppo finto, grezzo" | oggetti grezzi al primo piano | partire già da materiale bello e lavorato |
| La persona pensa sia tutto fermo | ore senza notizie | dire l'orario previsto, e riscriverle se slitta |
| Sito troppo pesante, traffico finito | 30 MB a visita in H.264 | `comprimi.sh`; controllare con `verifiche/peso.cjs` |
| Compare "Tocca per far partire il film" | Il risparmio energetico vieta l'avvio dei video | `proietta.js` disegna i fotogrammi su una tela, senza permesso. Il film deve partire da solo dopo 2 secondi, col pulsante o scorrendo: mai chiedere un tocco in più |
| Pagina vecchia dopo la pubblicazione | memoria del browser | dire di ricaricare con Ctrl+F5 |
