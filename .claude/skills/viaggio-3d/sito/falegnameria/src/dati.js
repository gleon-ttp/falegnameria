// Le targhette sopra il film. Per cambiarle basta questo file: il video non si tocca.
// da, a = secondi del film in cui si vedono (il film dura 6,5 s). Al massimo 3, poche parole, almeno un secondo e mezzo l'una: di più non si fa in tempo a leggerle.
export const ESEMPIO = true;      // finché è true compare la nota "Dati di esempio": mettere false quando i numeri sono quelli veri di Ballico
export const DATI = [
  { da: 0.4, a: 2.05, numero: '35', testo: 'anni di mestiere' },         // le tavole e la sega
  { da: 2.3, a: 4.2, numero: '12', testo: 'macchine in laboratorio' },   // la levigatura e la finitura
  // da 4,3 a 5,4 parla il nome: niente targhette. All'arrivo c'è l'armadio, che parla da solo
];
