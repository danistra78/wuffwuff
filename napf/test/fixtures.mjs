// Von Hand gebaute Rätsel; jedes hat unter «alle Felder füllen» genau eine Lösung.
// Zellen = Zeile*n + Spalte, solution[k] = Weg von Paar k, Hund → Napf.

// 4×4:  Hund/Napf 0 = 14 → 10, Paar 1 = 0 → 6
export const P4 = {
  id: 'test-4',
  n: 4,
  pairs: [[14, 10], [0, 6]],
  solution: [[14, 15, 11, 10], [0, 4, 8, 12, 13, 9, 5, 1, 2, 3, 7, 6]],
};

// 5×5, drei Paare
export const P5 = {
  id: 'test-5',
  n: 5,
  pairs: [[10, 14], [12, 13], [1, 18]],
  solution: [
    [10, 15, 20, 21, 22, 23, 24, 19, 14],
    [12, 7, 2, 3, 4, 9, 8, 13],
    [1, 0, 5, 6, 11, 16, 17, 18],
  ],
};
