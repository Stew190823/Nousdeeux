import { useState } from "react";
import { addMonths, today } from "../lib/dates";
import { byDate, CATEGORIES, category, deadline, isSoon, parseSpeech, shrinkPhoto } from "../lib/food";
import { Empty, Icon, IconButton, Sheet } from "../ui";
import Recipes from "./Recipes";

const drawerName = place => (/^\d+$/.test(place || "") ? `Tiroir ${place}` : place || "");

function Food({ food, where, onEdit, onTake }) {
  const d = deadline(food.useBy);
  return (
    <li className="food" data-level={d.level}>
      <button type="button" className="food-main" onClick={onEdit}>
        {food.photo ? <img src={food.photo} alt="" /> : <span className="food-pic">{category(food.category).emoji}</span>}
        <span>
          <b>{food.qty > 1 && `${food.qty} × `}{food.name}</b>
          <em>{d.text}</em>
          {where && <small>{where}</small>}
        </span>
      </button>
      <button type="button" className="btn small" onClick={onTake}>{food.qty > 1 ? "Sortir 1" : "Sortir"}</button>
    </li>
  );
}

function FoodForm({ initial, freezers, places, onSave, onRemove, onClose, notify }) {
  const [form, setForm] = useState(initial);
  const [listening, setListening] = useState(false);
  const set = patch => setForm(f => ({ ...f, ...patch }));

  function dictate() {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { notify("La dictée n'existe pas ici. Utilisez le micro du clavier."); return; }
    const r = new Recognition();
    r.lang = "fr-CH";
    r.onresult = e => set(parseSpeech(e.results[0][0].transcript));
    r.onerror = () => notify("Je n'ai pas compris. Réessayez ou écrivez le nom.");
    r.onend = () => setListening(false);
    setListening(true);
    r.start();
  }

  async function photo(file) {
    if (!file) return;
    try { set({ photo: await shrinkPhoto(file) }); } catch (e) { notify("Cette photo ne s'ouvre pas. Essayez-en une autre."); }
  }

  function save(e) {
    e.preventDefault();
    const again = e.nativeEvent.submitter?.value === "again";
    onSave({ ...form, name: form.name.trim() || category(form.category).label, place: form.place.trim() }, again);
  }

  return (
    <Sheet title={initial.id ? "Modifier l'aliment" : "Ajouter un aliment"} onClose={onClose}>
      <form onSubmit={save}>
        <div className="kinds" role="group" aria-label="Type d'aliment">
          {CATEGORIES.map(c => (
            <button type="button" key={c.id} aria-pressed={form.category === c.id}
              onClick={() => set({ category: c.id, ...(form.frozenOn && { useBy: addMonths(form.frozenOn, c.months) }) })}><span>{c.emoji}</span>{c.label}</button>
          ))}
        </div>
        <label htmlFor="food-name">Nom</label>
        <div className="add">
          <input id="food-name" placeholder={listening ? "Parlez, j'écoute" : category(form.category).label} value={form.name} onChange={e => set({ name: e.target.value })} />
          <IconButton icon="mic" label="Dicter le nom" aria-pressed={listening} onClick={dictate} />
          <label className="icon-btn" aria-label="Prendre une photo"><Icon name="camera" /><input type="file" accept="image/*" capture="environment" onChange={e => photo(e.target.files[0])} /></label>
        </div>
        {form.photo && <div className="preview"><img src={form.photo} alt="Photo de l'aliment" /><button type="button" className="link" onClick={() => set({ photo: "" })}>Retirer la photo</button></div>}
        <div className="stepper">
          <span>Quantité</span>
          <button type="button" aria-label="Moins" onClick={() => set({ qty: Math.max(1, form.qty - 1) })}>−</button>
          <b>{form.qty}</b>
          <button type="button" aria-label="Plus" onClick={() => set({ qty: form.qty + 1 })}>+</button>
        </div>
        <div className="pair">
          <label>Congélateur<select value={form.freezerId} onChange={e => set({ freezerId: e.target.value })}>{freezers.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <label>Tiroir (facultatif)<input list="places" value={form.place} onChange={e => set({ place: e.target.value })} /></label>
          <datalist id="places">{places.map(p => <option key={p} value={p} />)}</datalist>
        </div>
        <div className="pair">
          <label>Congelé le<input type="date" required value={form.frozenOn} onChange={e => set({ frozenOn: e.target.value, ...(e.target.value && { useBy: addMonths(e.target.value, category(form.category).months) }) })} /></label>
          <label>À manger avant<input type="date" required value={form.useBy} onChange={e => set({ useBy: e.target.value })} /></label>
        </div>
        <button className="btn wide">Enregistrer</button>
        {!initial.id && <button className="btn outline wide" value="again">Enregistrer et ajouter un autre</button>}
        {initial.id && <button type="button" className="btn quiet wide" onClick={onRemove}>Supprimer</button>}
      </form>
    </Sheet>
  );
}

export default function Freezer({ data, actions, who, notify }) {
  const [form, setForm] = useState(null);
  const [manage, setManage] = useState(false);
  const [name, setName] = useState("");
  const [chosen, setChosen] = useState(null);
  const [recipes, setRecipes] = useState(false);
  const [round, setRound] = useState(0);
  const freezers = data.freezers || [];
  const foods = [...(data.freezerItems || [])].sort(byDate);
  const current = freezers.some(f => f.id === chosen) ? chosen : null;
  const soon = foods.filter(f => isSoon(f) && (!current || f.freezerId === current));
  const nameOf = id => freezers.find(f => f.id === id)?.name;

  function addFreezer(e) {
    e.preventDefault();
    // « Cuisine, cave, garage » crée trois congélateurs.
    name.split(",").map(n => n.trim()).filter(Boolean).forEach(n => actions.add("freezers", { name: n }));
    setName("");
  }

  function removeFreezer(f) {
    if (foods.some(x => x.freezerId === f.id)) { notify(`« ${f.name} » contient encore des aliments. Videz-le d'abord.`); return; }
    actions.remove("freezers", f.id);
  }

  function rename(f, value) {
    const next = value.trim();
    if (next && next !== f.name) { actions.update("freezers", f.id, { name: next }); notify(`Renommé « ${next} »`); }
  }

  function start(freezerId) {
    const c = CATEGORIES[0];
    setForm({ name: "", category: c.id, qty: 1, freezerId, place: "", frozenOn: today(), useBy: addMonths(today(), c.months), photo: "" });
  }

  function save({ id, ...values }, again) {
    if (id) actions.update("freezerItems", id, values); else actions.add("freezerItems", { ...values, by: who });
    if (again) {
      // Garde le congélateur, le tiroir et le type pour enchaîner.
      setForm({ ...values, name: "", qty: 1, photo: "" });
      setRound(n => n + 1);
      // Après l'ouverture de la nouvelle fiche, pour passer devant elle.
      setTimeout(() => notify(`« ${values.name} » est ajouté`), 50);
      return;
    }
    setForm(null);
  }

  function remove(food) {
    actions.remove("freezerItems", food.id);
    setForm(null);
    notify(`« ${food.name} » supprimé`, [{ label: "Annuler", run: () => actions.restore("freezerItems", food) }]);
  }

  function take(food) {
    const undo = { label: "Annuler", run: () => actions.restore("freezerItems", food) };
    if (food.qty > 1) {
      actions.update("freezerItems", food.id, { qty: food.qty - 1 });
      notify(`Il en reste ${food.qty - 1}`, [undo]);
      return;
    }
    actions.remove("freezerItems", food.id);
    notify(`« ${food.name} » est sorti`, [undo, { label: "Racheter", run: () => actions.add("items", { text: food.name, done: false, by: "nous", addedBy: who }) }]);
  }

  const row = (f, where) => <Food key={f.id} food={f} where={where} onEdit={() => setForm(f)} onTake={() => take(f)} />;
  const newFreezer = (
    <form className="add" onSubmit={addFreezer}>
      <input aria-label="Nom du congélateur" placeholder="Cuisine, cave, garage" value={name} onChange={e => setName(e.target.value)} />
      <IconButton icon="plus" label="Créer le congélateur" type="submit" />
    </form>
  );

  return (
    <>
      <div className="title-row">
        <h1>Congélateur</h1>
        {freezers.length > 0 && <button type="button" className="link" onClick={() => setManage(true)}>Gérer</button>}
      </div>

      {data.freezers && freezers.length === 0 && (
        <div className="cabinet">
          <h2>Donnez un nom à vos congélateurs</h2>
          <p className="hint">Séparez-les par des virgules.</p>
          {newFreezer}
        </div>
      )}
      {freezers.length > 1 && (
        <div className="chips filter" role="group" aria-label="Congélateur affiché">
          <button type="button" className="chip" aria-pressed={!current} onClick={() => setChosen(null)}>Tous</button>
          {freezers.map(f => <button type="button" key={f.id} className="chip" aria-pressed={current === f.id} onClick={() => setChosen(f.id)}>{f.name}</button>)}
        </div>
      )}
      {freezers.length > 0 && <button type="button" className="btn wide" onClick={() => start(current || freezers[0].id)}>Ajouter un aliment</button>}
      {foods.length > 0 && <button type="button" className="btn outline wide below" onClick={() => setRecipes(true)}>Trouver une recette</button>}

      {soon.length > 0 && (
        <section>
          <h2 className="gap">À manger bientôt</h2>
          <ul className="foods">{soon.map(f => row(f, [nameOf(f.freezerId), drawerName(f.place).toLowerCase()].filter(Boolean).join(", ")))}</ul>
        </section>
      )}

      {freezers.filter(z => !current || z.id === current).map(z => {
        const inside = foods.filter(f => f.freezerId === z.id);
        const drawers = [...new Set(inside.map(f => f.place || ""))].sort((a, b) => a.localeCompare(b, "fr", { numeric: true }));
        return (
          <section key={z.id} className="cabinet">
            <div className="title-row"><h2>{z.name}</h2><IconButton icon="plus" label={`Ajouter dans ${z.name}`} onClick={() => start(z.id)} /></div>
            {inside.length === 0 && <Empty>Ce congélateur est vide.</Empty>}
            {drawers.map(d => {
              const content = inside.filter(f => (f.place || "") === d);
              return (
                <details key={d} className="drawer" open={drawers.length === 1 || undefined}>
                  <summary><b>{drawerName(d) || "Sans tiroir"}</b><span>{content.map(f => category(f.category).emoji).slice(0, 6).join(" ")}</span></summary>
                  <ul className="foods">{content.map(f => row(f))}</ul>
                </details>
              );
            })}
          </section>
        );
      })}

      {form && (
        <FoodForm key={form.id || `new${round}`} initial={form} freezers={freezers} notify={notify}
          places={[...new Set(foods.map(f => f.place).filter(Boolean))]}
          onSave={save} onRemove={() => remove(foods.find(f => f.id === form.id))} onClose={() => setForm(null)} />
      )}
      {recipes && <Recipes foods={foods} notify={notify} onClose={() => setRecipes(false)} />}
      {manage && (
        <Sheet title="Vos congélateurs" onClose={() => setManage(false)}>
          <ul className="items">{freezers.map(f => <li key={f.id} className="item"><input aria-label={`Nom du congélateur ${f.name}`} defaultValue={f.name} onBlur={e => rename(f, e.target.value)} /><button type="button" className="link" onClick={() => removeFreezer(f)}>Supprimer</button></li>)}</ul>
          {newFreezer}
        </Sheet>
      )}
    </>
  );
}
