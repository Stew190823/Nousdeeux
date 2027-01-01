import { useState } from "react";
import { PEOPLE } from "../lib/store";
import { addDays, eventsOn, format, relative, today, toStr, upcoming } from "../lib/dates";
import { Empty, IconButton, CalendarPicker, Sheet } from "../ui";

const WEEK = ["lun", "mar", "mer", "jeu", "ven", "sam", "dim"];

function EventRow({ event, when, onClick }) {
  const range = event.dateEnd && event.dateEnd !== event.date && event.recurrence !== "annual"
    ? `jusqu'au ${format(event.dateEnd, { day: "numeric", month: "long" })}` : "";
  const detail = [when, event.time, range, event.recurrence === "annual" ? "chaque année" : ""].filter(Boolean).join(", ");
  return (
    <button type="button" className="event" data-who={event.by} onClick={onClick}>
      <b>{event.title}</b>
      <span>{detail || "Toute la journée"}</span>
      <i>{PEOPLE[event.by]}</i>
    </button>
  );
}

export default function Agenda({ data, actions, who, notify }) {
  const now = today();
  const [day, setDay] = useState(now);
  const [month, setMonth] = useState(now.slice(0, 7));
  const [form, setForm] = useState(null);
  const [shown, setShown] = useState("tous");
  const all = data.events || [];
  // Le calendrier d'une personne contient aussi les événements communs.
  const events = shown === "tous" ? all : all.filter(e => e.by === shown || e.by === "nous");

  const [y, m] = month.split("-").map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const count = new Date(y, m, 0).getDate();
  const move = n => setMonth(toStr(new Date(y, m - 1 + n, 1)).slice(0, 7));
  const list = eventsOn(events, day);
  const later = upcoming(events, addDays(now, 1)).filter(e => e.next > now).slice(0, 6);
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const edit = e => setForm({ id: e.id, title: e.title, date: e.date, dateEnd: e.dateEnd || e.date, time: e.time || "", recurrence: e.recurrence || "none", by: e.by });

  function save(e) {
    e.preventDefault();
    const { id, ...v } = form;
    const values = { ...v, title: v.title.trim(), dateEnd: v.dateEnd >= v.date ? v.dateEnd : v.date };
    if (!values.title) return;
    if (id) actions.update("events", id, values); else actions.add("events", values);
    if (shown !== "tous" && values.by !== "nous" && values.by !== shown) setShown("tous");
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
      <div className="chips filter" role="group" aria-label="Calendrier affiché">
        <button type="button" className="chip" data-who="nous" aria-pressed={shown === "tous"} onClick={() => setShown("tous")}>Tous</button>
        {["moi", "epouse"].map(id => <button type="button" key={id} className="chip" data-who={id} aria-pressed={shown === id} onClick={() => setShown(id)}>{PEOPLE[id]}</button>)}
      </div>
      <div className="month">
        {WEEK.map(d => <span key={d} className="weekday">{d}</span>)}
        {Array.from({ length: count }, (_, i) => {
          const date = `${month}-${String(i + 1).padStart(2, "0")}`;
          const evs = eventsOn(events, date);
          return (
            <button type="button" key={date} style={i === 0 ? { gridColumnStart: lead + 1 } : undefined}
              className={date === now ? "day now" : "day"} aria-pressed={date === day}
              aria-label={`${format(date)}, ${evs.length} événement${evs.length > 1 ? "s" : ""}`} onClick={() => setDay(date)}>
              {i + 1}
              <span className="marks">{evs.slice(0, 3).map(e => <i key={e.id} data-who={e.by} />)}</span>
            </button>
          );
        })}
      </div>

      <div className="title-row">
        <h2>{format(day)}</h2>
        <button type="button" className="btn" onClick={() => setForm({ title: "", date: day, dateEnd: day, time: "", recurrence: "none", by: who })}>Ajouter</button>
      </div>
      {list.length === 0 && <Empty>Rien de prévu ce jour-là.</Empty>}
      {list.map(e => <EventRow key={e.id} event={e} onClick={() => edit(e)} />)}

      {later.length > 0 && <h2 className="gap">À venir</h2>}
      {later.map(e => <EventRow key={e.id} event={e} when={relative(e.next)} onClick={() => edit(e)} />)}

      {form && (
        <Sheet title={form.id ? "Modifier l'événement" : "Nouvel événement"} onClose={() => setForm(null)}>
          <form onSubmit={save}>
            <label>Titre<input required autoFocus={!form.id} value={form.title} onChange={e => set({ title: e.target.value })} /></label>
            <div className="pair">
              <label>Du<input type="date" required value={form.date} onChange={e => set({ date: e.target.value, dateEnd: form.dateEnd < e.target.value || form.dateEnd === form.date ? e.target.value : form.dateEnd })} /></label>
              <label>Au<input type="date" required min={form.date} value={form.dateEnd} onChange={e => set({ dateEnd: e.target.value })} /></label>
            </div>
            <label>Heure (facultatif)<input type="time" value={form.time} onChange={e => set({ time: e.target.value })} /></label>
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
