import { useState } from "react";
import { PEOPLE } from "../lib/store";
import { addDays, eventsOn, format, hoursOn, relative, today, toStr, upcoming, weekLanes } from "../lib/dates";
import { Empty, IconButton, CalendarPicker, Sheet } from "../ui";

const WEEK = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

const LANES = 3; // traits visibles par jour

// Une heure plus tard, sans dépasser minuit.
function hourAfter(time) {
  const [h, m] = time.split(":").map(Number);
  return h >= 23 ? "23:59" : `${String(h + 1).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function EventRow({ event, when, day, onClick }) {
  const several = event.dateEnd && event.dateEnd !== event.date;
  const short = { day: "numeric", month: "long" };
  const range = several && event.recurrence !== "annual" ? `du ${format(event.date, short)} au ${format(event.dateEnd, short)}` : "";
  const detail = [!range && when, range, hoursOn(event, day, event.start || event.next) || (!event.time && "toute la journée"), event.recurrence === "annual" ? "chaque année" : ""].filter(Boolean).join(", ");
  return (
    <button type="button" className="event" data-who={event.by} onClick={onClick}>
      <b>{event.title}</b>
      <span>{detail}</span>
      <i>{PEOPLE[event.by]}</i>
    </button>
  );
}

export default function Agenda({ data, actions, who, notify }) {
  const now = today();
  const [day, setDay] = useState(now);
  const [month, setMonth] = useState(now.slice(0, 7));
  const [form, setForm] = useState(null);
  const [hidden, setHidden] = useState([]);
  const all = data.events || [];
  const events = all.filter(e => !hidden.includes(e.by));
  const toggle = id => setHidden(h => (h.includes(id) ? h.filter(x => x !== id) : [...h, id]));

  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const move = n => setMonth(toStr(new Date(y, m - 1 + n, 1)).slice(0, 7));
  const list = eventsOn(events, day);
  const later = upcoming(events, addDays(now, 1)).filter(e => e.next > now).slice(0, 6);
  const weeks = {};
  const lanesOf = date => {
    const monday = addDays(date, -((new Date(`${date}T12:00:00`).getDay() + 6) % 7));
    weeks[monday] = weeks[monday] || weekLanes(events, monday);
    return weeks[monday].filter(s => date >= s.start && date <= s.end);
  };
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const edit = e => setForm({ id: e.id, title: e.title, date: e.date, dateEnd: e.dateEnd || e.date, time: e.time || "", timeEnd: e.timeEnd || (e.time ? hourAfter(e.time) : ""), recurrence: e.recurrence || "none", by: e.by, timed: Boolean(e.time) });

  function save(e) {
    e.preventDefault();
    const { id, timed, ...v } = form;
    const values = { ...v, title: v.title.trim(), dateEnd: v.dateEnd >= v.date ? v.dateEnd : v.date };
    if (!values.title) return;
    if (values.time && values.timeEnd && values.date === values.dateEnd && values.timeEnd <= values.time) {
      notify("L'heure de fin doit être après l'heure de début.");
      return;
    }
    if (id) actions.update("events", id, values); else actions.add("events", values);
    setHidden(h => h.filter(id => id !== values.by));
    setDay(values.date);
    setMonth(values.date.slice(0, 7));
    setForm(null);
  }

  function remove() {
    const old = all.find(e => e.id === form.id);
    actions.remove("events", form.id);
    setForm(null);
    notify(`« ${old.title} » supprimé`, [{ label: "Annuler", run: () => actions.restore("events", old) }]);
  }

  return (
    <>
      <div className="title-row">
        <h1>{format(`${month}-01`, { month: "long", year: "numeric" })}</h1>
        <IconButton icon="left" label="Mois précédent" onClick={() => move(-1)} />
        <IconButton icon="right" label="Mois suivant" onClick={() => move(1)} />
      </div>
      <div className="chips filter" role="group" aria-label="Calendriers affichés">
        {Object.entries(PEOPLE).map(([id, name]) => <button type="button" key={id} className="chip" data-who={id} aria-pressed={!hidden.includes(id)} onClick={() => toggle(id)}>{name}</button>)}
      </div>
      <div className="month">
        {WEEK.map(d => <span key={d} className="weekday">{d}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const spans = lanesOf(date);
          return (
            <button type="button" key={date} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={date === now ? "day now" : "day"} aria-pressed={date === day}
              aria-label={`${format(date)}, ${spans.length} événement${spans.length > 1 ? "s" : ""}`} onClick={() => setDay(date)}>
              {i + 1}
              <span className="lanes">{spans.filter(s => s.lane < LANES).map(s => (
                <i key={s.id + s.start} data-who={s.by} style={{ gridRow: s.lane + 1 }}
                  className={s.start === s.end ? "dot" : [s.start === date && "first", s.end === date && "last"].filter(Boolean).join(" ")} />
              ))}</span>
            </button>
          );
        })}
      </div>

      <div className="title-row">
        <h2>{format(day)}</h2>
        <button type="button" className="btn" onClick={() => setForm({ title: "", date: day, dateEnd: day, time: "", timeEnd: "", recurrence: "none", by: who })}>Ajouter</button>
      </div>
      {list.length === 0 && <Empty>Rien de prévu ce jour-là.</Empty>}
      {list.map(e => <EventRow key={e.id} event={e} day={day} onClick={() => edit(e)} />)}

      {later.length > 0 && <h2 className="gap">À venir</h2>}
      {later.map(e => <EventRow key={e.id} event={e} day={e.next} when={relative(e.next)} onClick={() => edit(e)} />)}

      {form && (
        <Sheet title={form.id ? "Modifier l'événement" : "Nouvel événement"} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <label>Titre<input required autoFocus={!form.id} value={form.title} onChange={e => set({ title: e.target.value })} /></label>
            <div className="pair">
              <label>Du<input type="date" required value={form.date} onChange={e => set({ date: e.target.value, dateEnd: form.dateEnd < e.target.value || form.dateEnd === form.date ? e.target.value : form.dateEnd })} /></label>
              <label>Au<input type="date" required min={form.date} value={form.dateEnd} onChange={e => set({ dateEnd: e.target.value })} /></label>
            </div>
            <label className="check"><input type="checkbox" checked={!form.timed} onChange={e => set(e.target.checked ? { timed: false, time: "", timeEnd: "" } : { timed: true, time: "09:00", timeEnd: "10:00" })} />Journée entière</label>
            {form.timed && (
              <div className="pair">
                <label>Heure de début<input type="time" required value={form.time} onChange={e => set({ time: e.target.value, ...(e.target.value && form.date === form.dateEnd && form.timeEnd <= e.target.value && { timeEnd: hourAfter(e.target.value) }) })} /></label>
                <label>Heure de fin<input type="time" required value={form.timeEnd} onChange={e => set({ timeEnd: e.target.value })} /></label>
              </div>
            )}
            <CalendarPicker value={form.by} onChange={by => set({ by })} />
            <label className="check"><input type="checkbox" checked={form.recurrence === "annual"} onChange={e => set({ recurrence: e.target.checked ? "annual" : "none" })} />Revient chaque année</label>
            <button className="btn wide">Enregistrer</button>
            {form.id && <button type="button" className="btn quiet wide" onClick={remove}>Supprimer</button>}
          </form>
        </Sheet>
      )}
    </>
  );
}
