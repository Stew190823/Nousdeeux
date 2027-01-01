import { useState } from "react";
import { signOut } from "firebase/auth";
import { auth } from "../lib/firebase";
import { PEOPLE } from "../lib/store";
import { enableNotifications, morningOn, notificationsOn, setMorning, tryMorning } from "../lib/push";
import { calendarLinks } from "../lib/calendars";
import { Sheet } from "../ui";

export default function Settings({ who, email, notify, onClose }) {
  const [state, setState] = useState("");
  const [morning, setMorningState] = useState(morningOn);
  const [links, setLinks] = useState(null);
  const [linkState, setLinkState] = useState("");
  async function showLinks() {
    setLinkState("Préparation…");
    try { setLinks(await calendarLinks()); setLinkState(""); } catch (e) { setLinkState(e.message); }
  }
  async function copy(url) {
    try { await navigator.clipboard.writeText(url); notify("Lien copié"); } catch (e) { notify("La copie n'a pas fonctionné."); }
  }
  async function enable() {
    setState("Activation…");
    try { await enableNotifications(who); setState("Activées. Une notification d'essai arrive."); } catch (e) { setState(e.message); }
  }
  async function toggleMorning(on) {
    setMorningState(on);
    try { await setMorning(who, on); } catch (e) { setMorningState(!on); setState("Le changement n'a pas été enregistré. Réessayez avec du réseau."); }
  }
  async function sample() {
    setState("Envoi du résumé…");
    try { await tryMorning(who); setState("Le résumé arrive."); } catch (e) { setState(e.message); }
  }
  return (
    <Sheet title="Réglages" onClose={onClose}>
      <p>Connecté comme <b>{PEOPLE[who]}</b><br /><span className="muted">{email}</span></p>
      <p>Recevez les messages de {PEOPLE[who === "moi" ? "epouse" : "moi"]}, ses modifications dans l'agenda, les courses, le congélateur et le lavage, et un rappel mardi et samedi de ce qu'il faut sortir.</p>
      <button type="button" className="btn wide" onClick={enable}>Activer les notifications</button>
      {(notificationsOn() || state.startsWith("Activées")) && (
        <>
          <label className="check"><input type="checkbox" checked={morning} onChange={e => toggleMorning(e.target.checked)} />Résumé du jour, chaque matin vers 7 h</label>
          <button type="button" className="link" onClick={sample}>Recevoir le résumé maintenant</button>
        </>
      )}
      {state && <p role="status">{state}</p>}
      <h2 className="gap">Agenda du téléphone</h2>
      <p>Affichez vos trois calendriers dans l'agenda de ce téléphone. Ils se mettent à jour seuls ; Google Agenda peut prendre jusqu'à 12 heures.</p>
      {!links && <button type="button" className="btn outline wide" onClick={showLinks}>Obtenir les liens</button>}
      {linkState && <p role="status">{linkState}</p>}
      {links && (
        <>
          <ul className="items">
            {links.map(l => (
              <li key={l.who} className="item" data-who={l.who}>
                <b className="grow">{PEOPLE[l.who]}</b>
                <button type="button" className="link" onClick={() => copy(l.url)}>Copier</button>
                <a className="btn small" href={l.open} target="_blank" rel="noreferrer">Ajouter</a>
              </li>
            ))}
          </ul>
          <p className="muted">Gardez ces liens pour vous : ils donnent accès à vos événements.</p>
        </>
      )}
      <button type="button" className="btn quiet wide" onClick={() => signOut(auth).catch(() => notify("Déconnexion impossible"))}>Se déconnecter</button>
    </Sheet>
  );
}
