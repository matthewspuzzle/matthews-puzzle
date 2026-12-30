// Hand cursors for working the abacus beads, built like the game's arrow.
const OPEN = [".....OO.....", "..OO.OO.OO..", "..OO.OO.OO..", "..OO.OO.OO.O", "..OOOOOOOOOO", "O.OOOOOOOOOO", "OOOOOOOOOOOO", ".OOOOOOOOOOO", "..OOOOOOOOO.", "...OOOOOOOO.", "...OOOOOOO.."];
const GRAB = ["............", "............", "............", "..OO.OO.OO..", "..OOOOOOOOOO", "..OOOOOOOOOO", ".OOOOOOOOOOO", "..OOOOOOOOOO", "..OOOOOOOOO.", "...OOOOOOOO.", "...OOOOOOO.."];

function make(art: string[], u: number) {
  const w = art[0].length + 2;
  const h = art.length + 2;
  const solid = (x: number, y: number) => art[y - 1]?.[x - 1] === "O";
  let black = "";
  let white = "";
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const cell = `M${x} ${y}h1v1h-1z`;
      if (solid(x, y)) white += cell;
      else if ([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => solid(x + dx, y + dy)))) black += cell;
    }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w * u}' height='${h * u}' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'><path d='${black}' fill='black'/><path d='${white}' fill='white'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") ${Math.round(7 * u)} ${Math.round(5 * u)}, pointer`;
}

export function setHands(root: CSSStyleDeclaration, u: number) {
  root.setProperty("--hand", make(OPEN, u));
  root.setProperty("--grab", make(GRAB, u));
}
