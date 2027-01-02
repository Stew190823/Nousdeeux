import { format } from "./dates";
import { PEOPLE } from "./store";
import { drying, label as machineLabel, todoText } from "./laundry";

// Résume les modifications pour prévenir l'autre, en regroupant celles qui se suivent.
// On compare l'état avant et après : une action annulée ne prévient donc personne.
const SCREEN = { events: "agenda", items: "courses", freezers: "congelo", freezerItems: "congelo", laundry: "lavage" };
const QUIET = 15000;
const LONGEST = 60000;

const eventLabel = e => `${e.title} (${format(e.date, { weekday: "short", day: "numeric", month: "short" })}${e.dateEnd && e.dateEnd !== e.date ? ` au ${format(e.dateEnd, { weekday: "short", day: "numeric", month: "short" })}` : ""}${e.time ? `, ${e.time}${e.timeEnd ? ` – ${e.timeEnd}` : ""}` : ""})`;
const same = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every(k => k === "id" || a[k] === b[k]);

// Renvoie [verbe, nom], ou null s'il n'y a rien à signaler.
function describe(name, before, after) {
  if (!before && !after) return null;
  if (before && after && same(before, after)) return null;
  const doc = after || before;
  if (name === "events") return [!before ? "Ajouté" : after ? "Modifié" : "Supprimé", eventLabel(doc)];
  if (name === "items") {
    if (!before) return ["Ajouté", doc.text];
    if (!after) return before.done ? null : ["Retiré", doc.text];
    if (before.done !== after.done) return [after.done ? "Pris" : "À reprendre", doc.text];
    return ["Modifié", doc.text];
  }
  if (name === "laundry") {
    if (!before) return ["À faire", machineLabel(doc)];
    if (!after && before.status === "done") return null; // historique effacé
    if (!after) return [before.status === "todo" ? "Supprimée" : "Terminée", doc.name];
    if (after.status === "done") return ["Terminé", `${doc.name}, validé par ${PEOPLE[doc.doneBy]}`];
    if (before.status !== after.status && after.status === "drying") return ["Lavage fini", `${doc.name}. ${drying(doc)}`];
    if (before.status !== after.status) return [after.status === "running" ? "Lancée" : "À faire", machineLabel(doc)];
    return ["Modifiée", machineLabel(doc)];
  }
  if (name === "freezers") return [!before ? "Nouveau congélateur" : after ? "Congélateur renommé" : "Congélateur supprimé", doc.name];
  if (!before) return ["Ajouté", doc.qty > 1 ? `${doc.qty} × ${doc.name}` : doc.name];
  if (!after) return ["Sorti", doc.name];
  return after.qty < before.qty ? ["Sorti", `${before.qty - after.qty} × ${doc.name}`] : ["Modifié", doc.name];
}

function summary(lines) {
  const groups = {};
  lines.forEach(([verb, label]) => { (groups[verb] = groups[verb] || []).push(label); });
  return Object.entries(groups).map(([verb, labels]) =>
    `${verb} : ${labels.slice(0, 4).join(", ")}${labels.length > 4 ? ` et ${labels.length - 4} de plus` : ""}`).join("\n");
}

export function makeChangeLog(send, read) {
  let pending = new Map();
  let first = 0;
  let timer;

  function flush() {
    clearTimeout(timer);
    const byScreen = {};
    pending.forEach(({ name, before, after }) => {
      const line = describe(name, before, after);
      if (line) (byScreen[SCREEN[name]] = byScreen[SCREEN[name]] || []).push(line);
    });
    pending = new Map();
    Object.entries(byScreen).forEach(([screen, lines]) => {
      // Une machine ajoutée : on envoie toute la liste de ce qu'il reste à laver.
      const list = screen === "lavage" && lines.some(([verb]) => verb === "À faire") && todoText(read().laundry);
      send(screen, list ? [summary(lines.filter(([verb]) => verb !== "À faire")), list].filter(Boolean).join("\n") : summary(lines));
    });
  }

  function record(name, id, before, after) {
    if (!SCREEN[name]) return;
    if (!pending.size) first = Date.now();
    const key = `${name}/${id}`;
    pending.set(key, { name, before: pending.has(key) ? pending.get(key).before : before, after });
    clearTimeout(timer);
    timer = setTimeout(flush, Math.max(0, Math.min(QUIET, first + LONGEST - Date.now())));
  }

  // État le plus récent connu d'une fiche, y compris ce qui vient d'être modifié.
  const latest = (name, id, stored) => (pending.has(`${name}/${id}`) ? pending.get(`${name}/${id}`).after : stored);
  return { record, flush, latest };
}
