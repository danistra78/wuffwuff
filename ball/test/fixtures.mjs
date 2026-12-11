// Testrätsel von Hand gebaut: Zelle i = row*n + col; Richtung 0 rechts, 1 runter, 2 links, 3 hoch.
// Spiegelstellung 0 = '/', 1 = '\'.

// 4×4, 1 Ball, 2 Spiegel, 1 Busch.
// Ball 0 wirft von links in Zeile 1: Spiegel 5 ('\') lenkt runter, Spiegel 9 ('/') lenkt nach links zum Doggy 8.
// Mit '/' auf Spiegel 5 fliegt der Ball hoch in den Busch 1.
export const P4 = {
  id: '4-test', n: 4,
  balls: [{ side: 0, i: 1, dog: 8 }],
  mirrors: [5, 9],
  bushes: [1],
  solution: [1, 0],
  start: [0, 0],
  depth: 0,
};

// 6×6, 2 Bälle, ein Spiegel (14) wird von beiden getroffen.
// Ball 0 wirft von links in Zeile 2, Ball 1 von oben über Spalte 2. Mit '\' fliegt Ball 0 runter zum Doggy 32,
// Ball 1 nach rechts zum Doggy 17. Mit '/' fliegt Ball 0 oben aus dem Gitter (genau dort, wo Werfer 1 steht).
export const P6 = {
  id: '6-test', n: 6,
  balls: [{ side: 0, i: 2, dog: 32 }, { side: 1, i: 2, dog: 17 }],
  mirrors: [14],
  bushes: [7],
  solution: [1],
  start: [0],
  depth: 0,
};

// Wie P4, aber mit einem dritten Spiegel (14) abseits jedes Ballwegs: beide Stellungen lösen, also zwei Lösungen.
export const P4U = { ...P4, id: '4-unused', mirrors: [5, 9, 14], solution: [1, 0, 0], start: [0, 0, 0] };

// Aus dem Generator eingefroren (6.json, Seed 1): Tiefe 1, Schritt 3 braucht eine Fallunterscheidung.
export const D1 = { id: '6-003', n: 6, balls: [{ side: 2, i: 0, dog: 23 }, { side: 0, i: 1, dog: 20 }],
  mirrors: [4, 9, 21, 22], bushes: [17], solution: [0, 1, 0, 1], start: [0, 0, 1, 1], depth: 1 };

// Aus dem Generator eingefroren (6.json, Seed 1): erster 💡-Schritt ab start gehört zu Ball 1.
export const G1 = { id: '6-001', n: 6, balls: [{ side: 1, i: 1, dog: 10 }, { side: 2, i: 4, dog: 33 }],
  mirrors: [1, 4, 28, 34], bushes: [21, 26, 27], solution: [1, 1, 0, 0], start: [1, 1, 1, 1], depth: 0 };

// Aus dem Generator eingefroren (9.json, Seed 1): 9×9, 3 Bälle, 14 Spiegel.
export const P9 = { id: '9-060', n: 9,
  balls: [{ side: 1, i: 1, dog: 59 }, { side: 2, i: 3, dog: 74 }, { side: 1, i: 4, dog: 24 }],
  mirrors: [2, 3, 20, 30, 31, 34, 46, 48, 49, 52, 56, 58, 75, 76], bushes: [38, 40],
  solution: [0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0], start: [1, 1, 1, 1, 0, 1, 1, 1, 0, 0, 1, 0, 0, 1], depth: 1 };

// 4×4, zwei Wege zum Doggy 6: über 1 und 2 (5 '/') oder über 9 und 10 (5 '\'). Mehrdeutig, nicht logisch lösbar.
export const P4TWO = { id: '4-two', n: 4, balls: [{ side: 0, i: 1, dog: 6 }], mirrors: [1, 2, 5, 9, 10],
  bushes: [], solution: [0, 1, 0, 0, 0], start: [1, 1, 1, 1, 1], depth: 0 };
