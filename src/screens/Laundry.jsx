import { useState } from "react";
import { PEOPLE } from "../lib/store";
import { byRecent, DRY_PROGRAMS, drying, dryProgram, findModel, finished, KINDS, kind, program, PROGRAMS, recipe, running, settings, soap, toDry, todoText, waiting } from "../lib/laundry";
import { shrinkPhoto } from "../lib/food";
import { notifyChange } from "../lib/push";
import { relative, toStr } from "../lib/dates";
import { Empty, Icon, Sheet } from "../ui";

const HISTORY = 20; // machines terminées gardées dans la liste
const MAX_PHOTOS = 4;
const MAX_SIZE = 900000; // une fiche Firestore ne dépasse pas 1 Mo

function Machine({ machine: m, onEdit, onPhoto, children }) {
  const photos = m.photos || [];
  return (
    <li className={m.status === "running" ? "machine spinning" : "machine"}>
      <button type="button" className="porthole" aria-label={photos.length ? `Voir les photos de ${m.name}` : `Modifier ${m.name}`} onClick={photos.length ? onPhoto : onEdit}>
        {photos.length ? <img src={photos[0]} alt="" /> : <span>{kind(m.kind).emoji}</span>}
        {photos.length > 1 && <b>{photos.length}</b>}
      </button>
      <div className="machine-info">
        <button type="button" className="machine-text" onClick={onEdit}>
          <b>{m.name}</b>
          {m.status !== "drying" && <span>{settings(m)}, {soap(m)}</span>}
          {drying(m) && <span className={m.status === "drying" ? "now" : undefined}>{drying(m)}</span>}
          {m.note && <em>{m.note}</em>}
        </button>
        {children}
      </div>
    </li>
  );
}

function MachineForm({ initial, onSave, onRemove, onClose, notify }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = patch => setForm(f => ({ ...f, ...patch }));
  const current = program(form.program);

  function choose(name, temp) {
    const p = program(name);
    set({
      program: p.name,
      temp: p.temps.includes(temp) ? temp : p.temps[p.temps.length - 1] || "",
      ...(p.noTwinDos && { detergent: "externe" }),
      ...(current.noTwinDos && !p.noTwinDos && { detergent: "twindos" }),
    });
  }

  function dry(name) {
    const p = dryProgram(name);
    set({ drying: "dryer", dryProgram: p.name, dryLevel: p.levels.includes(form.dryLevel) ? form.dryLevel : p.levels.find(l => l === "Séchage normal") || "" });
  }

  function pickKind(k) {
    // Garde le nom s'il a été écrit à la main.
    const auto = !form.name || KINDS.some(x => x.name === form.name);
    set({ kind: k.name, ...(auto && { name: k.name }) });
    choose(k.program, k.temp);
    if (k.dry) dry(k.dry); else set({ drying: "stewi" });
  }

  async function addPhotos(files) {
    const list = [...files].slice(0, MAX_PHOTOS - form.photos.length);
    if (files.length > list.length) notify(`${MAX_PHOTOS} photos au maximum par machine.`);
    setBusy(true);
    try {
      const photos = [...form.photos];
      for (const f of list) photos.push(await shrinkPhoto(f, 800));
      if (photos.join("").length > MAX_SIZE) notify("Ces photos sont trop lourdes ensemble. Retirez-en une.");
      else set({ photos });
    } catch (e) {
      notify("Cette photo ne s'ouvre pas. Essayez-en une autre.");
    }
    setBusy(false);
  }

  function save(e) {
    e.preventDefault();
    onSave({ ...form, ...(form.drying !== "dryer" && { dryProgram: "", dryLevel: "" }), name: form.name.trim() || form.kind, product: form.detergent === "externe" ? form.product.trim() : "", note: form.note.trim() });
  }

  return (
    <Sheet title={initial.id ? "Modifier la machine" : "Ajouter une machine"} onClose={onClose}>
      <form onSubmit={save}>
        <div className="shots">
          {form.photos.map((p, i) => (
            <div key={p.slice(-40) + i} className="shot">
              <img src={p} alt={`Photo ${i + 1}`} />
              <button type="button" aria-label={`Retirer la photo ${i + 1}`} onClick={() => set({ photos: form.photos.filter((_, j) => j !== i) })}><Icon name="close" /></button>
            </div>
          ))}
          {form.photos.length < MAX_PHOTOS && (
            <>
              <label className="shot add-shot"><Icon name="camera" />Photo<input type="file" accept="image/*" capture="environment" disabled={busy} onChange={e => { addPhotos(e.target.files); e.target.value = ""; }} /></label>
              <label className="shot add-shot"><Icon name="plus" />Galerie<input type="file" accept="image/*" multiple disabled={busy} onChange={e => { addPhotos(e.target.files); e.target.value = ""; }} /></label>
            </>
          )}
        </div>
        <div className="kinds" role="group" aria-label="Type de linge">
          {KINDS.map(k => <button type="button" key={k.name} aria-pressed={form.kind === k.name} onClick={() => pickKind(k)}><span>{k.emoji}</span>{k.name}</button>)}
        </div>
        <label>Nom<input value={form.name} onChange={e => set({ name: e.target.value })} /></label>
        <label>Programme<select value={form.program} onChange={e => choose(e.target.value, form.temp)}>{PROGRAMS.map(p => <option key={p.name}>{p.name}</option>)}</select></label>
        {current.temps.length > 0 && (
          <div className="temps" role="group" aria-label="Température">
            {current.temps.map(t => <button type="button" key={t} aria-pressed={form.temp === t} onClick={() => set({ temp: t })}>{t}</button>)}
          </div>
        )}
        <fieldset className="calendars two">
          <legend>Lessive</legend>
          <label><input type="radio" name="soap" disabled={current.noTwinDos} checked={form.detergent === "twindos"} onChange={() => set({ detergent: "twindos" })} />TwinDos</label>
          <label><input type="radio" name="soap" checked={form.detergent === "externe"} onChange={() => set({ detergent: "externe" })} />Externe</label>
        </fieldset>
        {current.noTwinDos && <p className="tight muted">TwinDos ne s'utilise pas pour la laine et la soie. Mettez une lessive adaptée.</p>}
        {form.detergent === "externe" && <label>Quelle lessive (facultatif)<input value={form.product} onChange={e => set({ product: e.target.value })} placeholder="Lessive laine, détachant" /></label>}
        <fieldset className="calendars two">
          <legend>Sèche-linge</legend>
          <label><input type="radio" name="dry" checked={form.drying === "dryer"} onChange={() => dry(form.dryProgram || "Coton")} />Oui</label>
          <label><input type="radio" name="dry" checked={form.drying === "stewi"} onChange={() => set({ drying: "stewi" })} />Non, Stewi</label>
        </fieldset>
        {form.drying === "dryer" && (
          <div className="pair">
            <label>Programme<select value={form.dryProgram} onChange={e => dry(e.target.value)}>{DRY_PROGRAMS.map(p => <option key={p.name}>{p.name}</option>)}</select></label>
            {dryProgram(form.dryProgram).levels.length > 0 && <label>Niveau<select value={form.dryLevel} onChange={e => set({ dryLevel: e.target.value })}>{dryProgram(form.dryProgram).levels.map(l => <option key={l}>{l}</option>)}</select></label>}
          </div>
        )}
        {form.drying === "dryer" && dryProgram(form.dryProgram).note && <p className="tight muted">{dryProgram(form.dryProgram).note}</p>}
        <label>Remarque (facultatif)<input value={form.note} onChange={e => set({ note: e.target.value })} placeholder="Tache à traiter sur la manche" /></label>
        <button className="btn wide" disabled={busy}>{busy ? "Préparation des photos…" : "Enregistrer"}</button>
        {initial.id && <button type="button" className="btn quiet wide" onClick={onRemove}>Supprimer</button>}
      </form>
    </Sheet>
  );
}

export default function Laundry({ data, actions, who, notify }) {
  const [form, setForm] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [validating, setValidating] = useState(null);
  const [library, setLibrary] = useState(false);
  const models = byRecent(data.laundryModels);
  const all = data.laundry || [];
  const todo = waiting(all);
  const active = running(all);
  const wet = toDry(all);
  const done = finished(all);
  const other = PEOPLE[who === "moi" ? "epouse" : "moi"];

  const start = () => setForm({ kind: "Couleurs", name: "Couleurs", program: "Coton", temp: "40 °C", detergent: "twindos", product: "", drying: "dryer", dryProgram: "Coton", dryLevel: "Séchage normal", note: "", photos: [], status: "todo" });

  function save({ id, ...values }) {
    if (id) actions.update("laundry", id, values);
    else { actions.add("laundry", { ...values, by: who, createdAt: Date.now() }); notify(`« ${values.name} » est ajoutée. La liste part à ${other}.`); }
    setForm(null);
  }

  function drop(m, text) {
    actions.remove("laundry", m.id);
    setForm(null);
    notify(text, [{ label: "Annuler", run: () => actions.restore("laundry", m) }]);
  }

  function launch(m) {
    actions.update("laundry", m.id, { status: "running", startedBy: who, startedAt: Date.now() });
    notify(`« ${m.name} » est lancée`, [{ label: "Annuler", run: () => actions.update("laundry", m.id, { status: "todo" }) }]);
  }

  // Garde la machine pour plus tard. Renvoie de quoi annuler.
  function remember(m) {
    const old = findModel(models, m);
    const values = { ...recipe(m), lastUsed: Date.now(), uses: (old?.uses || 0) + 1 };
    if (!old) {
      const id = actions.add("laundryModels", values);
      return () => actions.remove("laundryModels", id);
    }
    actions.update("laundryModels", old.id, { ...values, photos: values.photos.length ? values.photos : old.photos });
    return () => actions.restore("laundryModels", old);
  }

  function redo(model) {
    const id = actions.add("laundry", { ...recipe(model), status: "todo", by: who, createdAt: Date.now() });
    setLibrary(false);
    notify(`« ${model.name} » est à faire. La liste part à ${other}.`, [{ label: "Annuler", run: () => actions.remove("laundry", id) }]);
  }

  function forget(model) {
    actions.remove("laundryModels", model.id);
    notify(`« ${model.name} » est oubliée`, [{ label: "Annuler", run: () => actions.restore("laundryModels", model) }]);
  }

  function validate(m, by) {
    setValidating(null);
    if (m.status === "done") { actions.update("laundry", m.id, { doneBy: by }); return; }
    const undoModel = remember(m);
    // Les photos sont gardées avec la machine à refaire, pas dans l'historique.
    actions.update("laundry", m.id, { status: "done", doneBy: by, doneAt: Date.now(), photos: [] });
    done.slice(HISTORY - 1).forEach(old => actions.remove("laundry", old.id));
    notify(`« ${m.name} » validé par ${PEOPLE[by]}`, [{ label: "Annuler", run: () => { actions.restore("laundry", m); undoModel(); } }]);
  }

  function clearHistory() {
    done.forEach(m => actions.remove("laundry", m.id));
    notify("Historique effacé", [{ label: "Annuler", run: () => done.forEach(m => actions.restore("laundry", m)) }]);
  }

  function washed(m) {
    // Machine ajoutée avant que le séchage existe : rien à sécher.
    if (!m.drying) { setValidating(m); return; }
    actions.update("laundry", m.id, { status: "drying" });
    notify(`« ${m.name} » : ${drying(m)}`, [{ label: "Annuler", run: () => actions.update("laundry", m.id, { status: "running" }) }]);
  }

  const time = t => new Date(t).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" });
  const card = (m, children) => <Machine key={m.id} machine={m} onEdit={() => setForm(m)} onPhoto={() => setViewing(m)}>{children}</Machine>;

  return (
    <>
      <h1>Lavage</h1>
      <button type="button" className="btn wide below" onClick={start}>Ajouter une machine</button>
      {models.length > 0 && <button type="button" className="btn outline wide below" onClick={() => setLibrary(true)}>Refaire une machine</button>}

      {active.length > 0 && <h2 className="gap">En cours</h2>}
      <ul>{active.map(m => card(m, (
        <div className="machine-foot">
          <small>Lancée à {time(m.startedAt)} par {PEOPLE[m.startedBy]}</small>
          <button type="button" className="btn small" onClick={() => washed(m)}>Lavage fini</button>
        </div>
      )))}</ul>

      {wet.length > 0 && <h2 className="gap">À sécher</h2>}
      <ul>{wet.map(m => card(m, <div className="machine-foot"><small /><button type="button" className="btn small" onClick={() => setValidating(m)}>Terminé</button></div>))}</ul>

      {todo.length > 0 && <h2 className="gap">À faire</h2>}
      <ul>{todo.map(m => card(m, <div className="machine-foot"><small>Ajoutée par {PEOPLE[m.by]}</small><button type="button" className="btn small" onClick={() => launch(m)}>Lancer</button></div>))}</ul>
      {data.laundry && all.length === done.length && <Empty>Aucune machine à faire. Photographiez le linge, choisissez le programme, et {other} reçoit la liste.</Empty>}
      {todo.length > 0 && (
        <button type="button" className="btn outline wide below" onClick={() => { notifyChange("lavage", todoText(all)); notify(`Liste envoyée à ${other}`); }}>Envoyer la liste à {other}</button>
      )}

      {done.length > 0 && (
        <>
          <div className="title-row gap-top"><h2>Terminées</h2><button type="button" className="link" onClick={clearHistory}>Effacer</button></div>
          <ul>{done.map(m => (
            <li key={m.id} className="done-row" data-who={m.doneBy}>
              <span className="done-check"><Icon name="check" /></span>
              <button type="button" onClick={() => setValidating(m)}>
                <b>{m.name}</b>
                <span>Validé par {PEOPLE[m.doneBy]}, {relative(toStr(new Date(m.doneAt))).toLowerCase()} à {time(m.doneAt)}</span>
              </button>
            </li>
          ))}</ul>
        </>
      )}

      {library && (
        <Sheet title="Refaire une machine" onClose={() => setLibrary(false)}>
          <p>Touchez une machine pour la modifier avant de l'ajouter.</p>
          {models.length === 0 && <Empty>Aucune machine gardée.</Empty>}
          <ul>{models.map(m => (
            <Machine key={m.id} machine={m} onPhoto={() => setViewing(m)}
              onEdit={() => { setLibrary(false); setForm({ ...recipe(m), status: "todo" }); }}>
              <div className="machine-foot">
                <small>{m.uses > 1 ? `Faite ${m.uses} fois` : "Faite 1 fois"}<button type="button" className="link" onClick={() => forget(m)}>Oublier</button></small>
                <button type="button" className="btn small" onClick={() => redo(m)}>Refaire</button>
              </div>
            </Machine>
          ))}</ul>
        </Sheet>
      )}
      {validating && (
        <Sheet title="Tâche validée par" onClose={() => setValidating(null)}>
          <p>{validating.name}</p>
          <div className="validators">
            {Object.entries(PEOPLE).map(([id, name]) => <button type="button" key={id} className="btn wide" data-who={id} onClick={() => validate(validating, id)}>{name}</button>)}
          </div>
        </Sheet>
      )}
      {form && <MachineForm key={form.id || "new"} initial={form} notify={notify} onSave={save} onRemove={() => drop(all.find(m => m.id === form.id), `« ${form.name} » est supprimée`)} onClose={() => setForm(null)} />}
      {viewing && <Sheet title={viewing.name} onClose={() => setViewing(null)}><div className="gallery">{viewing.photos.map((p, i) => <img key={i} src={p} alt={`Photo ${i + 1} de ${viewing.name}`} />)}</div></Sheet>}
    </>
  );
}
