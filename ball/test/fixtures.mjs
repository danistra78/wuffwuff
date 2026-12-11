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
