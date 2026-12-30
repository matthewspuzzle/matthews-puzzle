// Current weather and place search. Data: Open-Meteo (CC BY 4.0); OpenStreetMap as a fallback search.
import { useEffect, useState } from "react";
import type { Lang } from "./i18n";
import type { Place, Settings } from "./settings";

export type Sky = "clear" | "cloudy" | "overcast" | "fog" | "drizzle" | "rain" | "snow" | "storm";
export type Weather = { sky: Sky; day: boolean; wind: number; temp: number };
export type Status = "off" | "locating" | "denied" | "loading" | "ok" | "failed";

// WMO weather interpretation codes
export function skyOf(code: number): Sky {
  if (code >= 95) return "storm";
  if (code >= 85) return "snow";
  if (code >= 80) return "rain";
  if (code >= 71) return "snow";
  if (code >= 61) return "rain";
  if (code >= 51) return "drizzle";
  if (code >= 45) return "fog";
  if (code === 3) return "overcast";
  if (code === 2) return "cloudy";
  return "clear";
}

export const SKY_NAME: Record<Sky, [string, string]> = {
  clear: ["clear skies", "天空晴朗"],
  cloudy: ["some clouds", "有些雲"],
  overcast: ["grey skies", "天色陰沉"],
  fog: ["foggy", "起霧了"],
  drizzle: ["light drizzle", "飄著細雨"],
  rain: ["rainy", "正在下雨"],
  snow: ["snowy", "正在下雪"],
  storm: ["thundery", "雷雨交加"],
};

async function fetchWeather(lat: number, lon: number, signal: AbortSignal): Promise<Weather> {
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=weather_code,is_day,wind_speed_10m,temperature_2m`, { signal });
  if (!res.ok) throw new Error(String(res.status));
  const { current: c } = await res.json();
  return { sky: skyOf(c.weather_code), day: c.is_day === 1, wind: c.wind_speed_10m, temp: Math.round(c.temperature_2m) };
}

const REFRESH = 15 * 60 * 1000;

export function useWeather(place: Settings["place"]) {
  const [state, setState] = useState<{ weather: Weather | null; status: Status }>({ weather: null, status: "off" });
  const [attempt, setAttempt] = useState(0);
  // where the weather is being read for, which the skyline also needs
  const [spot, setSpot] = useState<{ lat: number; lon: number } | null>(null);
  const key = typeof place === "string" ? place : `${place.lat},${place.lon}`;

  useEffect(() => {
    const ctl = new AbortController();
    let timer = 0;
    const set = (status: Status, weather: Weather | null = null) => !ctl.signal.aborted && setState({ status, weather });
    const run = (lat: number, lon: number) => {
      let last: Weather | null = null;
      setSpot({ lat, lon });
      const tick = () =>
        fetchWeather(lat, lon, ctl.signal)
          .then((w) => set("ok", (last = w)))
          .catch(() => set(last ? "ok" : "failed", last))
          .finally(() => { if (!ctl.signal.aborted) timer = window.setTimeout(tick, last ? REFRESH : 60000); });
      set("loading");
      tick();
    };
    setSpot(null);
    if (place === "off") set("off");
    else if (place === "auto") {
      if (!navigator.geolocation) set("denied");
      else {
        set("locating");
        navigator.geolocation.getCurrentPosition(
          (p) => !ctl.signal.aborted && run(p.coords.latitude, p.coords.longitude),
          () => set("denied"),
          { timeout: 15000, maximumAge: 30 * 60 * 1000 },
        );
      }
    } else run(place.lat, place.lon);
    return () => {
      ctl.abort();
      window.clearTimeout(timer);
    };
  }, [key, attempt]);

  return { ...state, spot, retry: () => setAttempt((v) => v + 1) };
}

// ---------------------------------------------------------- place search
type Hit = { id: number; name: string; latitude: number; longitude: number; feature_code?: string; country_code?: string; country?: string; admin1?: string; admin2?: string };

const GEO = "https://geocoding-api.open-meteo.com/v1";
const CJK = /[\u3400-\u9fff]/;

function countryName(code: string | undefined, lang: Lang, fallback = "") {
  try {
    return code ? new Intl.DisplayNames([lang === "zh" ? "zh-Hant" : "en"], { type: "region" }).of(code.toUpperCase()) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

async function getJson(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

async function openMeteo(query: string, lang: Lang, signal: AbortSignal): Promise<Place[]> {
  const language = lang === "zh" || CJK.test(query) ? "zh" : "en";
  const find = async (q: string): Promise<Hit[]> => (await getJson(`${GEO}/search?count=20&language=${language}&name=${encodeURIComponent(q)}`, signal)).results ?? [];
  let hits = await find(query);
  // "London Ontario" without the comma, and the two ways of writing Tai
  if (!hits.length && /\s/.test(query) && !query.includes(",")) hits = await find(query.replace(/\s+(\S+)$/, ", $1"));
  if (!hits.length && /[台臺]/.test(query)) hits = await find(query.replace(/[台臺]/g, (c) => (c === "台" ? "臺" : "台")));
  // region names only come in Simplified Chinese, so ask for the English ones instead
  if (language === "zh") {
    hits = await Promise.all(hits.slice(0, 8).map((h) =>
      getJson(`${GEO}/get?id=${h.id}&language=en`, signal)
        .then((en: Hit) => ({ ...h, admin1: en.admin1, admin2: en.admin2 }))
        .catch(() => ({ ...h, admin1: undefined, admin2: undefined })),
    ));
  }
  return hits.map((h) => {
    const isCountry = !!h.feature_code?.startsWith("PCL");
    const country = countryName(h.country_code, lang, h.country);
    const region = [...new Set([h.admin2, h.admin1].filter((a): a is string => !!a && a !== h.name))];
    return {
      name: isCountry ? countryName(h.country_code, lang, h.name) : h.name,
      detail: isCountry ? (lang === "zh" ? "國家" : "nation") : [...region, country].join(lang === "zh" ? "，" : ", "),
      lat: h.latitude,
      lon: h.longitude,
      country: h.country_code,
    };
  });
}

async function openStreetMap(query: string, lang: Lang, signal: AbortSignal): Promise<Place[]> {
  type Osm = { lat: string; lon: string; name: string; display_name: string; address?: { country_code?: string } };
  const list: Osm[] = await getJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&addressdetails=1&accept-language=${lang === "zh" ? "zh-TW" : "en"}&q=${encodeURIComponent(query)}`, signal);
  const first = (s: string) => s.split(";")[0].trim();
  return list.map((h) => ({
    name: first(h.name || h.display_name.split(",")[0]),
    detail: h.display_name.split(",").slice(1).map(first).join(lang === "zh" ? "，" : ", "),
    lat: Number(h.lat),
    lon: Number(h.lon),
    country: h.address?.country_code,
  }));
}

export async function searchPlaces(query: string, lang: Lang, signal: AbortSignal) {
  let places: Place[] = [];
  try {
    places = await openMeteo(query, lang, signal);
  } catch (e) {
    if (signal.aborted) throw e;
  }
  if (!places.length) places = await openStreetMap(query, lang, signal);
  // two places must never read the same
  const label = (p: Place) => `${p.name}|${p.detail}`;
  return places.map((p) => (places.filter((o) => label(o) === label(p)).length > 1 ? { ...p, detail: `${p.detail} (${p.lat.toFixed(2)}, ${p.lon.toFixed(2)})` } : p));
}
