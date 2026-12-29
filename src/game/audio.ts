// Every sound, including the music, is synthesised at run time.
let ctx: AudioContext | null = null;
let sfxBus: GainNode;
let musicBus: GainNode;
const mix = { sfx: 0.6, sfxOn: true, music: 0.4, musicOn: true };

function audio(): AudioContext | null {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      sfxBus = ctx.createGain();
      musicBus = ctx.createGain();
      sfxBus.connect(ctx.destination);
      musicBus.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  sfxBus.gain.value = mix.sfxOn ? mix.sfx : 0;
  musicBus.gain.value = mix.musicOn ? mix.music : 0;
  return ctx;
}

export function setMix(next: Partial<typeof mix>) {
  Object.assign(mix, next);
  if (ctx) audio();
}

function tone(freq: number, dur: number, at = 0, type: OscillatorType = "square", vol = 0.12, to?: number, bus?: GainNode) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(bus ?? sfxBus);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, at = 0, cutoff = 2000, vol = 0.2, type: BiquadFilterType = "lowpass", bus?: GainNode) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + at;
  const n = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) {
    if (i % 6 === 0) v = Math.random() * 2 - 1;
    d[i] = v;
  }
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = type;
  f.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(bus ?? sfxBus);
  s.start(t);
}

const run = (notes: number[], dur: number, gap = dur, type: OscillatorType = "square", vol = 0.1) =>
  notes.forEach((f, i) => f && tone(f, dur, i * gap, type, vol));

let foot = 0;
export const sfx = {
  click: () => { tone(880, 0.03, 0, "square", 0.07); tone(440, 0.04, 0.025, "square", 0.06); },
  tab: () => run([440, 660], 0.035),
  up: () => tone(520, 0.07, 0, "square", 0.09, 1040),
  down: () => tone(780, 0.07, 0, "square", 0.09, 390),
  slide: (v: number) => tone(220 + v * 700, 0.03, 0, "square", 0.07),
  step: () => {
    foot ^= 1;
    noise(0.05, 0, foot ? 900 : 600, 0.22);
    tone(foot ? 130 : 105, 0.04, 0, "triangle", 0.15);
  },
  turn: () => tone(300, 0.04, 0, "triangle", 0.15),
  bump: () => tone(110, 0.12, 0, "square", 0.14, 60),
  deny: () => run([160, 120], 0.08),
  swish: () => noise(0.12, 0, 5000, 0.08),
  knockWall: () => { tone(190, 0.06, 0, "triangle", 0.45, 90); noise(0.04, 0, 700, 0.3); },
  knockDoor: () => [0, 0.19].forEach((t) => { tone(330, 0.11, t, "triangle", 0.45, 180); tone(165, 0.14, t, "sine", 0.4); noise(0.03, t, 2400, 0.2); }),
  kickWall: () => { tone(90, 0.25, 0, "square", 0.25, 35); noise(0.18, 0, 500, 0.6); },
  kickDoor: () => { tone(150, 0.35, 0, "sawtooth", 0.25, 40); noise(0.4, 0, 3500, 0.55); noise(0.25, 0.14, 1200, 0.4); },
  gameOver: () => run([392, 370, 349, 0, 262, 131], 0.2, 0.28),
  win: () => run([523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.16),
  door: () => { noise(0.5, 0, 400, 0.4); run([196, 247, 294, 392], 0.11, 0.14, "triangle", 0.2); },
  paper: () => [0, 0.07, 0.13].forEach((t) => noise(0.05, t, 7000, 0.12)),
  tear: () => [0, 0.03, 0.06, 0.09, 0.12].forEach((t) => noise(0.04, t, 4000, 0.3, "highpass")),
  look: () => run([880, 1175, 1480], 0.05, 0.06, "triangle", 0.15),
  remember: () => run([587, 880, 1175], 0.06, 0.07),
  forget: () => run([587, 392, 196], 0.06),
  add: () => run([220, 220, 330, 440], 0.05, 0.04),
  retrieve: () => run([523, 784, 1047], 0.06, 0.09, "triangle", 0.18),
  say: () => run([300, 360, 320, 400], 0.06, 0.04),
  run: () => tone(440, 0.04, 0, "square", 0.06, 880),
  // blocks
  grab: () => { tone(300, 0.04, 0, "square", 0.08, 620); noise(0.02, 0, 3000, 0.12); },
  near: () => tone(1250, 0.025, 0, "square", 0.06),
  snap: () => {
    // two-part "clack": the tab seating, then the pop
    noise(0.018, 0, 3500, 0.55, "highpass");
    tone(190, 0.05, 0, "square", 0.16, 90);
    tone(520, 0.07, 0.035, "sine", 0.45, 980);
    noise(0.015, 0.035, 5000, 0.3, "highpass");
  },
  trash: () => { tone(420, 0.12, 0, "square", 0.08, 90); noise(0.1, 0.02, 1500, 0.15); },
  // items
  pickup: () => run([660, 990], 0.05, 0.05, "square", 0.09),
  drop: () => { tone(170, 0.08, 0, "triangle", 0.35, 80); noise(0.05, 0, 900, 0.2); },
  open: () => run([262, 392, 523], 0.05, 0.05, "triangle", 0.2),
  equip: () => { noise(0.03, 0, 5000, 0.15); run([784, 1047, 1319], 0.04, 0.04); },
  // typewriter
  key: () => { noise(0.025, 0, 2500 + Math.random() * 2500, 0.55, "bandpass"); tone(120 + Math.random() * 60, 0.025, 0, "square", 0.1); },
  space: () => { noise(0.04, 0, 900, 0.35); tone(90, 0.04, 0, "triangle", 0.2); },
  bell: () => { tone(2093, 0.5, 0, "sine", 0.18); tone(3140, 0.3, 0, "sine", 0.07); },
  carriage: () => { for (let i = 0; i < 9; i++) noise(0.015, i * 0.025, 3000, 0.25, "bandpass"); tone(150, 0.08, 0.24, "square", 0.18, 70); },
  // drawing
  pencil: () => noise(0.035, 0, 3500 + Math.random() * 2000, 0.12, "bandpass"),
  erase: () => noise(0.06, 0, 900, 0.18),
  fill: () => tone(200, 0.16, 0, "square", 0.07, 900),
  splash: () => run([392, 0, 392, 523, 659, 784], 0.09, 0.09),
};

// ---------------------------------------------------------------- music
export type Track = "title" | "l1" | "l2" | "l3";
const N = (s: string) =>
  s.split(" ").map((n) => {
    if (n === ".") return 0;
    const m = /^([A-G])(#?)(\d)$/.exec(n)!;
    const semi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1] as "C"] + (m[2] ? 1 : 0);
    return 440 * 2 ** ((semi + 12 * (Number(m[3]) + 1) - 69) / 12);
  });

const TRACKS: Record<Track, { bpm: number; lead: number[]; bass: number[] }> = {
  title: {
    bpm: 112,
    lead: N("E5 . G5 . B5 . A5 G5 E5 . . . D5 . E5 . C5 . E5 . G5 . F#5 E5 D5 . . . B4 . D5 ."),
    bass: N("E3 . E3 . E3 . E3 . C3 . C3 . C3 . C3 . A2 . A2 . A2 . A2 . B2 . B2 . B2 . B2 ."),
  },
  l1: {
    bpm: 92,
    lead: N("A4 . . C5 . . E5 . D5 . . . . . . . G4 . . B4 . . D5 . C5 . . . . . . ."),
    bass: N("A2 . . . E3 . . . A2 . . . E3 . . . G2 . . . D3 . . . C3 . . . E3 . . ."),
  },
  l2: {
    bpm: 108,
    lead: N("D5 . F5 . A5 . F5 . D5 E5 F5 . E5 . . . C5 . E5 . G5 . E5 . C5 D5 E5 . D5 . . ."),
    bass: N("D3 . A2 . D3 . A2 . D3 . A2 . D3 . A2 . C3 . G2 . C3 . G2 . A#2 . F2 . A2 . E2 ."),
  },
  l3: {
    bpm: 124,
    lead: N("C5 G5 . C6 . G5 E5 . C4 . E4 . G4 . C5 . A#4 F5 . A#5 . F5 D5 . A#3 . D4 . F4 . A#4 ."),
    bass: N("C3 . C2 . C3 . C2 . C3 . C2 . C3 . C2 . A#2 . A#1 . A#2 . A#1 . G2 . G1 . G2 . B2 ."),
  },
};

let current: Track | null = null;
let timer = 0;
let beat = 0;
let nextAt = 0;

export function playMusic(track: Track) {
  if (current === track && timer) return;
  current = track;
  beat = 0;
  nextAt = 0;
  window.clearInterval(timer);
  timer = window.setInterval(() => {
    if (!ctx || ctx.state !== "running" || !current || !mix.musicOn) return;
    const t = TRACKS[current];
    const step = 30 / t.bpm;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.3) {
      const at = nextAt - ctx.currentTime;
      const lead = t.lead[beat % t.lead.length];
      const bass = t.bass[beat % t.bass.length];
      if (lead) {
        tone(lead, step * 1.6, at, "square", 0.045, undefined, musicBus);
        tone(lead, step, at + step * 1.5, "square", 0.012, undefined, musicBus);
      }
      if (bass) tone(bass, step * 1.7, at, "triangle", 0.17, undefined, musicBus);
      if (beat % 4 === 2) noise(0.03, at, 6000, 0.05, "highpass", musicBus);
      beat++;
      nextAt += step;
    }
  }, 100);
}

export function unlockAudio() {
  audio();
}
