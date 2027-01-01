const DAY = 86400000;
const pad = n => String(n).padStart(2, "0");

export const toStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => toStr(new Date());
export const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function addDays(str, n) {
  const [y, m, d] = str.split("-").map(Number);
  return toStr(new Date(y, m - 1, d + n));
}

export function addMonths(str, n) {
  const [y, m, d] = str.split("-").map(Number);
  const last = new Date(y, m + n, 0).getDate();
  return toStr(new Date(y, m - 1 + n, Math.min(d, last)));
}

export function format(str, options = { weekday: "long", day: "numeric", month: "long" }) {
  return new Date(str + "T12:00:00").toLocaleDateString("fr-CH", options);
}

export function relative(str) {
  const n = daysBetween(today(), str);
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return "Demain";
  if (n === -1) return "Hier";
  return format(str, { weekday: "short", day: "numeric", month: "short" });
}

const length = e => Math.max(0, daysBetween(e.date, e.dateEnd || e.date));

// Dates de début possibles d'un événement autour d'une année donnée.
function starts(e, year) {
  if (e.recurrence !== "annual") return [e.date];
  const [, m, d] = e.date.split("-").map(Number);
  return [year - 1, year, year + 1].map(y => toStr(new Date(y, m - 1, d))).filter(s => s >= e.date);
}

export function eventsOn(events, day) {
  const year = Number(day.slice(0, 4));
  return events
    .filter(e => starts(e, year).some(s => day >= s && day <= addDays(s, length(e))))
    .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
}

// Prochains événements, avec leur prochaine date réelle (anniversaires compris).
export function upcoming(events, from) {
  const year = Number(from.slice(0, 4));
  return events
    .map(e => ({ ...e, next: starts(e, year).find(s => addDays(s, length(e)) >= from) }))
    .filter(e => e.next)
    .sort((a, b) => (a.next + (a.time || "")).localeCompare(b.next + (b.time || "")));
}
