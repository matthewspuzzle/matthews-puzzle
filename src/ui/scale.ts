// One "art pixel" for the whole game. The 12px font, the icons, the borders and
// the map are all drawn with it, and it is always a whole number of screen pixels.
let current = 2;
export const unit = () => current;

export function fitUnit() {
  const w = window.innerWidth, h = window.innerHeight;
  const dpr = window.devicePixelRatio || 1;
  const target = Math.min(w, h) < 600 ? 1.5 : w >= 1800 && h >= 960 ? 3 : 2;
  current = Math.max(1, Math.floor(target * dpr + 0.01)) / dpr;

  const style = document.documentElement.style;
  style.setProperty("--u", `${current}px`);
  // the pointer is drawn with the same pixel
  const c = Math.max(1, Math.round(current));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${8 * c}' height='${12 * c}' viewBox='0 0 8 12' shape-rendering='crispEdges'><path d='M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v2H4V9H3V8H2v1H1v1H0z' fill='black'/><path d='M1 2h1v1h1v1h1v1h1v1h1v1H4v2h1v1H4V9H3V7H2v1H1z' fill='white'/><path d='M0 0h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H5v1h1v2H4V9H3V8H2v1H1v1H0zm1 2v6h1V7h1v2h1v1h1V9H4V7h2V6H5V5H4V4H3V3H2V2z' fill='white' fill-rule='evenodd'/></svg>`;
  style.setProperty("--cursor", `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0, default`);

  return {
    u: current,
    /** room for the Executor beside the map */
    wide: w / current >= 440,
    /** room for the title in the header */
    titled: w / current >= 400,
  };
}
