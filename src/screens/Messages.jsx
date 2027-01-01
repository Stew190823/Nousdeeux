import { useEffect, useRef, useState } from "react";
import { PEOPLE } from "../lib/store";
import { relative, toStr } from "../lib/dates";
import { notifyMessage } from "../lib/push";
import { Empty, IconButton } from "../ui";

export default function Messages({ data, actions, who }) {
  const [text, setText] = useState("");
  const end = useRef(null);
  const list = [...(data.messages || [])].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)).slice(-200);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [list.length]);

  function send(e) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    actions.add("messages", { from: who, text: t, timestamp: Date.now() });
    notifyMessage(t);
    setText("");
  }

  const dayOf = m => toStr(new Date(m.timestamp || 0));
  return (
    <div className="chat">
      <h1>Messages</h1>
      {data.messages && list.length === 0 && <Empty>Écrivez le premier message.</Empty>}
      {list.map((m, i) => (
        <div key={m.id}>
          {(i === 0 || dayOf(list[i - 1]) !== dayOf(m)) && <p className="chat-day">{relative(dayOf(m))}</p>}
          <p className={m.from === who ? "bubble mine" : "bubble"} data-who={m.from}>
            {m.text}
            <time>{m.from !== who && `${PEOPLE[m.from]}, `}{new Date(m.timestamp || 0).toLocaleTimeString("fr-CH", { hour: "2-digit", minute: "2-digit" })}</time>
          </p>
        </div>
      ))}
      <div ref={end} className="chat-end" />
      <form className="add composer" onSubmit={send}>
        <input aria-label="Message" placeholder="Votre message" value={text} onChange={e => setText(e.target.value)} enterKeyHint="send" />
        <IconButton icon="send" label="Envoyer" type="submit" />
      </form>
    </div>
  );
}
