// People, drawn pixel by pixel with real skin, hair and cloth colours. Each is
// 16 wide and 23 tall, so the wardrobe's overlays still sit where they should.
import { wearOf, type Look, type Slot, type Wear } from "../game/cosmetics";
import type { Dir } from "../game/render";

export type G = CanvasRenderingContext2D;
export type Body = {
  skin: [string, string];
  hair: [string, string];
  style: "short" | "bun" | "long" | "bald" | "messy";
  top: [string, string];
  legs: [string, string];
  shoes: string;
  shirt?: string;
  skirt?: boolean;
  specs?: boolean;
  moustache?: string;
  cap?: [string, string];
  coat?: boolean;
};

const SKINS: [string, string][] = [["#f1c7a0", "#cf9a74"], ["#e0ac7e", "#b9825a"], ["#c68a5e", "#9c6640"], ["#8d5a3a", "#6a4029"], ["#f6d5bc", "#d8a98c"], ["#a9714a", "#825233"]];
const HAIRS: [string, string][] = [["#2b211d", "#171110"], ["#4a3020", "#2f1d13"], ["#7a4a28", "#56321b"], ["#b88a4a", "#8a6330"], ["#8d8a86", "#66635f"], ["#8c3f25", "#602716"]];
const TOPS: [string, string][] = [["#7d3b32", "#5a2822"], ["#3f5a48", "#2c4033"], ["#39506e", "#283a52"], ["#9a7a44", "#735a30"], ["#6b4a63", "#4c3346"], ["#b7ab94", "#8f846f"], ["#2f6a72", "#214c52"], ["#a2542f", "#763b20"]];
const LEGS: [string, string][] = [["#3b332d", "#27211d"], ["#2e3a4f", "#1f2838"], ["#5a4a38", "#3f3327"], ["#4a4b46", "#33342f"]];
const STYLES: Body["style"][] = ["short", "bun", "long", "bald", "messy", "short", "long"];

/** The same number always makes the same person. */
export function bodyFrom(seed: number): Body {
  let n = (Math.imul(seed + 7, 2654435761) >>> 0) || 1;
  const pick = <T,>(list: readonly T[]) => {
    n = (Math.imul(n, 48271) + 12345) >>> 0;
    return list[(n >>> 8) % list.length];
  };
  const style = pick(STYLES);
  return { skin: pick(SKINS), hair: pick(HAIRS), style, top: pick(TOPS), legs: pick(LEGS), shoes: "#211915", shirt: pick(["#e8dcc4", "#cbd3cf", "#e6c9b4"]), skirt: (style === "bun" || style === "long") && pick([true, false]), specs: pick([false, false, false, true]) };
}

export const PLAYER: Body = { skin: SKINS[1], hair: HAIRS[1], style: "short", top: ["#d8ccb0", "#ab9f85"], legs: LEGS[1], shoes: "#2a1c14", shirt: "#f3ead6" };
export const JIMMY: Body = { skin: ["#eebd93", "#c99069"], hair: ["#9a4f27", "#6d3418"], style: "messy", top: ["#c08a2e", "#8f651d"], legs: ["#6a4f35", "#4b3724"], shoes: "#38241a", shirt: "#f1ead8" };
export const LANG: Body = { skin: ["#f0c9a6", "#cc9d7a"], hair: ["#1f191a", "#0f0c0d"], style: "bun", top: ["#2f6a6a", "#1f4a4b"], legs: ["#2f3a33", "#202823"], shoes: "#1c1614", shirt: "#e6ded0", skirt: true, specs: true };
export const POSTMAN: Body = { skin: ["#dfae88", "#b78564"], hair: ["#cfcabd", "#a29d91"], style: "short", top: ["#27395c", "#19263f"], legs: ["#1f2b45", "#141d30"], shoes: "#141110", shirt: "#e8e1cf", moustache: "#d8d2c3", cap: ["#2c416b", "#c9a152"] };
export const KHALID: Body = { skin: ["#b97f55", "#94603d"], hair: ["#1d1612", "#0e0a08"], style: "short", top: ["#4f7a4a", "#365833"], legs: ["#3a3a33", "#27271f"], shoes: "#221a14", shirt: "#f2ecdd", cap: ["#f2ecdd", "#c9c0a8"], coat: true };
export const GREY: Body = { skin: ["#d9c0ae", "#b39b8a"], hair: ["#3a3a3d", "#252528"], style: "short", top: ["#77767c", "#57565d"], legs: ["#4b4a50", "#343338"], shoes: "#1a191c", shirt: "#cfcbc6", coat: true, cap: ["#5d5c63", "#3a393f"] };

/** Fabric colours for the wardrobe: 'O' is the light of it, 'X' the shade. */
const CLOTH: Record<string, [string, string]> = {
  cap: ["#3d5f8f", "#263d5e"], top: ["#4a4346", "#1d191b"], beanie: ["#a34a38", "#6f2d22"], crown: ["#e8c35a", "#a37a22"], wizard: ["#5a4a86", "#362b58"], bow: ["#b5425a", "#7c2639"],
  plain: ["#b8432f", "#7e2a1c"], stripe: ["#e4dcc4", "#2f5a7a"], long: ["#c78a2c", "#855a17"],
  specs: ["#cfd8d8", "#4a3424"], shades: ["#3b4348", "#171a1c"], stache: ["#6a4326", "#3b2414"],
  cape: ["#7a2b33", "#511a21"], pack: ["#9a7a4a", "#5c4527"],
};

const box = (g: G, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};

export type Pose = { dir: Dir; frame?: number; bob?: number; sit?: boolean; arms?: "book" | "phone" | "up" };

/** Draws one person with their left edge at x and the top of their head at y. */
export function person(g: G, x: number, y: number, b: Body, pose: Pose, look?: Look) {
  const { dir, frame = 0, bob = 0, sit = false, arms } = pose;
  const side = dir === "left" || dir === "right";
  const up = dir === "up";
  const flip = dir === "right";
  const at = (px: number, py: number, w: number, h: number, c: string) => box(g, x + (flip ? 16 - px - w : px), y + py, w, h, c);
  const view = side ? "left" : dir;
  const worn = look ? (["cape", "face", "scarf", "hat"] as Slot[]).map((s) => [look[s], wearOf(s, look[s])] as const).filter((w): w is readonly [string, Wear] => !!w[1]) : [];
  const layer = ([id, w]: readonly [string, Wear]) => {
    const [o, xx] = CLOTH[id] ?? ["#ddd", "#333"];
    w[view].rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && at(i, w[view].y + j + 1 + bob, 1, 1, ch === "O" ? o : xx)));
  };
  const behind = worn.filter(([, w]) => w.behind && !up);
  behind.forEach(layer);
  const step = frame === 1 ? 1 : frame === 3 ? -1 : 0;
  const B = bob;

  // long hair falls behind the shoulders
  if (b.style === "long" && !up) at(3, 5 + B, 10, 8, b.hair[1]);

  // legs
  const legTop = 17;
  if (sit) {
    at(4, 16, 8, 3, b.legs[0]);
    at(4, 19, 3, 2, b.legs[1]);
    at(9, 19, 3, 2, b.legs[1]);
  } else if (side) {
    const a = step ? 3 : 0;
    at(6 - a, legTop, 3, 4, b.legs[1]);
    at(7 + a, legTop, 3, 4, b.legs[0]);
    at(5 - a, 21, 4, 2, b.shoes);
    at(7 + a, 21, 4, 2, b.shoes);
  } else {
    at(5, legTop, 3, 4 + (step > 0 ? -1 : 0), b.legs[0]);
    at(8, legTop, 3, 4 + (step < 0 ? -1 : 0), b.legs[1]);
    at(4, 21 - (step > 0 ? 1 : 0), 4, 2, b.shoes);
    at(8, 21 - (step < 0 ? 1 : 0), 4, 2, b.shoes);
  }
  if (b.skirt && !sit) {
    at(4, 16, 8, 3, b.legs[0]);
    at(3, 18, 10, 2, b.legs[0]);
    at(3, 19, 10, 1, b.legs[1]);
  }

  // torso and arms
  at(side ? 5 : 4, 10 + B, side ? 6 : 8, 7, b.top[0]);
  at(side ? 9 : 10, 10 + B, side ? 2 : 2, 7, b.top[1]);
  if (b.coat && !sit) {
    at(side ? 5 : 3, 16, side ? 7 : 10, 4, b.top[0]);
    at(side ? 10 : 11, 16, 2, 4, b.top[1]);
  }
  if (!up && b.shirt) {
    at(side ? 5 : 7, 10 + B, 2, 3, b.shirt);
    if (!side) at(7, 13 + B, 2, 4, b.top[1]);
  }
  at(side ? 5 : 4, 16 + B, side ? 6 : 8, 1, "#2a1d16");
  if (arms === "book" || arms === "up") {
    // both hands forward
    if (!side) {
      at(2, 11 + B, 2, 3, b.top[0]);
      at(12, 11 + B, 2, 3, b.top[1]);
    } else at(3, 12 + B, 4, 2, b.top[1]);
  } else if (arms === "phone" && !side) {
    at(2, 11 + B, 2, 5, b.top[0]);
    at(2, 15 + B, 2, 2, b.skin[0]);
    at(12, 8 + B, 2, 5, b.top[1]);
  } else if (side) {
    at(7 + step, 11 + B, 2, 5, b.top[1]);
    at(7 + step, 16 + B, 2, 1, b.skin[0]);
  } else {
    at(2, 11 + B, 2, 5 + (step < 0 ? 1 : 0), b.top[0]);
    at(12, 11 + B, 2, 5 + (step > 0 ? 1 : 0), b.top[1]);
    at(2, 16 + B + (step < 0 ? 1 : 0), 2, 1, b.skin[0]);
    at(12, 16 + B + (step > 0 ? 1 : 0), 2, 1, b.skin[1]);
  }
  at(6, 9 + B, 4, 1, b.skin[1]);

  // head
  at(5, 1 + B, 6, 1, b.skin[0]);
  at(4, 2 + B, 8, 6, b.skin[0]);
  at(5, 8 + B, 6, 1, b.skin[0]);
  at(side ? 10 : 11, 3 + B, 1, 5, b.skin[1]);
  if (side) at(3, 5 + B, 1, 2, b.skin[0]);
  if (up) {
    if (b.style !== "bald") at(4, 1 + B, 8, 7, b.hair[0]);
    else at(4, 6 + B, 8, 2, b.hair[0]);
    if (b.style !== "bald") at(10, 2 + B, 2, 6, b.hair[1]);
    if (b.style === "long") at(3, 6 + B, 10, 7, b.hair[0]);
  } else {
    if (b.style !== "bald") {
      at(5, 0 + B, 6, 1, b.hair[0]);
      at(4, 1 + B, 8, 2, b.hair[0]);
      at(3, 2 + B, 2, b.style === "long" ? 6 : 3, b.hair[0]);
      at(side ? 9 : 11, 2 + B, side ? 4 : 2, b.style === "long" ? 6 : side ? 5 : 3, b.hair[1]);
    } else {
      at(3, 5 + B, 1, 3, b.hair[0]);
      at(12, 5 + B, 1, 3, b.hair[1]);
      at(6, 2 + B, 2, 1, "#ffffff55");
    }
    if (b.style === "messy") {
      at(4, 0 + B, 1, 1, b.hair[0]);
      at(12, 1 + B, 1, 2, b.hair[0]);
      at(7, 3 + B, 2, 1, b.hair[0]);
    }
    const eye = "#2a1a14";
    if (side) at(5, 5 + B, 1, 2, eye);
    else {
      at(6, 5 + B, 1, 2, eye);
      at(9, 5 + B, 1, 2, eye);
    }
    at(side ? 4 : 7, 7 + B, 2, 1, b.moustache ?? "#a5574a");
    if (b.specs) {
      at(side ? 4 : 5, 4 + B, side ? 7 : 6, 1, "#3a2a1c");
      at(side ? 4 : 5, 6 + B, 1, 1, "#d7e6e4");
    }
    if (b.moustache) at(side ? 4 : 5, 7 + B, side ? 3 : 6, 1, b.moustache);
  }
  if (b.style === "bun") {
    at(up ? 6 : side ? 10 : 6, up ? 0 + B : -2 + B, 4, 3, b.hair[0]);
    at(up ? 8 : side ? 12 : 8, up ? 0 + B : -2 + B, 2, 2, b.hair[1]);
  }
  if (b.cap) {
    at(4, -1 + B, 8, 3, b.cap[0]);
    at(3, 2 + B, 10, 1, b.cap[0]);
    at(5, 1 + B, 6, 1, b.cap[1]);
    if (side) at(2, 2 + B, 3, 1, b.cap[0]);
  }
  worn.filter((w) => !behind.includes(w)).forEach(layer);
}
