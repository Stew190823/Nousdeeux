import { useCallback, useEffect, useState } from "react";
import { fetchWeather, sky } from "../lib/weather";
import { format, today } from "../lib/dates";

const FRESH = 30 * 60000;
const KEY = "weather";

// undefined : jamais demandé. Un objet vide : demandé, mais rien reçu encore.
function readSaved() {
  try { return JSON.parse(localStorage.getItem(KEY)) || undefined; } catch (e) { return undefined; }
}
function save(value) {
  try { localStorage.setItem(KEY, JSON.stringify(value)); } catch (e) { /* stockage bloqué */ }
}

export default function Weather() {
  const [data, setData] = useState(readSaved);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const fresh = await fetchWeather();
      save(fresh);
      setData(fresh);
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }, []);

  useEffect(() => {
    const refresh = () => {
      const saved = readSaved();
      if (saved && document.visibilityState === "visible" && Date.now() - (saved.at || 0) > FRESH) load();
    };
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [load]);

  const usable = data?.at && Date.now() - data.at < 6 * 3600000;
  if (!usable) {
    return (
      <div className="weather">
        {error && <p role="alert">{error}</p>}
        <button type="button" className="link" disabled={busy} onClick={load}>{busy ? "Recherche de la météo…" : error ? "Réessayer" : "Afficher la météo d'ici"}</button>
      </div>
    );
  }

  const now = sky(data.code);
  const mm = n => `${n < 1 ? n.toFixed(1).replace(".", ",") : Math.round(n)} mm`;
  return (
    <div className="weather">
      <div className="weather-now">
        <span aria-hidden="true">{now.emoji}</span>
        <b>{data.temp}°</b>
        <p>{data.place}<br />{now.text}{data.rain >= 0.1 && `, ${mm(data.rain)} d'ici 6 h`}</p>
      </div>
      <ul className="weather-days">
        {data.days.filter(d => d.date > today()).map(d => (
          <li key={d.date}>
            {format(d.date, { weekday: "short" })}
            <span role="img" aria-label={sky(d.code).text}>{sky(d.code).emoji}</span>
            <b>{d.max}°</b> {d.min}°
          </li>
        ))}
      </ul>
      <a className="weather-source" href="https://www.met.no/en" target="_blank" rel="noreferrer">Prévisions MET Norway</a>
    </div>
  );
}
