// Transforme les événements en calendrier iCalendar, lisible par Google Agenda, iPhone et Samsung.
export const CALENDARS = { moi: "Stew", epouse: "Laurettina", nous: "Nous deux" };

const ZONE = [
  "BEGIN:VTIMEZONE", "TZID:Europe/Zurich",
  "BEGIN:DAYLIGHT", "DTSTART:19810329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "END:DAYLIGHT",
  "BEGIN:STANDARD", "DTSTART:19961027T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "END:STANDARD",
  "END:VTIMEZONE",
];

const compact = iso => iso.replace(/[-:]/g, "");
const escape = t => String(t || "").replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
// Calcul en UTC : on ne manipule que des heures « au mur », le fuseau est donné à part.
const shift = (iso, ms) => new Date(Date.parse(`${iso}Z`) + ms).toISOString().slice(0, 19);

// Une ligne iCalendar fait 75 octets au maximum ; la suite commence par une espace.
function fold(line) {
  const out = [];
  let current = "";
  let size = 0;
  for (const c of line) {
    const n = Buffer.byteLength(c);
    if (size + n > 74) { out.push(current); current = " "; size = 1; }
    current += c;
    size += n;
  }
  return [...out, current].join("\r\n");
}

// Sans heure de fin, ou si elle précède le début : une heure.
function endOf(e, last) {
  const end = `${last}T${e.timeEnd}:00`;
  return /^\d\d:\d\d$/.test(e.timeEnd || "") && end > `${e.date}T${e.time}:00` ? end : shift(`${last}T${e.time}:00`, 3600000);
}

export function toIcs(who, events, now = new Date()) {
  const stamp = `${compact(now.toISOString().slice(0, 19))}Z`;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Better Together//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${CALENDARS[who]}`, "X-WR-TIMEZONE:Europe/Zurich", "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H", ...ZONE];
  for (const e of events) {
    if (e.by !== who || !/^\d{4}-\d\d-\d\d$/.test(e.date || "")) continue;
    const last = e.dateEnd && e.dateEnd >= e.date ? e.dateEnd : e.date;
    lines.push("BEGIN:VEVENT", `UID:${e.id}@better-together`, `DTSTAMP:${stamp}`, `SUMMARY:${escape(e.title)}`);
    if (/^\d\d:\d\d$/.test(e.time || "")) {
      lines.push(`DTSTART;TZID=Europe/Zurich:${compact(`${e.date}T${e.time}:00`)}`, `DTEND;TZID=Europe/Zurich:${compact(endOf(e, last))}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(shift(`${last}T00:00:00`, 86400000).slice(0, 10))}`);
    }
    if (e.recurrence === "annual") lines.push("RRULE:FREQ=YEARLY");
    lines.push("END:VEVENT");
  }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
