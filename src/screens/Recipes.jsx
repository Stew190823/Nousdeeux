import { useState } from "react";
import { category, deadline, isSoon } from "../lib/food";
import { Sheet } from "../ui";

const TIMES = ["20 minutes", "45 minutes", "Peu importe"];

export function recipePrompt(foods, { people, time, extra }) {
  const lines = foods.map(f => `- ${f.name}${f.qty > 1 ? ` (${f.qty} portions ou paquets)` : ""}, ${category(f.category).label.toLowerCase()}, ${deadline(f.useBy).text.toLowerCase()}`);
  return [
    `Propose-moi 3 idées de recettes pour ${people} personne${people > 1 ? "s" : ""} avec ce qu'il y a dans mon congélateur :`,
    ...lines,
    "",
    "Utilise d'abord ce qui est à manger le plus vite. Tu n'es pas obligé de tout mettre dans la même recette.",
    time !== "Peu importe" ? `Temps de préparation : ${time} au maximum, hors décongélation.` : "",
    extra.trim() ? `À savoir : ${extra.trim()}.` : "",
    "Pour chaque idée, indique ce que je dois acheter en plus et comment décongeler. Je choisirai ensuite celle dont je veux la recette complète.",
  ].filter((l, i, a) => l || a[i - 1]).join("\n");
}

export default function Recipes({ foods, notify, onClose }) {
  const [picked, setPicked] = useState(() => {
    const soon = foods.filter(isSoon).slice(0, 5);
    return (soon.length ? soon : foods.slice(0, 3)).map(f => f.id);
  });
  const [people, setPeople] = useState(2);
  const [time, setTime] = useState(TIMES[1]);
  const [extra, setExtra] = useState("");
  const toggle = id => setPicked(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const text = recipePrompt(foods.filter(f => picked.includes(f.id)), { people, time, extra });

  async function share() {
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); notify("Demande copiée"); }
    } catch (e) { if (e.name !== "AbortError") notify("Le partage n'a pas fonctionné."); }
  }

  return (
    <Sheet title="Trouver une recette" onClose={onClose}>
      <form onSubmit={e => e.preventDefault()}>
        <p className="tight">Choisissez les aliments à cuisiner.</p>
        <div className="chips picks">
          {foods.map(f => (
            <button type="button" key={f.id} className="chip" aria-pressed={picked.includes(f.id)} onClick={() => toggle(f.id)}>{category(f.category).emoji} {f.name}</button>
          ))}
        </div>
        <div className="stepper">
          <span>Personnes</span>
          <button type="button" aria-label="Moins" onClick={() => setPeople(n => Math.max(1, n - 1))}>−</button>
          <b>{people}</b>
          <button type="button" aria-label="Plus" onClick={() => setPeople(n => n + 1)}>+</button>
        </div>
        <label>Temps<select value={time} onChange={e => setTime(e.target.value)}>{TIMES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Envies ou ingrédients à éviter (facultatif)<input value={extra} onChange={e => setExtra(e.target.value)} placeholder="Plutôt léger, sans champignons" /></label>
        {picked.length > 0
          ? <a className="btn wide" href={`https://claude.ai/new?q=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Demander à Claude</a>
          : <p className="tight">Choisissez au moins un aliment.</p>}
        {picked.length > 0 && <button type="button" className="link" onClick={share}>Envoyer la demande à une autre appli</button>}
      </form>
    </Sheet>
  );
}
