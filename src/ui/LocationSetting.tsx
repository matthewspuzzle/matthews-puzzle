import { useEffect, useRef, useState } from "react";
import { translate, type Lang } from "../game/i18n";
import { searchPlaces, type Status } from "../game/weather";
import type { Place, Settings } from "../game/settings";
import { Btn } from "./kit";

type Props = { lang: Lang; place: Settings["place"]; status: Status; onPlace: (p: Settings["place"]) => void; onRetry: () => void };

export default function LocationSetting({ lang, place, status, onPlace, onRetry }: Props) {
  const t = (k: string) => translate(lang, k);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [note, setNote] = useState("");
  const ctl = useRef<AbortController | null>(null);
  useEffect(() => () => ctl.current?.abort(), []);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (q.length < 2 && !/[\u3400-\u9fff]/.test(q)) return;
    ctl.current?.abort();
    const mine = (ctl.current = new AbortController());
    setResults([]);
    setNote("searching");
    try {
      const found = await searchPlaces(q, lang, mine.signal);
      if (mine.signal.aborted) return;
      setResults(found);
      setNote(found.length ? "" : "noPlace");
    } catch {
      if (!mine.signal.aborted) setNote("searchFailed");
    }
  };

  const current =
    place === "off" ? t("notShown")
    : place !== "auto" ? [place.name, place.detail].filter(Boolean).join(lang === "zh" ? "，" : ", ")
    : status === "denied" ? t("denied")
    : status === "locating" ? t("locating")
    : t("usingDevice");

  return (
    <div className="location">
      <span>{t("location")}</span>
      <p className="location-now" role="status">{current}</p>
      <div className="row center">
        <Btn on={place === "auto" && status !== "denied"} onClick={() => { onPlace("auto"); onRetry(); }}>{t("myLocation")}</Btn>
        <Btn on={place === "off"} onClick={() => onPlace("off")}>{t("weatherOff")}</Btn>
      </div>
      <form className="location-search" onSubmit={search}>
        <input value={query} maxLength={80} placeholder={t("searchPlace")} aria-label={t("searchPlace")} autoComplete="off" spellCheck={false} enterKeyHint="search" onChange={(e) => setQuery(e.target.value)} />
        <Btn type="submit">{t("search")}</Btn>
      </form>
      {note && <p role="status">{t(note)}</p>}
      {results.length > 0 && <div className="places scroll">
      {results.map((p, i) => (
        <Btn key={i} className="place" onClick={() => { onPlace(p); setResults([]); setQuery(""); }}>
          <span><b>{p.name}</b><small>{p.detail}</small></span>
        </Btn>
      ))}
      </div>}
    </div>
  );
}
