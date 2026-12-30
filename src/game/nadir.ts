// The Republic of Nadir: its map, its calendar, its festivals, and the rest of
// the lending trade. Nadir Year 1980 is Gregorian 2027.
import type { Pair } from "./i18n";

export const MAP_W = 25;
export const MAP_H = 17;
/** One map block is 100 m. */
export const BLOCK_M = 100;
export const ROADS_X = [4, 9, 15, 20];
export const ROADS_Y = [3, 7, 11, 14];
/** The river runs down the east side. */
export const RIVER_X = 23;

export type PlaceKind = "shop" | "gas" | "civic" | "school" | "food" | "lender";
export type Place = { id: string; kind: PlaceKind; at: [number, number]; name: Pair; short?: Pair };

export const PLACES: Place[] = [
  { id: "shop", kind: "shop", at: [12, 9], name: ["Your Lender", "你的知識行"] },
  { id: "cobalt", kind: "gas", at: [6, 5], name: ["Cobalt Gas Station", "鈷藍加油站"], short: ["Cobalt", "鈷藍"] },
  { id: "amber", kind: "gas", at: [18, 9], name: ["Amber Gas Station", "琥珀加油站"], short: ["Amber", "琥珀"] },
  { id: "jade", kind: "gas", at: [7, 15], name: ["Jade Gas Station", "翡翠加油站"], short: ["Jade", "翡翠"] },
  { id: "library", kind: "civic", at: [11, 5], name: ["National Library", "國家圖書館"] },
  { id: "hospital", kind: "civic", at: [2, 9], name: ["General Hospital", "綜合醫院"] },
  { id: "station", kind: "civic", at: [13, 1], name: ["Spire Station", "尖塔車站"] },
  { id: "post", kind: "civic", at: [17, 5], name: ["Post Office", "郵政總局"] },
  { id: "museum", kind: "civic", at: [2, 1], name: ["Museum of Light", "光之博物館"] },
  { id: "harbour", kind: "civic", at: [22, 13], name: ["Harbour", "港口"] },
  { id: "police", kind: "civic", at: [13, 13], name: ["Police Post", "警察崗亭"] },
  { id: "primary", kind: "school", at: [6, 1], name: ["Halo Primary School", "光環小學"] },
  { id: "high", kind: "school", at: [18, 1], name: ["Circuit High School", "迴路中學"] },
  { id: "bakery", kind: "food", at: [8, 10], name: ["Lotus Bakery", "蓮花麵包店"] },
  { id: "market", kind: "food", at: [17, 15], name: ["Night Market", "夜市"] },
  { id: "bright", kind: "lender", at: [21, 2], name: ["Bright & Daughters", "明氏父女行"] },
  { id: "arcade", kind: "lender", at: [2, 13], name: ["Answer Arcade", "答案機樓"] },
  { id: "tsang", kind: "lender", at: [19, 12], name: ["Old Tsang's Index", "老曾索引舖"] },
];
export const place = (id: string) => PLACES.find((p) => p.id === id)!;

export const DISTRICTS: { id: string; name: Pair }[] = [
  { id: "spire", name: ["The Spire", "尖塔區"] },
  { id: "halo", name: ["Halo Heights", "光環高地"] },
  { id: "circuit", name: ["Circuit Quay", "迴路碼頭"] },
  { id: "verdant", name: ["Verdant Terraces", "翠階區"] },
  { id: "lantern", name: ["Lantern Ward", "燈籠區"] },
];
export const districtOf = ([x, y]: [number, number]) =>
  DISTRICTS[x >= 10 && x <= 14 && y >= 4 && y <= 10 ? 0 : y < 8 ? (x < 12 ? 1 : 2) : x < 12 ? 3 : 4];

export const blocksBetween = (a: [number, number], b: [number, number]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

// ------------------------------------------------------------------ calendar
export const START = [2027, 0, 1] as const;
export const NADIR_OFFSET = 47; // 2027 − 1980
/** The Gregorian date behind day `day` (1 is 1 January 1980, Nadir). */
export const gregorian = (day: number) => new Date(START[0], START[1], START[2] + day - 1);
export function nadirDate(day: number): Pair {
  const d = gregorian(day);
  const month = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()];
  const year = d.getFullYear() - NADIR_OFFSET;
  return [`${d.getDate()} ${month} ${year}`, `${year} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`];
}

export type FestivalId = "newyear" | "cny" | "eid" | "deepavali" | "midautumn" | "christmas";
export const FESTIVAL_NAME: Record<FestivalId, Pair> = {
  newyear: ["New Year", "元旦"],
  cny: ["Chinese New Year", "農曆新年"],
  eid: ["Eid al-Fitr", "開齋節"],
  deepavali: ["Deepavali", "屠妖節"],
  midautumn: ["Mid-Autumn", "中秋節"],
  christmas: ["Christmas", "聖誕節"],
};
// the lunar feasts move, so their Gregorian month and day are listed by year
const MOVING: Record<"cny" | "eid" | "deepavali" | "midautumn", Record<number, string>> = {
  cny: { 2026: "2-17", 2027: "2-6", 2028: "1-26", 2029: "2-13", 2030: "2-3", 2031: "1-23", 2032: "2-11" },
  eid: { 2026: "3-20", 2027: "3-10", 2028: "2-27", 2029: "2-15", 2030: "2-5", 2031: "1-25", 2032: "1-14" },
  deepavali: { 2026: "11-8", 2027: "10-29", 2028: "10-17", 2029: "11-5", 2030: "10-26", 2031: "11-14", 2032: "11-2" },
  midautumn: { 2026: "9-25", 2027: "9-15", 2028: "10-3", 2029: "9-22", 2030: "9-12", 2031: "10-1", 2032: "9-19" },
};

/** Festivals from three days past to two weeks ahead of `date`. */
export function festivalsNear(date: Date): FestivalId[] {
  const today = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const found = new Set<FestivalId>();
  for (const year of [date.getFullYear() - 1, date.getFullYear(), date.getFullYear() + 1]) {
    const list: [FestivalId, string | undefined][] = [
      ["newyear", "1-1"], ["christmas", "12-25"],
      ...(Object.keys(MOVING) as (keyof typeof MOVING)[]).map((k): [FestivalId, string | undefined] => [k, MOVING[k][year]]),
    ];
    for (const [id, md] of list) {
      if (!md) continue;
      const [m, d] = md.split("-").map(Number);
      const away = Math.round((new Date(year, m - 1, d).getTime() - today) / 86400000);
      if (away >= -3 && away <= 14) found.add(id);
    }
  }
  return [...found];
}

/** The season in the player's real world and the one on Nadir's calendar. */
export const festivalsNow = (day: number) => [...new Set([...festivalsNear(new Date()), ...festivalsNear(gregorian(day))])];

// ------------------------------------------------------------------ the trade
export const RIVALS = ["bright", "arcade", "tsang"] as const;

export type WorkerId = "apprentice" | "archivist" | "keeper" | "crier";
export const WORKERS: { id: WorkerId; name: Pair; does: Pair; hire: number; wage: number; easyOnly?: boolean }[] = [
  { id: "apprentice", name: ["Apprentice", "學徒"], does: ["Pours tea. Queued customers wait an hour longer.", "斟茶招呼。排隊的客人多等一小時。"], hire: 30, wage: 4 },
  { id: "archivist", name: ["Archivist", "檔案員"], does: ["Names the shelf to try for the customer at the counter.", "告訴你櫃台客人的問題該查哪一本。"], hire: 40, wage: 5, easyOnly: true },
  { id: "keeper", name: ["Pigeon Keeper", "養鴿人"], does: ["Query Pigeons cost half.", "查詢信鴿費用減半。"], hire: 35, wage: 3, easyOnly: true },
  { id: "crier", name: ["Town Crier", "街頭報子"], does: ["One more customer comes each day.", "每天多一位客人上門。"], hire: 25, wage: 3 },
];
