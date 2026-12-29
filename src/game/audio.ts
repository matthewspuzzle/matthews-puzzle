// Every sound is synthesized: square/triangle beeps and crunchy low-res noise.
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let volume = 0.6;
let muted = false;

function ac() {
  if (!ctx) {
    try {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  if (ctx.state === "suspended") void ctx.resume();
  master!.gain.value = muted ? 0 : volume;
  return ctx;
}

export function setAudio(v: number, m: boolean) {
  volume = v;
  muted = m;
  if (master) master.gain.value = m ? 0 : v;
}

function tone(freq: number, dur: number, at = 0, type: OscillatorType = "square", vol = 0.12, slide?: number) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, at = 0, cutoff = 2000, vol = 0.2) {
  const c = ac();
  if (!c) return;
  const t = c.currentTime + at;
  const n = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const d = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++) {
    if (i % 6 === 0) v = Math.random() * 2 - 1; // sample-and-hold = 8-bit grit
    d[i] = v;
  }
  const s = c.createBufferSource();
  s.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(t);
}

const seq = (notes: number[], step: number, dur = step, type: OscillatorType = "square", vol = 0.1) =>
  notes.forEach((n, i) => n && tone(n, dur, i * step, type, vol));

let foot = 0;

export const sfx = {
  click: () => tone(660, 0.05, 0, "square", 0.08),
  tab: () => seq([440, 660], 0.035),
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
  deny: () => seq([160, 120], 0.08),
  swish: () => noise(0.12, 0, 5000, 0.08),
  knockWall: () => {
    // dull, dead stone: "tok"
    tone(190, 0.06, 0, "triangle", 0.45, 90);
    noise(0.04, 0, 700, 0.3);
  },
  knockDoor: () => {
    // hollow wood: knock, knock
    [0, 0.19].forEach((t) => {
      tone(330, 0.11, t, "triangle", 0.45, 180);
      tone(165, 0.14, t, "sine", 0.4);
      noise(0.03, t, 2400, 0.2);
    });
  },
  kickWall: () => {
    tone(90, 0.25, 0, "square", 0.25, 35);
    noise(0.18, 0, 500, 0.6);
  },
  kickDoor: () => {
    tone(150, 0.35, 0, "sawtooth", 0.25, 40);
    noise(0.4, 0, 3500, 0.55);
    noise(0.25, 0.14, 1200, 0.4);
  },
  gameOver: () => seq([392, 370, 349, 0, 262, 131], 0.2, 0.28),
  win: () => seq([523, 659, 784, 1047, 784, 1047, 1319], 0.11, 0.16),
  door: () => {
    noise(0.5, 0, 400, 0.4);
    seq([196, 247, 294, 392], 0.11, 0.14, "triangle", 0.2);
  },
  paper: () => [0, 0.07, 0.13].forEach((t) => noise(0.05, t, 7000, 0.12)),
  look: () => seq([880, 1175, 1480], 0.05, 0.06, "triangle", 0.15),
  remember: () => seq([587, 880], 0.07, 0.09),
  forget: () => seq([587, 392, 196], 0.06),
  add: () => seq([220, 220, 330, 440], 0.05, 0.04),
  retrieve: () => seq([523, 784, 1047], 0.06, 0.09, "triangle", 0.18),
  say: () => seq([300, 360, 320, 400], 0.06, 0.04),
  run: () => tone(440, 0.04, 0, "square", 0.06, 880),
  grab: () => tone(330, 0.05, 0, "square", 0.08, 500),
  snap: () => {
    noise(0.03, 0, 3000, 0.2);
    tone(250, 0.05, 0, "square", 0.1);
  },
};
