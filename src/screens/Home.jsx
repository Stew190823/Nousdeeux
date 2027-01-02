import { PEOPLE } from "../lib/store";
import { eventsOn, format, hoursOn, relative, today, upcoming } from "../lib/dates";
import { running, toDry, waiting } from "../lib/laundry";
import Weather from "./Weather";
import { byDate, category, deadline, isSoon } from "../lib/food";

export default function Home({ data, go, who }) {
  const day = today();
  const events = data.events || [];
  const now = eventsOn(events, day);
  const next = upcoming(events, day).filter(e => !now.some(n => n.id === e.id)).slice(0, 3);
  const eat = (data.freezerItems || []).filter(isSoon).sort(byDate);
  const buy = (data.items || []).filter(i => !i.done);
  const wash = waiting(data.laundry);
  const washing = running(data.laundry);
  const wet = toDry(data.laundry);
  const last = [...(data.messages || [])].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))[0];

  return (
    <>
      <section className="today">
        <h1>{format(day)}</h1>
        <Weather />
        {now.length === 0 && <p>Rien de prévu aujourd'hui.</p>}
        {now.map(e => <p key={e.id} className="today-event" data-who={e.by}><b>{hoursOn(e, day) || "Journée"}</b>{e.title}</p>)}
        {next.length > 0 && (
          <ul className="next">
            {next.map(e => <li key={e.id} data-who={e.by}><span>{relative(e.next)}</span>{e.title}</li>)}
          </ul>
        )}
        <button type="button" className="link" onClick={() => go("agenda")}>Ouvrir l'agenda</button>
      </section>

      <button type="button" className="frost" onClick={() => go("congelo")}>
        <h2>{eat.length ? "À sortir du congélateur" : "Congélateur"}</h2>
        {eat.length === 0 && <p>Rien ne presse ce mois-ci.</p>}
        {eat.slice(0, 3).map(f => {
          const d = deadline(f.useBy);
          return <p key={f.id} className="frost-line"><span>{category(f.category).emoji}</span><b>{f.name}</b><em data-level={d.level}>{d.text}</em></p>;
        })}
        {eat.length > 3 && <p>Et {eat.length - 3} de plus</p>}
      </button>

      <button type="button" className="row-link" onClick={() => go("courses")}>
        <h2>Courses</h2>
        <p>{buy.length ? buy.slice(0, 4).map(i => i.text).join(", ") + (buy.length > 4 ? ` et ${buy.length - 4} de plus` : "") : "La liste est vide."}</p>
      </button>
      <button type="button" className="row-link" onClick={() => go("lavage")}>
        <h2>Lavage</h2>
        <p>{[washing.length && `En cours : ${washing.map(m => m.name).join(", ")}`, wet.length && `À sécher : ${wet.map(m => m.name).join(", ")}`, wash.length && `À faire : ${wash.map(m => m.name).join(", ")}`].filter(Boolean).join(". ") || "Aucune machine à faire."}</p>
      </button>
      <button type="button" className="row-link" onClick={() => go("messages")}>
        <h2>Messages</h2>
        <p>{last ? `${last.from === who ? "Vous" : PEOPLE[last.from] || ""} : ${last.text}` : "Aucun message pour l'instant."}</p>
      </button>
    </>
  );
}
