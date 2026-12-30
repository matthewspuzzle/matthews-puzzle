// The pixel map of Nadir. Tap a place to read its card; every word on the card
// can be picked and remembered, like any other page in the shop.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { MAP_H, MAP_W, PLACES, RIVER_X, ROADS_X, ROADS_Y, districtOf, place, type PlaceKind } from "../game/nadir";
import type { Lang } from "../game/i18n";
import { sfx } from "../game/audio";
import { Btn, Window, Words, cx, type PickFn } from "./kit";
import { U } from "./Units";

const T = 10;
const COLOR: Record<PlaceKind, string> = { shop: "#ffffff", gas: "#ffe45e", civic: "#35f0ff", school: "#8dff6a", food: "#ff8a3d", lender: "#ff4fd8" };
const ICON: Record<PlaceKind, string[]> = {
  shop: ["...XX...", "..XXXX..", ".XXXXXX.", "XXXXXXXX", ".X....X.", ".X.XX.X.", ".X.XX.X.", ".XXXXXX."],
  gas: ["XXXXX...", "X...X.X.", "X...X..X", "XXXXX..X", "XXXXX..X", "XXXXX.XX", "XXXXX...", "XXXXXXX."],
  civic: ["...XX...", ".XXXXXX.", "XXXXXXXX", ".X.XX.X.", ".X.XX.X.", ".X.XX.X.", "XXXXXXXX", "XXXXXXXX"],
  school: ["........", "...XX...", "XXXXXXXX", ".XXXXXX.", "..XXXX.X", "..X..X.X", "..XXXX.X", "........"],
  food: ["..X..X..", ".X..X...", "..X..X..", "XXXXXXXX", "X......X", "X......X", ".X....X.", "..XXXX.."],
  lender: ["XXXXXXX.", "X.....XX", "X.XXX.XX", "X.....XX", "X.XXX.XX", "X.....XX", "XXXXXXXX", ".XXXXXXX"],
};

function paint(g: CanvasRenderingContext2D, chosen: string | null, time: number) {
  const px = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  px(0, 0, MAP_W * T, MAP_H * T, "#0b0620");
  const tint = ["#241654", "#10305c", "#3a1650", "#0f3b36", "#47251f"];
  const ids = ["spire", "halo", "circuit", "verdant", "lantern"];
  for (let x = 0; x < MAP_W; x++)
    for (let y = 0; y < MAP_H; y++) {
      const X = x * T, Y = y * T;
      if (x === RIVER_X) {
        px(X, Y, T, T, "#1746b8");
        px(X + ((y * 3 + Math.floor(time / 500)) % 7), Y + 4, 3, 1, "#7ad7ff");
      } else if (ROADS_X.includes(x) || ROADS_Y.includes(y)) {
        px(X, Y, T, T, "#05030f");
        if (ROADS_X.includes(x) && !ROADS_Y.includes(y)) px(X + 4, Y + 3, 1, 4, "#35f0ff");
        if (ROADS_Y.includes(y) && !ROADS_X.includes(x)) px(X + 3, Y + 4, 4, 1, "#35f0ff");
      } else if (x < RIVER_X) {
        // towers and hanging gardens
        px(X + 1, Y + 1, T - 2, T - 2, tint[ids.indexOf(districtOf([x, y]).id)]);
        const n = (x * 37 + y * 91) % 11;
        if (n < 4) for (let a = 0; a < 2; a++) px(X + 3 + a * 3, Y + 3, 1, 4, n % 2 ? "#ff4fd8" : "#ffe45e");
        else if (n === 7) { px(X + 3, Y + 3, 4, 4, "#1fa36b"); px(X + 4, Y + 4, 2, 2, "#8dff6a"); }
        else if (n === 9) px(X + 4, Y + 2, 2, 6, "#35f0ff");
      }
    }
  for (const p of PLACES) {
    const X = p.at[0] * T, Y = p.at[1] * T;
    const on = p.id === chosen && Math.floor(time / 300) % 2;
    px(X - 1, Y - 1, T + 2, T + 2, on ? COLOR[p.kind] : "#05030f");
    ICON[p.kind].forEach((r, j) => [...r].forEach((c, i) => c === "X" && px(X + 1 + i, Y + 1 + j, 1, 1, on ? "#05030f" : COLOR[p.kind])));
  }
}

type Props = { lang: Lang; picked: string[]; onPick: PickFn; onClose: () => void; children: ReactNode };

export default function CityMap(p: Props) {
  const i = p.lang === "zh" ? 1 : 0;
  const tr = (en: string, zh: string) => (i ? zh : en);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [chosen, setChosen] = useState("shop");
  const at = place(chosen);
  const shop = place("shop");

  useEffect(() => {
    const draw = () => paint(canvas.current!.getContext("2d")!, chosen, performance.now());
    draw();
    const timer = window.setInterval(draw, 150);
    return () => window.clearInterval(timer);
  }, [chosen]);

  const choose = (id: string) => {
    sfx.paper();
    setChosen(id);
  };
  const dx = at.at[0] - shop.at[0];
  const dy = at.at[1] - shop.at[1];
  const way =
    at.id === "shop"
      ? tr("You are here.", "你在這裡。")
      : [dx && tr(`${Math.abs(dx)} blocks ${dx > 0 ? "east" : "west"}`, `向${dx > 0 ? "東" : "西"} ${Math.abs(dx)} 格`), dy && tr(`${Math.abs(dy)} blocks ${dy > 0 ? "south" : "north"}`, `向${dy > 0 ? "南" : "北"} ${Math.abs(dy)} 格`)].filter(Boolean).join(tr(", ", "，"));

  return (
    <Window title={tr("MAP OF NADIR", "納迪爾地圖")} onClose={p.onClose} wide station className="map-window">
      <div className="scroll grow">
        <div className="station">
          <div className="city">
            <canvas
              ref={canvas}
              width={MAP_W * T}
              height={MAP_H * T}
              className="pixelated"
              role="img"
              aria-label={tr("City map of Nadir", "納迪爾城市地圖")}
              onPointerUp={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                const x = ((e.clientX - r.left) / r.width) * MAP_W - 0.5;
                const y = ((e.clientY - r.top) / r.height) * MAP_H - 0.5;
                const near = [...PLACES].sort((a, b) => Math.hypot(a.at[0] - x, a.at[1] - y) - Math.hypot(b.at[0] - x, b.at[1] - y))[0];
                if (Math.hypot(near.at[0] - x, near.at[1] - y) < 2) choose(near.id);
              }}
            />
          </div>
          <p className="center-text"><U text={tr("North is up. 1 block = 100 m, along the streets.", "上方為北。1 格 = 100 m，沿街步行。")} /></p>
          <article className="card">
            <Words text={at.name[i]} id={`map-${at.id}-n${i}`} picked={p.picked} onPick={p.onPick} />
            <Words text={districtOf(at.at).name[i]} id={`map-${at.id}-d${i}`} picked={p.picked} onPick={p.onPick} />
            <p className="center-text">{way}</p>
          </article>
          {p.children}
          <div className="row center">
            {PLACES.map((x) => (
              <Btn silent key={x.id} on={x.id === chosen} className={cx("place-btn")} onClick={() => choose(x.id)}>
                <i className="swatch" style={{ background: COLOR[x.kind] }} />
                {x.name[i]}
              </Btn>
            ))}
          </div>
        </div>
      </div>
    </Window>
  );
}
