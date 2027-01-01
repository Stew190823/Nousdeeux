import { toStr } from "./dates";

// Prévisions de l'institut météorologique norvégien (MET Norway, CC BY 4.0), sans clé.
const KINDS = [
  ["thunder", "⛈️", "Orages"],
  ["sleet", "🌨️", "Pluie et neige"],
  ["heavysnow", "❄️", "Fortes chutes de neige"],
  ["snow", "🌨️", "Neige"],
  ["heavyrain", "🌧️", "Forte pluie"],
  ["showers", "🌦️", "Averses"],
  ["lightrain", "🌦️", "Faible pluie"],
  ["rain", "🌧️", "Pluie"],
  ["fog", "🌫️", "Brouillard"],
  ["partlycloudy", "⛅", "Partiellement nuageux"],
  ["cloudy", "☁️", "Couvert"],
  ["fair", "🌤️", "Peu nuageux"],
  ["clearsky", "☀️", "Ciel dégagé"],
];

export function sky(code = "") {
  const found = KINDS.find(([key]) => code.includes(key)) || ["", "🌡️", ""];
  const night = code.endsWith("_night") && (code.startsWith("clearsky") || code.startsWith("fair"));
  return { emoji: night ? "🌙" : found[1], text: found[2] };
}

const symbol = e => (e.data.next_1_hours || e.data.next_6_hours || e.data.next_12_hours)?.summary.symbol_code || "";

// Réduit la réponse à ce qu'on affiche : maintenant, puis les quatre jours suivants.
export function summarize(series, now = new Date()) {
  const start = Math.max(0, series.findLastIndex(e => new Date(e.time) <= now));
  const list = series.slice(start);
  const first = list[0];
  const days = {};
  list.forEach(e => {
    const at = new Date(e.time);
    const day = (days[toStr(at)] = days[toStr(at)] || { temps: [], rain: 0, noon: null, gap: 99 });
    const six = e.data.next_6_hours?.details || {};
    day.temps.push(e.data.instant.details.air_temperature);
    // Après deux jours, les points sont espacés de 6 h : les extrêmes sont donnés à part.
    if (!e.data.next_1_hours) [six.air_temperature_max, six.air_temperature_min].forEach(t => t !== undefined && day.temps.push(t));
    day.rain += (e.data.next_1_hours || e.data.next_6_hours)?.details?.precipitation_amount || 0;
    const gap = Math.abs(at.getHours() - 12);
    if (gap < day.gap && e.data.next_6_hours) { day.gap = gap; day.noon = e.data.next_6_hours.summary.symbol_code; }
  });
  const today = toStr(now);
  return {
    temp: Math.round(first.data.instant.details.air_temperature),
    code: symbol(first),
    rain: first.data.next_6_hours?.details?.precipitation_amount || 0,
    days: Object.entries(days).filter(([d, v]) => d > today && v.noon).slice(0, 4)
      .map(([date, v]) => ({ date, code: v.noon, rain: v.rain, min: Math.round(Math.min(...v.temps)), max: Math.round(Math.max(...v.temps)) })),
  };
}

const locate = () => new Promise((resolve, reject) => {
  if (!navigator.geolocation) { reject(new Error("Ce téléphone ne donne pas sa position.")); return; }
  navigator.geolocation.getCurrentPosition(resolve, e => reject(new Error(e.code === 1
    ? "La position est bloquée. Autorisez-la pour Better Together dans les réglages du téléphone."
    : "Position introuvable pour l'instant.")), { maximumAge: 600000, timeout: 15000 });
});

const json = async url => {
  const res = await fetch(url);
  if (!res.ok) throw new Error("La météo ne répond pas pour l'instant.");
  return res.json();
};

export async function fetchWeather() {
  const { coords } = await locate();
  // Position arrondie à environ 1 km : suffisant pour la météo.
  const lat = coords.latitude.toFixed(2);
  const lon = coords.longitude.toFixed(2);
  const [forecast, place] = await Promise.all([
    json(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lon}`)
      .catch(() => { throw new Error("La météo ne répond pas pour l'instant."); }),
    json(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=fr`).catch(() => ({})),
  ]);
  const name = place.locality || place.city || "Ici";
  // Reste sur ce téléphone : sert à la météo du résumé du matin.
  if ("caches" in window) caches.open("telephone").then(c => c.put("/position", new Response(JSON.stringify({ lat, lon, place: name })))).catch(() => {});
  return { ...summarize(forecast.properties.timeseries), place: name, at: Date.now() };
}
