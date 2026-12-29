// Exact calculator and unit converter, carried over from the original game.
const As = 10000000000n,
  Hn = (f) => (f < 0n ? -f : f),
  uX = (f, h) => (h ? uX(h, f % h) : Hn(f)),
  Yl = (f, h = 1n) => {
    if (h === 0n) throw new Error("zero");
    const X = uX(f, h) || 1n,
      s = h < 0n ? -1n : 1n;
    if (Hn(f).toString().length > 400 || Hn(h).toString().length > 400)
      throw new Error("huge");
    return { n: (s * f) / X, d: (s * h) / X };
  },
  Aa = (f) => {
    const [h, X = ""] = f.split(".");
    return Yl(BigInt((h || "0") + X), 10n ** BigInt(X.length));
  },
  Ds = (f, h) => Yl(f.n * h.d + h.n * f.d, f.d * h.d),
  Mu = (f, h) => Yl(f.n * h.d - h.n * f.d, f.d * h.d),
  js = (f, h) => Yl(f.n * h.n, f.d * h.d),
  xu = (f, h) => Yl(f.n * h.d, f.d * h.n);
function iX(f) {
  const h = (Hn(f.n) * As * 2n + f.d) / (f.d * 2n),
    X = String(h % As)
      .padStart(10, "0")
      .replace(/0+$/, "");
  return `${f.n < 0n && h !== 0n ? "-" : ""}${h / As}${X ? "." + X : ""}`;
}
function Hm(f) {
  if (f < 2n) return f;
  let h = f,
    X = (h + 1n) / 2n;
  for (; X < h;) ((h = X), (X = (h + f / h) / 2n));
  return h;
}
function Cm(f) {
  if (f.n < 0n) throw new Error("negative");
  const h = 10n ** 12n;
  return Yl(Hm((f.n * h * h) / f.d), h);
}
function wm(f) {
  const X = f
    .replace(/(\d),(?=\d{3}(\D|$))/g, "$1")
    .replace(
      new RegExp(
        "\\bmultiplied by\\b|\\btimes\\b|(?<=[\\d)]\\s*)x(?=\\s*[\\d(])|×|乘以|乘",
        "g",
      ),
      "*",
    )
    .replace(/\bdivided by\b|\bover\b|÷|除以/g, "/")
    .replace(/\bplus\b|加/g, "+")
    .replace(/\bminus\b|−|減/g, "-")
    .replace(/\bsquare root of\b|√/g, "sqrt")
    .match(/\d+\.?\d*|\.\d+|sqrt|\S/g);
  if (
    !X ||
    !X.every((E) => /^(\d+\.?\d*|\.\d+|sqrt|[-+*/^()%])$/.test(E)) ||
    !X.some((E) => /^([-+*/^%]|sqrt)$/.test(E))
  )
    return null;
  let s = 0;
  const x = () => X[s],
    R = () => {
      let E = B();
      for (; x() === "+" || x() === "-";)
        E = X[s++] === "+" ? Ds(E, B()) : Mu(E, B());
      return E;
    },
    B = () => {
      let E = $();
      for (; x() === "*" || x() === "/";)
        E = X[s++] === "*" ? js(E, $()) : xu(E, $());
      return E;
    },
    $ = () =>
      x() === "-"
        ? (s++, Mu(Yl(0n), $()))
        : x() === "+"
          ? (s++, $())
          : x() === "sqrt"
            ? (s++, Cm($()))
            : j(),
    j = () => {
      let E = v();
      for (; x() === "%";) (s++, (E = xu(E, Yl(100n))));
      if (x() !== "^") return E;
      s++;
      const H = $();
      if (H.d !== 1n || Hn(H.n) > 999n) throw new Error("power");
      const w = Hn(H.n);
      if (BigInt((Hn(E.n) + E.d).toString().length) * w > 500n)
        throw new Error("huge");
      const L = Yl(E.n ** w, E.d ** w);
      return H.n < 0n ? xu(Yl(1n), L) : L;
    },
    v = () => {
      const E = X[s++];
      if (E === "(") {
        const H = R();
        if (X[s++] !== ")") throw new Error("paren");
        return H;
      }
      if (E && /^[\d.]/.test(E)) return Aa(E);
      throw new Error("syntax");
    },
    G = R();
  return s === X.length ? iX(G) : null;
}
const Bm = [
    ["mm", "len", "0.001", "mm millimeter millimetre 毫米"],
    ["cm", "len", "0.01", "cm centimeter centimetre 厘米 公分"],
    ["m", "len", "1", "m meter metre 米 公尺"],
    ["km", "len", "1000", "km kilometer kilometre 公里 千米"],
    ["in", "len", "0.0254", "in inch inche 英寸 吋"],
    ["ft", "len", "0.3048", "ft foot feet 英尺 呎"],
    ["yd", "len", "0.9144", "yd yard 碼"],
    ["mi", "len", "1609.344", "mi mile 英里"],
    ["mg", "mass", "0.001", "mg milligram 毫克"],
    ["g", "mass", "1", "g gram 克"],
    ["kg", "mass", "1000", "kg kilogram kilo 公斤 千克"],
    ["t", "mass", "1000000", "t tonne 公噸"],
    ["oz", "mass", "28.349523125", "oz ounce 盎司"],
    ["lb", "mass", "453.59237", "lb lbs pound 磅"],
    ["ms", "time", "0.001", "ms millisecond 毫秒"],
    ["s", "time", "1", "s sec second 秒"],
    ["min", "time", "60", "min minute 分鐘"],
    ["h", "time", "3600", "h hr hour 小時"],
    ["d", "time", "86400", "d day 天"],
    ["weeks", "time", "604800", "wk week 週"],
    ["mL", "vol", "0.001", "ml milliliter millilitre 毫升"],
    ["L", "vol", "1", "l liter litre 公升 升"],
    ["°C", "temp", "c", "c °c ℃ celsius 攝氏"],
    ["°F", "temp", "f", "f °f ℉ fahrenheit 華氏"],
    ["K", "temp", "k", "k kelvin"],
  ],
  k0 = (f) => {
    const h = f.trim();
    return Bm.find((X) => {
      const s = X[3].split(" ");
      return (
        s.includes(h) ||
        (h.length > 2 && h.endsWith("s") && s.includes(h.slice(0, -1)))
      );
    });
  };
function qm(f) {
  const h =
    /^(?:convert )?(-?\d+(?:\.\d+)?)\s*([^\d\s][^\d]*?)\s*(?:\bin\b|\bto\b|\binto\b|\bas\b|=|->|→|等於幾|是幾|換成)\s*([^\d\s][^\d]*)$/.exec(
      f,
    );
  if (!h) return null;
  const X = k0(h[2]),
    s = k0(h[3]);
  if (!X || !s || X[1] !== s[1]) return null;
  let x = h[1].startsWith("-") ? Mu(Yl(0n), Aa(h[1].slice(1))) : Aa(h[1]);
  if (X[1] === "temp") {
    const R = Aa("273.15"),
      B = Yl(9n, 5n),
      $ = Yl(32n),
      j = X[2] === "f" ? xu(Mu(x, $), B) : X[2] === "k" ? Mu(x, R) : x;
    x = s[2] === "f" ? Ds(js(j, B), $) : s[2] === "k" ? Ds(j, R) : j;
  } else x = xu(js(x, Aa(X[2])), Aa(s[2]));
  return iX(x) + (s[0].startsWith("°") ? "" : " ") + s[0];
}
function Ym(f) {
  const h = f
    .toLowerCase()
    .normalize("NFKC")
    .replace(/^\s*(what is|what's|calculate|compute)\s+/, "")
    .replace(/\s*(是多少|等於多少|=\s*\?|[?=？。.])+\s*$/, "")
    .trim();
  try {
    return qm(h) ?? wm(h);
  } catch {
    return null;
  }
}
export { Ym as solve, Aa as frac, iX as show, Bm as UNITS };
