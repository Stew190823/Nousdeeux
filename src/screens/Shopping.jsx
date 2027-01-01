import { useState } from "react";
import { PEOPLE } from "../lib/store";
import { key, parseList } from "../lib/groceries";
import { listen } from "../lib/speech";
import { Empty, Icon, IconButton } from "../ui";
import Groceries from "./Groceries";

const ORDER = ["nous", "moi", "epouse"];

export default function Shopping({ data, actions, who, notify }) {
  const [text, setText] = useState("");
  const [menu, setMenu] = useState(false);
  const [listening, setListening] = useState(false);
  const items = data.items || [];
  const todo = items.filter(i => !i.done);
  const done = items.filter(i => i.done);

  const own = [...(data.groceries || [])].sort((a, b) => a.text.localeCompare(b.text, "fr"));
  const find = (list, t) => list.find(i => key(i.text) === key(t));

  // Ajoute sans doublon ; un article déjà dans le panier revient dans la liste.
  // Renvoie de quoi annuler.
  function addAll(names) {
    const undo = [];
    names.forEach(t => {
      if (find(todo, t)) return;
      const old = find(done, t);
      if (old) {
        actions.update("items", old.id, { done: false });
        undo.push(() => actions.update("items", old.id, { done: true }));
      } else {
        const id = actions.add("items", { text: t, done: false, by: "nous", addedBy: who });
        undo.push(() => actions.remove("items", id));
      }
    });
    return undo;
  }

  function add(e) {
    e.preventDefault();
    // « lait, œufs, pain » ajoute trois articles.
    addAll(text.split(",").map(t => t.trim()).filter(Boolean));
    setText("");
  }

  async function dictate() {
    setListening(true);
    try {
      const names = parseList(await listen(), own.map(o => o.text));
      const undo = addAll(names);
      if (undo.length) notify(`Ajouté : ${names.join(", ")}`, [{ label: "Annuler", run: () => undo.forEach(u => u()) }]);
      else notify(`Déjà dans la liste : ${names.join(", ")}`);
    } catch (e) { notify(e.message); }
    setListening(false);
  }

  function toggle(t) {
    const old = find(todo, t);
    if (old) actions.remove("items", old.id); else addAll([t]);
  }

  function create(t) {
    const name = t.charAt(0).toUpperCase() + t.slice(1);
    addAll([name]);
    actions.add("groceries", { text: name });
    notify(`« ${name} » est ajouté et gardé dans vos articles`);
  }

  function forget(article) {
    actions.remove("groceries", article.id);
    notify(`« ${article.text} » est oublié`, [{ label: "Annuler", run: () => actions.restore("groceries", article) }]);
  }

  function clear() {
    done.forEach(i => actions.remove("items", i.id));
    notify(`${done.length} article${done.length > 1 ? "s" : ""} retiré${done.length > 1 ? "s" : ""}`, [{ label: "Annuler", run: () => done.forEach(i => actions.restore("items", i)) }]);
  }

  const line = i => (
    <li key={i.id} className={i.done ? "item done" : "item"} data-who={i.by}>
      <button type="button" className="tick" aria-pressed={i.done} onClick={() => actions.update("items", i.id, { done: !i.done })}>
        <span>{i.done && <Icon name="check" />}</span>{i.text}
      </button>
      {!i.done && (
        <button type="button" className="who" aria-label={`Pour ${PEOPLE[i.by]}, changer`}
          onClick={() => actions.update("items", i.id, { by: ORDER[(ORDER.indexOf(i.by) + 1) % 3] })}>{PEOPLE[i.by]}</button>
      )}
    </li>
  );

  return (
    <>
      <h1>Courses</h1>
      <form className="add" onSubmit={add}>
        <input aria-label="Article à ajouter" placeholder="Lait, œufs, pain" value={text} onChange={e => setText(e.target.value)} enterKeyHint="done" />
        <IconButton icon="mic" label="Dicter des articles" aria-pressed={listening} onClick={dictate} />
        <IconButton icon="plus" label="Ajouter" type="submit" />
      </form>
      {listening && <p role="status" className="hearing">J'écoute : « lait, deux paquets de pâtes, tomates »</p>}
      <button type="button" className="btn outline wide" onClick={() => setMenu(true)}>Choisir dans le menu</button>
      {data.items && items.length === 0 && <Empty>La liste est vide. Choisissez dans le menu, dictez, ou écrivez plusieurs articles séparés par des virgules.</Empty>}
      <ul className="items">{todo.map(line)}</ul>
      {done.length > 0 && (
        <>
          <div className="title-row"><h2>Dans le panier</h2><button type="button" className="link" onClick={clear}>Tout retirer</button></div>
          <ul className="items">{done.map(line)}</ul>
        </>
      )}
      {menu && <Groceries own={own} isListed={t => Boolean(find(todo, t))} onToggle={toggle} onCreate={create} onForget={forget} onDictate={dictate} listening={listening} onClose={() => setMenu(false)} />}
    </>
  );
}
