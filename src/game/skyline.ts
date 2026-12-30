// Pixel skylines of well-known cities. A city is matched by coordinates, so it
// works however the place was named or found. Landmarks are drawn on a canvas
// 100 units tall, standing on y = 0, centred on x = 0.
export type Pen = {
  /** Block from x-w/2, rising from y to y+h. */
  box(x: number, w: number, h: number, y?: number): void;
  /** Tapered block: width w0 at the bottom, w1 at the top. */
  taper(x: number, w0: number, w1: number, h: number, y?: number): void;
  dome(x: number, r: number, y: number): void;
  disc(x: number, y: number, r: number): void;
  line(x0: number, y0: number, x1: number, y1: number): void;
  ring(x: number, y: number, r: number): void;
};
type Draw = (p: Pen) => void;

const spire = (p: Pen, x: number, y: number, h: number) => p.line(x, y, x, y + h);
const hill = (p: Pen, x: number, w: number, h: number) => p.taper(x, w, w * 0.15, h);
const palm = (p: Pen, x: number, h: number) => {
  p.line(x, 0, x + 2, h);
  for (const [dx, dy] of [[-7, -2], [7, -2], [-5, 4], [5, 4]]) p.line(x + 2, h, x + 2 + dx, h + dy);
};

const L: Record<string, Draw> = {
  eiffel: (p) => { p.taper(-9, 7, 4, 22); p.taper(9, 7, 4, 22); p.box(0, 24, 3, 20); p.taper(0, 18, 8, 22, 23); p.box(0, 12, 2, 44); p.taper(0, 8, 2, 40, 46); spire(p, 0, 86, 9); },
  arc: (p) => { p.box(-7, 6, 22); p.box(7, 6, 22); p.box(0, 22, 8, 20); },
  bigben: (p) => { p.box(0, 10, 58); p.box(0, 14, 12, 52); p.taper(0, 12, 2, 18, 64); spire(p, 0, 82, 8); p.box(19, 28, 18); for (let x = 8; x <= 32; x += 6) spire(p, x, 18, 7); },
  eye: (p) => { p.ring(0, 34, 26); for (let a = 0; a < 8; a++) p.line(0, 34, Math.cos((a * Math.PI) / 4) * 26, 34 + Math.sin((a * Math.PI) / 4) * 26); p.line(-10, 0, 0, 34); p.line(10, 0, 0, 34); },
  shard: (p) => { p.taper(0, 18, 1, 90); },
  empire: (p) => { p.box(0, 22, 40); p.box(0, 16, 20, 40); p.box(0, 10, 12, 60); p.box(0, 5, 8, 72); spire(p, 0, 80, 18); },
  chrysler: (p) => { p.box(0, 14, 56); p.dome(0, 7, 56); p.dome(0, 5, 63); p.dome(0, 3, 68); spire(p, 0, 70, 16); },
  liberty: (p) => { p.box(0, 18, 8); p.box(0, 10, 14, 8); p.taper(0, 11, 4, 20, 22); p.disc(0, 45, 3); p.line(2, 38, 9, 54); p.box(9, 3, 4, 54); p.line(-4, 50, 4, 50); },
  tokyotower: (p) => { p.taper(0, 28, 6, 46); p.box(0, 12, 4, 30); p.box(0, 9, 4, 50); p.taper(0, 6, 2, 26, 46); spire(p, 0, 72, 14); },
  skytree: (p) => { p.taper(0, 12, 5, 62); p.box(0, 11, 5, 56); p.box(0, 8, 4, 70); p.box(0, 3, 14, 70); spire(p, 0, 84, 15); },
  fuji: (p) => { p.taper(0, 90, 14, 40); },
  ifc: (p) => { p.box(0, 14, 70); p.taper(0, 14, 9, 10, 70); for (let x = -4; x <= 4; x += 4) spire(p, x, 80, 6); },
  bankofchina: (p) => { p.box(0, 14, 44); p.taper(-3, 8, 1, 30, 44); p.box(3, 7, 14, 44); spire(p, -3, 74, 18); spire(p, 3, 58, 16); },
  peak: (p) => { hill(p, -6, 80, 30); hill(p, 22, 60, 22); },
  taipei101: (p) => { p.taper(0, 20, 14, 18); for (let i = 0; i < 7; i++) p.taper(0, 11, 16, 8, 18 + i * 8.5); p.box(0, 8, 7, 78); spire(p, 0, 85, 13); },
  pearl: (p) => { p.line(-9, 0, 0, 24); p.line(9, 0, 0, 24); p.box(0, 3, 70); p.disc(0, 28, 9); p.disc(0, 58, 6); p.disc(0, 73, 2.5); spire(p, 0, 75, 20); },
  shtower: (p) => { p.taper(0, 17, 8, 90); spire(p, 2, 90, 6); },
  opener: (p) => { p.taper(0, 16, 10, 74); p.box(0, 4, 8, 74); },
  cctv: (p) => { p.box(-10, 9, 46); p.box(10, 9, 36); p.box(0, 29, 9, 42); },
  temple: (p) => { p.box(0, 36, 5); p.box(0, 24, 9, 5); p.taper(0, 34, 18, 6, 14); p.box(0, 18, 7, 20); p.taper(0, 27, 14, 6, 27); p.box(0, 14, 6, 33); p.taper(0, 21, 2, 11, 39); spire(p, 0, 50, 5); },
  marina: (p) => { for (const x of [-15, 0, 15]) p.taper(x, 11, 8, 52); p.taper(2, 48, 54, 5, 52); },
  burj: (p) => { p.taper(0, 20, 12, 28); p.taper(1, 12, 8, 24, 28); p.taper(0, 8, 5, 20, 52); p.taper(0, 4, 2, 14, 72); spire(p, 0, 86, 14); },
  sail: (p) => { p.line(-8, 0, -8, 70); for (let y = 0; y < 62; y += 1) p.box(-8 + Math.sin((y / 62) * Math.PI * 0.8 + 0.6) * 8, Math.sin((y / 62) * Math.PI * 0.8 + 0.6) * 16, 1, y); },
  opera: (p) => { p.box(0, 62, 7); for (const [x, w, h] of [[-20, 17, 22], [-7, 21, 34], [8, 19, 28], [22, 13, 17]]) for (let y = 0; y < h; y++) { const f = y / h; const left = x - w / 2 + w * f * f; const right = x + w / 2 + 3 * f; p.box((left + right) / 2, Math.max(1, right - left), 1, 7 + y); } },
  harbour: (p) => { let prev = 8; for (let x = -34; x <= 34; x++) { const y = 8 + 30 * (1 - (x / 34) ** 2); p.line(x, prev, x + 1, y); prev = y; if (x % 6 === 0) p.line(x, 16, x, y); } p.box(0, 84, 3, 14); p.box(-36, 7, 30); p.box(36, 7, 30); },
  goldengate: (p) => { p.box(0, 100, 3, 14); for (const x of [-24, 24]) { p.box(x - 3, 2.5, 66); p.box(x + 3, 2.5, 66); for (const y of [30, 46, 63]) p.box(x, 8, 2.5, y); } for (let x = -50; x <= 50; x += 2) { const y = Math.abs(x) <= 24 ? 22 + 44 * (x / 24) ** 2 : 66 - ((Math.abs(x) - 24) / 26) * 50; p.line(x, y, x + 1, y); if (x % 6 === 0) p.line(x, 16, x, y); } },
  pyramid: (p) => { p.taper(0, 24, 2, 70); spire(p, 0, 70, 8); },
  willis: (p) => { p.box(0, 18, 50); p.box(-3, 12, 18, 50); p.box(-6, 6, 14, 68); spire(p, -8, 82, 14); spire(p, -4, 82, 12); },
  hancock: (p) => { p.taper(0, 18, 11, 66); p.line(-9, 0, 7, 33); p.line(9, 0, -7, 33); spire(p, -3, 66, 14); spire(p, 3, 66, 14); },
  hollywood: (p) => { hill(p, 0, 96, 34); for (let x = -18; x <= 18; x += 5) p.box(x, 3, 5, 24); },
  cityhall: (p) => { p.box(0, 24, 26); p.box(0, 14, 20, 26); p.taper(0, 12, 2, 12, 46); },
  palms: (p) => { palm(p, -14, 34); palm(p, 0, 42); palm(p, 14, 28); },
  cntower: (p) => { p.taper(0, 9, 4, 60); p.disc(0, 62, 5); p.box(0, 16, 5, 58); p.box(0, 3, 16, 66); spire(p, 0, 82, 16); },
  dome: (p) => { p.box(0, 34, 10); p.dome(0, 18, 10); },
  needle: (p) => { p.line(-9, 0, -1, 40); p.line(9, 0, 1, 40); p.box(0, 4, 66); p.taper(0, 8, 26, 5, 66); p.taper(0, 26, 6, 6, 71); spire(p, 0, 77, 16); },
  petronas: (p) => { for (const x of [-11, 11]) { p.box(x, 13, 46); p.box(x, 10, 16, 46); p.box(x, 7, 10, 62); p.taper(x, 6, 1, 8, 72); spire(p, x, 80, 14); } p.box(0, 11, 3, 40); p.line(-6, 26, 0, 40); p.line(6, 26, 0, 40); },
  watarun: (p) => { p.taper(0, 28, 16, 18); p.taper(0, 16, 6, 38, 18); spire(p, 0, 56, 14); for (const x of [-20, 20]) { p.taper(x, 12, 4, 24); spire(p, x, 24, 8); } },
  namsan: (p) => { hill(p, 0, 80, 34); p.box(0, 4, 40, 30); p.disc(0, 62, 5); p.box(0, 12, 3, 66); spire(p, 0, 70, 24); },
  kremlin: (p) => { for (const [x, h, r] of [[-15, 28, 6], [0, 46, 8], [15, 32, 6]]) { p.box(x, r * 1.4, h); p.disc(x, h + r * 0.8, r); p.taper(x, r, 0.5, r, h + r * 1.3); spire(p, x, h + r * 2, 6); } p.box(0, 46, 14); },
  colosseum: (p) => { p.box(-6, 40, 32); p.box(20, 14, 22); for (let x = -23; x <= 25; x += 7) for (const y of [5, 17]) if (x < 13 || y < 17) { p.line(x, y + 30, x, y + 30); } },
  stpeters: (p) => { p.box(0, 46, 16); p.box(0, 24, 14, 16); p.dome(0, 14, 30); p.box(0, 4, 8, 43); spire(p, 0, 51, 7); },
  brandenburg: (p) => { for (let x = -18; x <= 18; x += 9) p.box(x, 4, 24); p.box(0, 44, 6, 24); p.box(0, 24, 5, 30); p.taper(0, 8, 3, 8, 35); },
  fernseh: (p) => { p.taper(0, 7, 3, 62); p.disc(0, 66, 8); p.box(0, 3, 10, 72); spire(p, 0, 82, 17); },
  sagrada: (p) => { for (const [x, h] of [[-14, 50], [-6, 66], [6, 66], [14, 50]]) { p.taper(x, 7, 3, h); p.disc(x, h + 2, 2); } p.box(0, 34, 24); spire(p, 0, 24, 58); },
  canal: (p) => { [30, 38, 26, 34, 29].forEach((h, i) => { const x = (i - 2) * 11; p.box(x, 10, h); if (i % 2) p.taper(x, 10, 1, 9, h); else { p.box(x, 6, 4, h); p.box(x, 3, 4, h + 4); } }); },
  hagia: (p) => { p.box(0, 40, 16); p.dome(0, 18, 16); p.dome(-18, 8, 14); p.dome(18, 8, 14); spire(p, 0, 34, 7); for (const x of [-31, 31]) { p.box(x, 3.5, 54); p.taper(x, 4, 0.5, 12, 54); p.box(x, 6, 2, 40); } },
  pyramids: (p) => { p.taper(-16, 56, 1, 42); p.taper(18, 44, 1, 32); p.taper(38, 24, 1, 18); },
  christ: (p) => { hill(p, 0, 60, 48); p.box(0, 4, 22, 46); p.box(0, 26, 3, 60); p.disc(0, 71, 3); },
  sugarloaf: (p) => { p.dome(0, 16, 24); p.box(0, 32, 24); p.dome(28, 12, 2); },
  gateway: (p) => { p.box(-13, 12, 34); p.box(13, 12, 34); p.box(0, 16, 12, 24); p.dome(0, 9, 36); for (const x of [-17, -9, 9, 17]) { p.dome(x, 3, 34); spire(p, x, 36, 5); } },
  indiagate: (p) => { p.box(-10, 10, 38); p.box(10, 10, 38); p.box(0, 30, 14, 34); p.box(0, 22, 6, 48); p.dome(0, 6, 54); },
  angel: (p) => { p.box(0, 16, 8); p.box(0, 6, 54, 8); p.box(0, 10, 3, 62); p.disc(0, 71, 2.5); p.line(-8, 76, 0, 68); p.line(8, 76, 0, 68); },
  canton: (p) => { for (let y = 0; y < 76; y++) p.box(0, 5 + 14 * ((y - 46) / 46) ** 2, 1, y); spire(p, 0, 76, 22); },
  pingan: (p) => { p.taper(0, 18, 9, 72); p.taper(0, 9, 1, 16, 72); spire(p, 0, 88, 10); },
  sky85: (p) => { p.box(-9, 9, 34); p.box(9, 9, 34); p.box(0, 27, 14, 34); p.box(0, 14, 28, 48); p.taper(0, 14, 3, 10, 76); spire(p, 0, 86, 12); },
  obelisk: (p) => { p.taper(0, 9, 5, 66); p.taper(0, 5, 0.5, 8, 66); },
  capitol: (p) => { p.box(0, 56, 16); p.box(0, 24, 12, 16); p.dome(0, 12, 28); p.box(0, 5, 6, 39); spire(p, 0, 45, 8); },
  stratosphere: (p) => { p.taper(0, 14, 5, 68); p.box(0, 15, 8, 68); p.taper(0, 13, 5, 5, 76); spire(p, 0, 81, 16); },
  clocktower: (p) => { p.box(0, 11, 52); p.box(0, 15, 4, 42); p.taper(0, 13, 2, 14, 52); spire(p, 0, 66, 8); },
  almudena: (p) => { p.box(0, 34, 18); p.dome(0, 10, 18); for (const x of [-20, 20]) { p.box(x, 8, 32); p.taper(x, 8, 1, 14, 32); } },
  parthenon: (p) => { hill(p, 0, 90, 22); p.box(0, 46, 3, 18); for (let x = -20; x <= 20; x += 5) p.box(x, 2.5, 18, 21); p.box(0, 46, 4, 39); p.taper(0, 46, 2, 9, 43); },
  monas: (p) => { p.box(0, 30, 6); p.box(0, 18, 5, 6); p.taper(0, 9, 4, 62, 11); p.box(0, 10, 3, 73); p.disc(0, 80, 3); },
  macau: (p) => { p.taper(-14, 9, 4, 54); p.disc(-14, 58, 6); spire(p, -14, 62, 20); p.box(14, 14, 24); p.disc(14, 40, 14); for (const x of [6, 14, 22]) spire(p, x, 50, 10); },
  chihkan: (p) => { p.box(0, 44, 8); for (const x of [-11, 11]) { p.box(x, 14, 12, 8); p.taper(x, 24, 8, 7, 20); p.box(x, 8, 7, 27); p.taper(x, 17, 2, 7, 34); } },
};

type City = { id: string; lat: number; lon: number; marks: string[] };
const city = (id: string, lat: number, lon: number, ...marks: string[]): City => ({ id, lat, lon, marks });

export const CITIES: City[] = [
  city("new-york", 40.71, -74.01, "liberty", "empire", "chrysler"),
  city("london", 51.51, -0.13, "bigben", "eye", "shard"),
  city("paris", 48.86, 2.35, "arc", "eiffel", "dome"),
  city("tokyo", 35.68, 139.76, "fuji", "tokyotower", "skytree"),
  city("osaka", 34.69, 135.5, "clocktower", "eye", "pyramid"),
  city("seoul", 37.57, 126.98, "namsan", "opener"),
  city("beijing", 39.9, 116.4, "temple", "cctv", "opener"),
  city("shanghai", 31.23, 121.47, "pearl", "shtower", "opener"),
  city("hong-kong", 22.3, 114.17, "peak", "bankofchina", "ifc"),
  city("macau", 22.2, 113.54, "macau"),
  city("shenzhen", 22.54, 114.06, "pingan", "opener"),
  city("guangzhou", 23.13, 113.26, "canton", "opener"),
  city("taipei", 25.04, 121.56, "peak", "taipei101"),
  city("taichung", 24.15, 120.67, "clocktower", "dome", "opener"),
  city("tainan", 22.99, 120.21, "chihkan", "palms"),
  city("kaohsiung", 22.63, 120.3, "sky85", "eye"),
  city("singapore", 1.35, 103.82, "palms", "marina", "eye"),
  city("kuala-lumpur", 3.14, 101.69, "petronas", "needle"),
  city("bangkok", 13.76, 100.5, "watarun", "opener"),
  city("jakarta", -6.21, 106.85, "monas", "opener"),
  city("manila", 14.6, 120.98, "palms", "clocktower", "opener"),
  city("mumbai", 19.08, 72.88, "gateway", "opener"),
  city("delhi", 28.61, 77.21, "indiagate", "hagia"),
  city("dubai", 25.2, 55.27, "sail", "burj", "opener"),
  city("istanbul", 41.01, 28.98, "hagia", "clocktower"),
  city("cairo", 30.04, 31.24, "pyramids", "obelisk"),
  city("moscow", 55.76, 37.62, "kremlin", "clocktower"),
  city("athens", 37.98, 23.73, "parthenon"),
  city("rome", 41.9, 12.5, "colosseum", "stpeters"),
  city("madrid", 40.42, -3.7, "almudena", "arc"),
  city("barcelona", 41.39, 2.17, "sagrada", "palms"),
  city("amsterdam", 52.37, 4.9, "canal", "clocktower"),
  city("berlin", 52.52, 13.4, "brandenburg", "fernseh"),
  city("toronto", 43.65, -79.38, "cntower", "dome"),
  city("vancouver", 49.28, -123.12, "peak", "needle"),
  city("seattle", 47.61, -122.33, "needle", "fuji"),
  city("san-francisco", 37.77, -122.42, "pyramid", "goldengate"),
  city("los-angeles", 34.05, -118.24, "hollywood", "cityhall", "palms"),
  city("las-vegas", 36.17, -115.14, "stratosphere", "pyramids", "palms"),
  city("chicago", 41.88, -87.63, "hancock", "willis"),
  city("boston", 42.36, -71.06, "clocktower", "capitol"),
  city("washington", 38.91, -77.04, "obelisk", "capitol"),
  city("mexico-city", 19.43, -99.13, "angel", "cityhall"),
  city("rio", -22.91, -43.17, "christ", "sugarloaf"),
  city("sydney", -33.87, 151.21, "harbour", "opera", "needle"),
  city("melbourne", -37.81, 144.96, "clocktower", "opener", "eye"),
];

export const LANDMARKS = L;

/** The listed city within about 40 km, if any (the nearest wins). */
export function cityAt(lat: number, lon: number): City | null {
  let best: City | null = null;
  let near = 40;
  for (const c of CITIES) {
    const km = Math.hypot((lat - c.lat) * 111, (lon - c.lon) * 111 * Math.cos((c.lat * Math.PI) / 180));
    if (km < near) { near = km; best = c; }
  }
  return best;
}
