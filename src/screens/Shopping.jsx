import { useState } from "react";
import { PEOPLE } from "../lib/store";
import { Empty, Icon, IconButton } from "../ui";

const ORDER = ["nous", "moi", "epouse"];

export default function Shopping({ data, actions, who, notify }) {
  const [text, setText] = useState("");
  const items = data.items || [];
  const todo = items.filter(i => !i.done);
  const done = items.filter(i => i.done);

  function add(e) {
    e.preventDefault();
    // « lait, œufs, pain » ajoute trois articles.
    text.split(",").map(t => t.trim()).filter(Boolean).forEach(t => actions.add("items", { text: t, done: false, by: "nous", addedBy: who }));
    setText("");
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
        <IconButton icon="plus" label="Ajouter" type="submit" />
      </form>
      {data.items && items.length === 0 && <Empty>La liste est vide. Séparez plusieurs articles par des virgules.</Empty>}
      <ul className="items">{todo.map(line)}</ul>
      {done.length > 0 && (
        <>
          <div className="title-row"><h2>Dans le panier</h2><button type="button" className="link" onClick={clear}>Tout retirer</button></div>
          <ul className="items">{done.map(line)}</ul>
        </>
      )}
    </>
  );
}
