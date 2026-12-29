// Pixel overlays for the character. 'O' white, 'X' black, '.' clear.
// `y` is the first row, relative to the top of the 16px wide sprite.
export type Layer = { y: number; rows: string[] };
export type Wear = { down: Layer; up: Layer; left: Layer; behind?: boolean };
export type Look = { hat: string; scarf: string; face: string; cape: string };
export type Slot = keyof Look;

const L = (y: number, ...rows: string[]): Layer => ({ y, rows });
const all = (l: Layer): Wear => ({ down: l, up: l, left: l });
const NONE = L(0);

export const WARDROBE: Record<Slot, { id: string; name: [string, string]; wear?: Wear }[]> = {
  hat: [
    { id: "none", name: ["BARE", "不戴"] },
    {
      id: "cap",
      name: ["BALL CAP", "鴨舌帽"],
      wear: {
        down: L(0, "......OOOO......", "....OOXXXXOO....", "...OXXXOOXXXO...", "...OXXXXXXXXO...", "..OOOOOOOOOOOO..", "...XXXXXXXXXX..."),
        up: L(0, "......OOOO......", "....OOXXXXOO....", "...OXXXXXXXXO...", "...OXXXXXXXXO...", "...OOOOXXOOOO..."),
        left: L(0, ".......OOOO.....", ".....OOXXXXOO...", "....OXXXXXXXXO..", "....OXXXXXXXXO..", ".OOOOOOOOOOOOO..", "....XXXXXXXXX..."),
      },
    },
    {
      id: "top",
      name: ["TALL HAT", "大禮帽"],
      wear: all(L(-5, "....OOOOOOOO....", "....OXXXXXXO....", "....OXXXXXXO....", "....OXXXXXXO....", "....OOOOOOOO....", "....OXXXXXXO....", "....OXXXXXXO....", ".OOOOOOOOOOOOOO.", "...XXXXXXXXXX...")),
    },
    {
      id: "beanie",
      name: ["WOOL CAP", "針織帽"],
      wear: all(L(-2, ".......OO.......", "......OOOO......", "....OOOOOOOO....", "...OXOXOXOXXO...", "...OXOXOXOXXO...", "..OOOOOOOOOOOO..", "...XXXXXXXXXX...")),
    },
    {
      id: "crown",
      name: ["TIARA", "皇冠"],
      wear: all(L(-2, "...O...OO...O...", "...OO.OOOO.OO...", "...OOOOOOOOOO...", "...OOXOOXOOXO...", "...OOOOOOOOOO...", "...XXXXXXXXXX...")),
    },
    {
      id: "wizard",
      name: ["MAGE HAT", "法師帽"],
      wear: all(L(-7, "........O.......", ".......OXO......", ".......OXO......", "......OXXXO.....", "......OXOXO.....", ".....OXXXXXO....", ".....OXXXXXO....", "....OXXOXXXXO...", "....OXXXXXOXO...", ".OOOOOOOOOOOOOO.", "...XXXXXXXXXX...")),
    },
    {
      id: "bow",
      name: ["RIBBON", "緞帶結"],
      wear: all(L(-1, ".........XX...XX", ".........XOX.XOX", ".........XOOXOOX", ".........XOOOOOX", ".........XOX.XOX", ".........XX...XX")),
    },
  ],
  scarf: [
    { id: "none", name: ["BARE", "不戴"] },
    {
      id: "plain",
      name: ["SOLID", "純色"],
      wear: {
        down: L(8, "....XXXXXXXX....", "...XOOOOOOOOX...", "....XXXXXOOX....", ".........XOOX...", ".........XXXX..."),
        up: L(8, "....XXXXXXXX....", "...XOOOOOOOOX...", "....XXXXXXXX....", "......XOOX......", "......XXXX......"),
        left: L(8, ".....XXXXXXX....", "....XOOOOOOOX...", ".....XXXXXOOX...", "..........XOOX..", "..........XXXX.."),
      },
    },
    {
      id: "stripe",
      name: ["STRIPES", "橫紋"],
      wear: {
        down: L(8, "....XXXXXXXX....", "...XOXOXOXOXX...", "....XXXXXOOX....", ".........XXXX...", ".........XOOX...", ".........XXXX..."),
        up: L(8, "....XXXXXXXX....", "...XOXOXOXOXX...", "....XXXXXXXX....", "......XOOX......", "......XXXX......", "......XOOX......"),
        left: L(8, ".....XXXXXXX....", "....XOXOXOXOX...", ".....XXXXXOOX...", "..........XXXX..", "..........XOOX..", "..........XXXX.."),
      },
    },
    {
      id: "long",
      name: ["EXTRA LONG", "加長款"],
      wear: {
        down: L(8, "....XXXXXXXX....", "...XOOXXOOXXX...", "....XOOXXOOX....", "....XOOXXOOX....", "....XXXX.XOOX...", ".........XXXX...", ".........XOOX...", ".........XXXX...", ".........XOOX...", "........XOOOX...", "........XOXOX..."),
        up: L(8, "....XXXXXXXX....", "...XOOXXOOXXX...", "....XXXXXXXX....", "......XOOX......", "......XXXX......", "......XOOX......", "......XXXX......", "......XOOX......", "......XXXX......", "......XOOX......", "......XOXO......"),
        left: L(8, ".....XXXXXXX....", "....XOOXXOOXX...", ".....XXXXXOOX...", "..........XOOX..", "...........XXXX.", "...........XOOX.", "............XXXX", "............XOOX"),
      },
    },
  ],
  face: [
    { id: "none", name: ["BARE", "不戴"] },
    {
      id: "specs",
      name: ["SPECTACLES", "鏡框"],
      wear: {
        down: L(4, "....XXX..XXX....", "...X...XX...X...", "...X.X.XX.X.X...", "....XXX..XXX...."),
        up: NONE,
        left: L(4, "...XXX..........", "...X.XXXXXX.....", "...X.X..........", "...XXX.........."),
      },
    },
    {
      id: "shades",
      name: ["SUNNIES", "太陽眼鏡"],
      wear: {
        down: L(5, "...XXXXXXXXXX...", "....XXX..XXX...."),
        up: NONE,
        left: L(5, "...XXXXXXXXX....", "...XXX.........."),
      },
    },
    {
      id: "stache",
      name: ["WHISKERS", "八字鬍"],
      wear: {
        down: L(7, ".....XXXXXX.....", "....XX.XX.XX...."),
        up: NONE,
        left: L(7, "...XXXX.........", "..XX.XX........."),
      },
    },
  ],
  cape: [
    { id: "none", name: ["BARE", "不戴"] },
    {
      id: "cape",
      name: ["CLOAK", "斗篷"],
      wear: {
        behind: true,
        down: L(9, "..OOXXXXXXXXOO..", ".OXXXXXXXXXXXXO.", ".OXXXXXXXXXXXXO.", "OXXXXXXXXXXXXXXO", "OXXXXXXXXXXXXXXO", "OXXXXXXXXXXXXXXO", "OXXXXXXXXXXXXXXO", "OXXXXXXXXXXXXXXO", "OOOXOOOXXOOOXOOO"),
        up: L(9, "...XOOOOOOOOX...", "...OXXXXXXXXO...", "..OXXXXXXXXXXO..", "..OXXXXOOXXXXO..", "..OXXXXOOXXXXO..", ".OXXXXXXXXXXXXO.", ".OXXXXXXXXXXXXO.", ".OXXXXXXXXXXXXO.", ".OOOXOOXXOOXOOO."),
        left: L(9, ".......OOOO.....", "......OXXXXO....", "......OXXXXXO...", "......OXXXXXXO..", "......OXXXXXXO..", "......OXXXXXXXO.", "......OXXXXXXXO.", "......OXXXXXXXXO", "......OOOOOOOOOO"),
      },
    },
    {
      id: "pack",
      name: ["RUCKSACK", "後背包"],
      wear: {
        down: L(9, ".....X....X.....", ".....X....X.....", ".....X....X.....", ".....X....X....."),
        up: L(9, "....XXXXXXXX....", "....XOOOOOOX....", "....XOXXXXOX....", "....XOOOOOOX....", "....XOXOOXOX....", "....XOXXXXOX....", "....XXXXXXXX...."),
        left: L(9, "...........XXX..", "..........XOOOX.", "..........XOXOX.", "..........XOOOX.", "..........XOXOX.", "...........XXX.."),
      },
    },
  ],
};

export const DEFAULT_LOOK: Look = { hat: "none", scarf: "none", face: "none", cape: "none" };
export const wearOf = (slot: Slot, id: string) => WARDROBE[slot].find((w) => w.id === id)?.wear;
