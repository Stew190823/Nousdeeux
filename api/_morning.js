import { daysBetween, eventsOn, hoursOn } from "../src/lib/dates.js";

const NAMES = { moi: "Stew", epouse: "Laurettina" };
const names = list => list.map(x => x.name).join(", ");

// Résumé du jour pour une personne. La météo est ajoutée par le téléphone lui-même.
export function morning(who, { events, foods, laundry }, today) {
  const lines = eventsOn(events, today).map(e => {
    const other = e.by !== who && NAMES[e.by];
    return `• ${[hoursOn(e, today), other && `${other} :`, e.title].filter(Boolean).join(" ")}`;
  });
  if (!lines.length) lines.push("Rien de prévu aujourd'hui.");
  // Ici seulement l'urgent : le rappel complet part mardi et samedi.
  const eat = foods.filter(f => f.useBy && daysBetween(today, f.useBy) >= 0 && daysBetween(today, f.useBy) <= 3);
  if (eat.length) lines.push(`À manger vite : ${names(eat)}`);
  const todo = laundry.filter(m => m.status === "todo");
  const wet = laundry.filter(m => m.status === "drying");
  if (todo.length) lines.push(`À laver : ${names(todo)}`);
  if (wet.length) lines.push(`À sécher : ${names(wet)}`);
  return { title: `Bonjour ${NAMES[who] || ""}`.trim(), body: lines.join("\n") };
}
