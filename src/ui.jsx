import { useEffect, useRef, useState } from "react";
import { PEOPLE } from "./lib/store";

const PATHS = {
  accueil: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z",
  agenda: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.5h16M8 3.5V7M16 3.5V7",
  courses: "M4 9h16l-1.6 10a1 1 0 0 1-1 .9H6.600a1 1 0 0 1-1-.9zM8.500 9 11 4M15.500 9 13 4",
  congelo: "M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500",
  messages: "M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-7l-4.500 4v-4H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  left: "M14.500 5.500 8 12l6.500 6.500",
  right: "M9.500 5.500 16 12l-6.500 6.500",
  check: "M5 12.500 10 17.500 19 7",
  mic: "M12 4a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-5 0v-5A2.500 2.500 0 0 1 12 4zM6 11.500a6 6 0 0 0 12 0M12 17.500V21",
  camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400z",
  send: "M5 12 20 5l-5 15-3.500-6z",
};

export function Icon({ name }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
  );
}

export function IconButton({ icon, label, ...props }) {
  return <button type="button" className="icon-btn" aria-label={label} {...props}><Icon name={icon} /></button>;
}

// La signature de l'appli : deux formes qui font un cœur une fois réunies.
// Chacune garde sa couleur, la partie commune prend celle du couple.
let hearts = 0;
export function Duo({ size = 34, faces = false }) {
  const [id] = useState(() => `duo${hearts++}`);
  const shape = { width: 82, height: 48, rx: 24 };
  return (
    <svg width={size * 1.1} height={size} viewBox="11 13 98 76" aria-hidden="true">
      <clipPath id={id}><rect {...shape} x="7" y="26" transform="rotate(45 48 50)" /></clipPath>
      <rect {...shape} x="7" y="26" transform="rotate(45 48 50)" fill="var(--moi)" />
      <rect {...shape} x="31" y="26" transform="rotate(-45 72 50)" fill="var(--epouse)" />
      <g clipPath={`url(#${id})`}><rect {...shape} x="31" y="26" transform="rotate(-45 72 50)" fill="var(--nous)" /></g>
      {faces && (
        <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
          <path d="M27 36q3 3.500 6 0M40 36q3 3.500 6 0M33 43q3.500 3.500 7 0" />
          <path d="M74 36q3 3.500 6 0M87 36q3 3.500 6 0M80 43q3.500 3.500 7 0" />
        </g>
      )}
    </svg>
  );
}

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={onClose}
      onClick={e => e.target === ref.current && ref.current.close()}>
      <div className="sheet-body">
        <div className="sheet-head">
          <h2>{title}</h2>
          <IconButton icon="close" label="Fermer" onClick={() => ref.current.close()} />
        </div>
        {children}
      </div>
    </dialog>
  );
}

// Un ou deux calendriers à cocher. Les deux cochés = « nous ».
export function CalendarPicker({ value, onChange }) {
  const picked = value === "nous" ? ["moi", "epouse"] : [value];
  function toggle(id) {
    if (!picked.includes(id)) onChange("nous");
    else if (picked.length === 2) onChange(id === "moi" ? "epouse" : "moi");
  }
  return (
    <fieldset className="calendars">
      <legend>Dans le calendrier de</legend>
      {["moi", "epouse"].map(id => (
        <label key={id} data-who={id}>
          <input type="checkbox" checked={picked.includes(id)} onChange={() => toggle(id)} />{PEOPLE[id]}
        </label>
      ))}
    </fieldset>
  );
}

export function Empty({ children, action, onAction }) {
  return (
    <div className="empty">
      <p>{children}</p>
      {action && <button type="button" className="btn" onClick={onAction}>{action}</button>}
    </div>
  );
}
