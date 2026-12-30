// Fifty pieces for the shop's wireless, all synthesised at run time.
//
// 18 are short chiptune arrangements of public-domain works. Barber's Adagio,
// Orff's O Fortuna, Vaughan Williams' The Lark Ascending and Shostakovich's
// Waltz No. 2 may still be in copyright where the game is sold, so their four
// places are taken by in-house pieces of a similar mood. The other 28 are ours.
export type Note = [freq: number, at: number, len: number];
export type Tune = { title: string; by: string; bpm: number; length: number; lead: Note[]; bass: Note[] };

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const midi = (n: string) => {
  const m = /^([A-G])([#b]?)(\d)$/.exec(n)!;
  return SEMI[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + 12 * (Number(m[3]) + 1);
};

/** "E5:2 r:1 F5" — a note or rest and its length in eighths (one, unless said). */
function line(score: string) {
  let at = 0;
  const notes: Note[] = [];
  for (const token of score.trim().split(/\s+/)) {
    const [n, l] = token.split(":");
    const len = Number(l ?? 1);
    if (n !== "r") notes.push([hz(midi(n)), at, len]);
    at += len;
  }
  return { notes, length: at };
}

/** A left hand under the tune: one root a bar, walked, waltzed or held. */
function under(roots: string, bar: number, length: number) {
  const list = roots.split(" ");
  const notes: Note[] = [];
  for (let at = 0, n = 0; at < length; at += bar, n++) {
    const root = list[n % list.length];
    if (root === "r") continue;
    const m = midi(root);
    if (bar === 6) notes.push([hz(m), at, 2], [hz(m + 7), at + 2, 1.5], [hz(m + 7), at + 4, 1.5]);
    else for (let i = 0; i < bar; i += 2) notes.push([hz(m + (i % 4 ? 7 : 0)), at + i, 1.8]);
  }
  return notes;
}

const piece = (title: string, by: string, bpm: number, score: string, roots: string, bar = 8): Tune => {
  const { notes, length } = line(score);
  return { title, by, bpm, length, lead: notes, bass: under(roots, bar, length) };
};

const CLASSICS: Tune[] = [
  piece("Symphony No. 5", "Beethoven", 200, "r G4 G4 G4 Eb4:4 r F4 F4 F4 D4:4 r G4 G4 G4 Eb4 Ab4 Ab4 Ab4 G4 Eb5 Eb5 Eb5 C5:4 r G4 G4 G4 D4 Ab4 Ab4 Ab4 G4 F5 F5 F5 D5:4 r G5 G5 F5 Eb5:4 C5:4", "C3 G2 C3 C3 G2 G2"),
  piece("Ode to Joy", "Beethoven", 120, "E5:2 E5:2 F5:2 G5:2 G5:2 F5:2 E5:2 D5:2 C5:2 C5:2 D5:2 E5:2 E5:3 D5 D5:4 E5:2 E5:2 F5:2 G5:2 G5:2 F5:2 E5:2 D5:2 C5:2 C5:2 D5:2 E5:2 D5:3 C5 C5:4 D5:2 D5:2 E5:2 C5:2 D5:2 E5 F5 E5:2 C5:2 D5:2 E5 F5 E5:2 D5:2 C5:2 D5:2 G4:4", "C3 G2 C3 G2 C3 G2 C3 C3 G2 C3 G2 G2"),
  piece("Spring, The Four Seasons", "Vivaldi", 112, "E5:2 G#5:2 G#5:2 G#5:2 F#5 E5 B5:6 B5 A5 G#5:2 G#5:2 G#5:2 F#5 E5 B5:6 B5 A5 G#5:2 A5 B5 A5:2 G#5:2 F#5:4 D#5:2 B4:4", "E3 E3 E3 E3 B2 E3"),
  piece("Canon in D", "Pachelbel", 108, "F#5:4 E5:4 D5:4 C#5:4 B4:4 A4:4 B4:4 C#5:4 D5:2 F#5:2 A5:2 G5:2 F#5:2 D5:2 F#5:2 E5:2 D5:2 B4:2 D5:2 A5:2 G5:2 B5:2 A5:2 G5:2", "D3 A2 B2 F#2 G2 D2 G2 A2", 4),
  piece("Eine kleine Nachtmusik", "Mozart", 208, "G5:2 r D5 G5:2 r D5 G5 D5 G5 B5 D6:2 r:2 C6:2 r A5 C6:2 r A5 C6 A5 F#5 A5 D5:2 r:2 G5:2 r:2 G5:3 B5 A5 G5 G5:2 F#5 F#5:3 A5 C6 F#5 A5 G5 G5:2 r:4", "G2 G2 D3 D3 G2 D3 D3 G2"),
  piece("Clair de Lune", "Debussy", 92, "r:2 G#5:4 F5:10 D#5:2 F5:2 D#5:2 C#5:12 D#5:2 C#5:2 C5:2 C#5:2 C5:2 A#4:12 C5:2 A#4:2 G#4:2 A#4:2 G#4:2 F#4:10 r:4", "C#3 C#3 G#2 A#2 F#2 G#2 C#3 r", 8),
  piece("Gymnopédie No. 1", "Satie", 144, "r:24 r:2 F#5:2 A5:2 G5:2 F#5:2 C#5:2 B4:2 C#5:2 D5:2 A4:6 F#4:18 r:8 F#5:2 A5:2 G5:2 F#5:2 C#5:2 B4:2 C#5:2 D5:2 A4:6 C#5:6 F#5:6 E4:12 r:2", "G2 D2", 6),
  piece("Morning Mood, Peer Gynt", "Grieg", 168, "B5 G#5 F#5 E5 F#5 G#5 B5 G#5 F#5 E5 F#5 G#5 F#5 G#5 B5 G#5 B5 C#6 G#5 C#6 B5 G#5 F#5 E5:6 r:3 G#5 E5 D#5 C#5 D#5 E5 G#5 E5 D#5 C#5:4 r:4", "E3 E3 E3 G#2 C#3 E3 B2 E3", 6),
  piece("Ride of the Valkyries", "Wagner", 224, "F#4 B4:2 F#4 B4:2 D5:6 B4:4 r:2 A4 D5:2 A4 D5:2 F#5:6 D5:4 r:2 C#5 F#5:2 C#5 F#5:2 A5:6 F#5:4 r:2 D5 F#5:2 D5 F#5:2 B5:6 F#5:6", "B2 B2 D3 D3 F#2 F#2 B2 B2", 6),
  piece("Radetzky March", "J. Strauss", 208, "A4 A4 A4:2 A4 A4 A4:2 A4 A4 D5:2 F#5:2 A5:2 F#5 G5 A5:2 A5:2 A5:2 A5 B5 G5:2 G5:2 G5:2 F#5 G5 F#5:2 F#5:2 F#5:2 E5 F#5 E5:2 A4:2 C#5:2 E5:2 D5:4 r:4", "D3 D3 D3 D3 A2 D3 A2 D3"),
  piece("William Tell Overture", "Rossini", 264, "B4 B4 B4:2 B4 B4 B4:2 B4 B4 E5:2 F#5:2 G#5:2 B4 B4 B4:2 B4 B4 E5:2 G#5:2 G#5:2 F#5:2 D#5:2 B4:2 B4 B4 B4:2 B4 B4 B4:2 B4 B4 E5:2 F#5:2 G#5:2 E5 G#5 B5:6 A5 G#5 F#5 E5:2 G#5:2 E5:2", "E3 E3 E3 B2 E3 E3 B2 E3"),
  piece("Jupiter, The Planets", "Holst", 116, "E4 G4 A4:4 C5:2 B4:3 G4 C5 D5 C5:2 B4:2 A4:2 B4:2 A4:2 G4:4 E4 G4 A4:4 C5:2 B4:3 D5 E5 G5 E5:2 D5:2 C5:2 D5:2 E5:4 G5 E5 D5:4 D5:4 C5:2 E5:2 D5:2 C5:2 A4:4", "A2 C3 F2 C3 G2 A2 C3 G2"),
  piece("Also sprach Zarathustra", "R. Strauss", 120, "C4:8 G4:8 C5:10 E5:2 Eb5:12 r:4 C4:8 G4:8 C5:10 Eb5:2 E5:12 r:4 F5:8 A5:4 C6:12 r:4", "C2 C2 C2 C2 G2 C2"),
  piece("Hallelujah, Messiah", "Handel", 184, "D5:3 A4 B4:2 A4:2 r:2 D5:3 A4 B4:2 A4:2 r:2 D5:2 D5 D5 B4:2 A4:2 D5:2 D5 D5 B4:2 A4:2 D5:2 D5 D5 C#5:2 D5:2 E5:8 A4:4 B4:4 C#5:4 D5:8", "D3 D3 A2 D3 G2 D3 A2 D3"),
  piece("Quando me'n vo', La bohème", "Puccini", 120, "B5:4 A#5 A5 G#5:4 E5:2 C#5:4 B4:2 B4:6 E5:2 F#5:2 G#5:2 B5:4 A5:2 A5:6 C#5:2 D#5:2 E5:2 G#5:4 F#5:2 E5:6 D#5:2 C#5:2 B4:2 E5:12", "E3 A2 B2 E3 E3 F#2 B2 E3", 6),
  piece("Wanderer Fantasy", "Schubert", 176, "C5:3 C5 C5:2 C5:3 C5 C5:2 C5:2 C5:2 D5:4 E5:3 E5 E5:2 E5:3 E5 E5:2 F5:2 E5:2 D5:4 G5:3 G5 G5:2 A5:2 G5:2 F5:2 E5:4 D5:4 C5:6 r:2", "C3 C3 G2 C3 F2 G2 C3 C3"),
  piece("Nocturne Op. 9 No. 2", "Chopin", 132, "Bb4:2 G5:8 F5:2 G5:2 F5:6 Eb5:4 Bb4:2 G5:4 C5:2 C6:4 G5:2 Bb5:6 Ab5:4 G5:2 F5:6 G5:4 D5:2 Eb5:6 C5:6 Bb4:2 D6:2 C6:2 Bb5 Ab5 G5 Ab5 C5 D5 Eb5:8", "Eb2 Bb2 C3 G2 Ab2 Bb2 Eb2 Eb2", 6),
  piece("Sonata in C, K. 545", "Mozart", 208, "C5:4 E5:2 G5:2 B4:3 C5 D5 C5 r:2 A5:4 G5:2 C6:2 G5:4 F5 G5 F5 E5 F5:2 E5:2 r:2 A4 B4 C5 D5 E5 F5 G5 A5 G5 F5 E5 D5 C5 B4 C5 E5 G5 E5 C5:4", "C3 C3 G2 C3 F2 C3 F2 C3"),
];

// ---------------------------------------------------------------- in-house
// Each is a key, a mood, a chord walk and a motif of its own, given in scale steps.
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11], penta: [0, 2, 4, 7, 9, 12, 14] };
type Own = [title: string, key: string, scale: keyof typeof SCALES, bpm: number, bar: 6 | 8, chords: string, motif: string];

function compose([title, key, scale, bpm, bar, chords, motif]: Own): Tune {
  const steps = SCALES[scale];
  const root = midi(key);
  const pitch = (d: number) => root + 12 * Math.floor(d / 7) + steps[((d % 7) + 7) % 7];
  const walk = chords.split("").map(Number);
  // "0.2 4" — scale steps with lengths after a dot
  const cell = motif.split(" ").map((t) => t.split(":"));
  const lead: Note[] = [];
  let at = 0;
  for (let turn = 0; turn < 2; turn++)
    walk.forEach((chord, n) => {
      let used = 0;
      for (let k = 0; used < bar; k++) {
        // every other bar answers the motif backwards; the second time round climbs a third
        const [d, l] = cell[n % 2 ? cell.length - 1 - (k % cell.length) : k % cell.length];
        const len = Math.min(Number(l ?? 1), bar - used);
        const closing = n === walk.length - 1 && used + len >= bar;
        if (d !== "r") lead.push([hz(pitch(closing && turn ? 0 : chord + Number(d) + (turn && n % 4 === 2 ? 2 : 0)) + 12), at + used, len]);
        used += len;
      }
      at += bar;
    });
  const bass: Note[] = [];
  for (let n = 0; n * bar < at; n++) {
    const low = pitch(walk[n % walk.length]) - 24;
    if (bar === 6) bass.push([hz(low), n * bar, 2], [hz(low + 7), n * bar + 2, 1.5], [hz(low + 12), n * bar + 4, 1.5]);
    else for (let i = 0; i < 8; i += 2) bass.push([hz(low + [0, 7, 12, 7][i / 2]), n * bar + i, bpm < 100 ? 2 : 1.6]);
  }
  return { title, by: "Lender's Wireless", bpm, length: at, lead, bass };
}

// the four stand-ins sit in the places of the works named above
const STAND_INS: Own[] = [
  ["Long Bows in an Empty Room", "Bb3", "minor", 66, 8, "05362540", "0:4 1:2 2:2 4:6 2:2"],
  ["The Wheel Turns on the Guild", "D4", "minor", 172, 6, "00564400", "4:2 4 5 4:2"],
  ["Lark over the Rooftops", "E4", "penta", 88, 6, "03140520", "0 1 2 4 5:2"],
  ["Waltz for the Last Customer", "C4", "minor", 156, 6, "03640540", "4:3 2 1 0"],
];
const OURS: Own[] = [
  ["Nadir Morning", "G3", "major", 112, 8, "03405340", "0 2 4:2 2 4 7:2"],
  ["Kettle on the Ring", "F3", "major", 104, 8, "05140340", "4 2 0 2 4:2 r:2"],
  ["Dust on the Index", "D4", "dorian", 88, 8, "03036430", "0:2 2 3 4:3 r"],
  ["Pigeons at Noon", "A3", "penta", 126, 8, "03420340", "0 1 2 1 4:2 2:2"],
  ["The Till Drawer", "C4", "major", 132, 8, "04530340", "7 r 4 r 2 4 0:2"],
  ["Ms. Lang's Margin", "E4", "minor", 80, 6, "05340640", "4:3 3 2 1"],
  ["Mr. Jimmy Takes the Stairs", "Bb3", "major", 144, 8, "04350140", "0 1 2 3 4 r 4 r"],
  ["Stamp and Seal", "G3", "minor", 100, 8, "00430040", "0 0 r 0 3:2 2:2"],
  ["Rain on Blade Street", "B3", "minor", 76, 6, "05260540", "2:2 4 6:2 4"],
  ["Lamp Oil", "D4", "lydian", 92, 8, "01014010", "0:2 3:2 4 3 2:2"],
  ["Second-hand Atlas", "F3", "lydian", 108, 8, "03104130", "4 5 4 2 0:4"],
  ["Ledger Balanced", "A3", "major", 120, 8, "03045430", "2 2 4 2 7:2 4:2"],
  ["The Grey Coat Waits", "C4", "minor", 68, 8, "06560640", "0:6 1:2 r:2 0:2 -1:4"],
  ["Exact Change", "Eb3", "minor", 96, 8, "03403540", "4:2 r 4 3 r 2:2"],
  ["A Page Gone Blank", "F#3", "minor", 72, 6, "02520640", "7:4 6:2"],
  ["Curtains for Mrs. Lin", "E3", "major", 116, 6, "03140340", "0:2 2:2 4:2"],
  ["Exam at Nine", "A3", "minor", 168, 8, "05340540", "0 2 4 2 0 2 4 7"],
  ["Festival Lanterns", "D4", "penta", 138, 8, "02430240", "4:2 2 4 5:2 4 2"],
  ["Night Window", "Ab3", "major", 74, 6, "05340140", "4:2 5 4 2:2"],
  ["The Three Other Lenders", "G3", "dorian", 128, 8, "06036460", "0 r 2 3 r 3 2 0"],
  ["Scales and Weights", "C4", "major", 122, 8, "01234540", "0 1 2 3 4 3 2 1"],
  ["Bicycle Delivery", "Bb3", "major", 150, 8, "03430340", "4 4 2 4 5 4 2:2"],
  ["Under the Floorboards", "D4", "minor", 84, 8, "05060540", "-3:3 0 1:2 -1:2"],
  ["Sunday Stocktake", "F3", "major", 98, 6, "05140540", "2:3 1 0 2"],
  ["The Upstairs Office", "E3", "dorian", 90, 8, "03063040", "0:2 r:2 4:2 r 3"],
  ["Letters Unsent", "B3", "minor", 70, 6, "03640240", "2:3 4 3 2"],
  ["Closing at Six", "C4", "major", 86, 8, "34253040", "4:4 2:2 0:2"],
  ["Rent on Friday", "G3", "minor", 118, 8, "04340540", "0 3 4 3 r 3 2:2"],
];

/** In broadcast order: the listed works (or their stand-ins), then ours. */
export const TRACKS: Tune[] = (() => {
  const list = [...CLASSICS];
  [8, 10, 17, 21].forEach((place, n) => list.splice(place, 0, compose(STAND_INS[n])));
  return [...list, ...OURS.map(compose)];
})();
