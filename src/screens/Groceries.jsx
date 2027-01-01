import { useState } from "react";
import { AISLES, key, OWN, search } from "../lib/groceries";
import { Empty, Icon, IconButton, Sheet } from "../ui";

// Menu des articles : un toucher ajoute à la liste, un second retire.
export default function Groceries({ own, isListed, onToggle, onCreate, onForget, onDictate, listening, onClose }) {
  const [aisle, setAisle] = useState(AISLES[0].name);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  const names = own.map(o => o.text);
  const query = text.trim();
  const found = query ? search(query, names) : null;
  const shown = found || (aisle === OWN.name ? names : AISLES.find(a => a.name === aisle).items);
  const isNew = query && !found.some(t => key(t) === key(query));
  const removing = editing && !query && aisle === OWN.name;

  function create(e) {
    e.preventDefault();
    if (!query) return;
    if (isNew) onCreate(query);
    else { const hit = found.find(t => key(t) === key(query)); if (!isListed(hit)) onToggle(hit); }
    setText("");
  }

  return (
    <Sheet title="Choisir des articles" onClose={onClose}>
      <form className="add" onSubmit={create}>
        <input aria-label="Chercher ou ajouter un article" placeholder="Chercher ou ajouter" value={text} onChange={e => setText(e.target.value)} enterKeyHint="done" />
        <IconButton icon="mic" label="Dicter des articles" aria-pressed={listening} onClick={onDictate} />
      </form>
      {!query && (
        <div className="aisles" role="group" aria-label="Rayon">
          {[OWN, ...AISLES].map(a => <button type="button" key={a.name} aria-pressed={aisle === a.name} onClick={() => setAisle(a.name)}><span>{a.emoji}</span>{a.name}</button>)}
        </div>
      )}
      <div className="goods">
        {isNew && <button type="button" className="good new" onClick={create}><Icon name="plus" />Ajouter « {query} »</button>}
        {shown.map(t => (
          <button type="button" key={t} className="good" aria-pressed={removing ? undefined : isListed(t)}
            aria-label={removing ? `Oublier ${t}` : undefined} onClick={() => (removing ? onForget(own.find(o => o.text === t)) : onToggle(t))}>
            {removing ? <Icon name="close" /> : isListed(t) && <Icon name="check" />}{t}
          </button>
        ))}
      </div>
      {!query && aisle === OWN.name && (names.length === 0
        ? <Empty>Écrivez un article qui n'est pas dans la liste : il restera ici pour la prochaine fois.</Empty>
        : <button type="button" className="link" onClick={() => setEditing(!editing)}>{editing ? "Terminé" : "Oublier des articles"}</button>)}
      <button type="button" className="btn wide below" onClick={onClose}>Voir la liste</button>
    </Sheet>
  );
}
