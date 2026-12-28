// Le scritte sopra il film. Per cambiarle basta questo file: il video non si tocca.
// da, a = secondi del film in cui la scritta si vede (il film dura 6,5 s). Regola: numero corto e al massimo 4 parole, restano sullo schermo circa un secondo.
export const ESEMPIO = true;      // finché è true compare la nota "Dati di esempio": mettere false quando i numeri sono quelli veri di Ballico
export const DATI = [
  { da: 0.2, a: 1.2, numero: '5', testo: 'legni tra cui scegliere' },          // il blocco di tavole
  { da: 1.3, a: 2.15, numero: '12', testo: 'macchine in laboratorio' },        // la sega
  { da: 2.25, a: 3.05, numero: '35', testo: 'anni di mestiere' },              // la levigatura
  { da: 3.15, a: 4.2, numero: '100%', testo: 'fatto in Italia, a Zanè' },      // la finitura
  // da 4,3 a 5,4 parla il nome: niente scritte
  { da: 5.45, a: 6.5, numero: '850', testo: 'case arredate' },                 // l'armadio
];
