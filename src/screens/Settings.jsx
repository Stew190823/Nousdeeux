import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { PEOPLE } from "../lib/store";
import { enableNotifications } from "../lib/push";
import { Sheet } from "../ui";

export default function Settings({ who, email, notify, onClose }) {
  const [state, setState] = useState("");
  async function enable() {
    setState("Activation…");
    try { await enableNotifications(who); setState("Activées. Une notification d'essai arrive."); } catch (e) { setState(e.message); }
  }
  return (
    <Sheet title="Réglages" onClose={onClose}>
      <p>Connecté comme <b>{PEOPLE[who]}</b><br /><span className="muted">{email}</span></p>
      <p>Recevez les messages et, mardi et samedi, ce qu'il faut sortir du congélateur.</p>
      <button type="button" className="btn wide" onClick={enable}>Activer les notifications</button>
      {state && <p role="status">{state}</p>}
      <button type="button" className="btn quiet wide" onClick={() => signOut(auth).catch(() => notify("Déconnexion impossible"))}>Se déconnecter</button>
    </Sheet>
  );
}
