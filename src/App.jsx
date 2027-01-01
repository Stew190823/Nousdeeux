import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { doc, onSnapshot, setDoc } from "firebase/firestore";
import { auth, db } from "./lib/firebase";
import { makeActions, PEOPLE, useShared } from "./lib/store";
import { makeChangeLog } from "./lib/changes";
import { notifyChange, refreshNotifications } from "./lib/push";
import { Duo, Icon } from "./ui";
import Login from "./screens/Login";
import Settings from "./screens/Settings";
import Home from "./screens/Home";
import Agenda from "./screens/Agenda";
import Shopping from "./screens/Shopping";
import Freezer from "./screens/Freezer";
import Laundry from "./screens/Laundry";
import Messages from "./screens/Messages";

const SCREENS = {
  accueil: { label: "Accueil", view: Home },
  agenda: { label: "Agenda", view: Agenda },
  courses: { label: "Courses", view: Shopping },
  congelo: { label: "Congélo", view: Freezer },
  lavage: { label: "Lavage", view: Laundry },
  messages: { label: "Messages", view: Messages },
};

const readHash = () => (SCREENS[window.location.hash.slice(1)] ? window.location.hash.slice(1) : "accueil");

function readSeen() {
  try { return Number(localStorage.getItem("seenMessages")) || 0; } catch (e) { return 0; }
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [who, setWho] = useState(undefined);
  const [screen, setScreen] = useState(readHash);
  const [toast, setToast] = useState(null);
  const [settings, setSettings] = useState(false);
  const [seen, setSeen] = useState(readSeen);
  const [denied, setDenied] = useState(null);
  const timer = useRef();

  const notify = useCallback((text, actions = []) => {
    clearTimeout(timer.current);
    setToast({ text, actions });
    timer.current = setTimeout(() => setToast(null), actions.length ? 7000 : 4000);
  }, []);

  const { data, error } = useShared(Boolean(who));
  const latest = useRef(data);
  latest.current = data;
  const log = useMemo(() => makeChangeLog(notifyChange, () => latest.current), []);
  const actions = useMemo(() => makeActions(
    () => notify("Rien n'a été enregistré : la base a refusé la modification."),
    () => latest.current,
    log,
  ), [notify, log]);

  // En quittant l'appli, prévient tout de suite de ce qui attend encore.
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === "hidden") log.flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [log]);

  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); if (!u) setWho(undefined); setDenied(null); }), []);

  useEffect(() => {
    if (!user) return undefined;
    return onSnapshot(doc(db, "people", user.uid), s => {
      // Sans réseau, une fiche absente du téléphone n'est pas une fiche inexistante.
      if (s.exists() || !s.metadata.fromCache) setWho(s.data()?.who || null);
    }, e => setDenied(e.code || "inconnue"));
  }, [user]);

  useEffect(() => {
    const onHash = () => { setScreen(readHash()); window.scrollTo(0, 0); };
    const onPush = e => { if (e.data?.screen) window.location.hash = e.data.screen; };
    window.addEventListener("hashchange", onHash);
    navigator.serviceWorker?.addEventListener("message", onPush);
    return () => {
      window.removeEventListener("hashchange", onHash);
      navigator.serviceWorker?.removeEventListener("message", onPush);
    };
  }, []);

  useEffect(() => { if (who) refreshNotifications(who).catch(() => {}); }, [who]);

  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const update = () => setOffline(!navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);

  const unread = (data.messages || []).filter(m => m.from !== who && m.timestamp > seen).length;
  useEffect(() => {
    if (screen !== "messages" || !unread) return;
    const now = Date.now();
    setSeen(now);
    try { localStorage.setItem("seenMessages", String(now)); } catch (e) { /* stockage bloqué */ }
  }, [screen, unread]);

  const problem = denied || error;
  if (user === undefined) return <div className="splash"><Duo size={150} faces /></div>;
  if (!user) return <Login />;
  if (who === undefined && !problem) return <div className="splash"><Duo size={150} faces /></div>;
  if (who === null) {
    return (
      <div className="splash">
        <Duo size={150} faces />
        <h1>Qui utilise ce compte ?</h1>
        {["moi", "epouse"].map(id => (
          <button type="button" key={id} className="btn wide" data-who={id}
            onClick={() => setDoc(doc(db, "people", user.uid), { who: id }).catch(e => setDenied(e.code))}>{PEOPLE[id]}</button>
        ))}
      </div>
    );
  }

  const View = SCREENS[screen].view;
  const go = id => { window.location.hash = id; };
  return (
    <div className="app" data-who={who}>
      <header className="top">
        <button type="button" className="brand" onClick={() => go("accueil")}><Duo size={26} />Better Together</button>
        <button type="button" className="avatar" data-who={who} aria-label="Réglages" onClick={() => setSettings(true)}>{PEOPLE[who]?.[0] || "?"}</button>
      </header>
      {offline && <p className="offline" role="status">Pas de réseau. Vos changements partiront dès qu'il revient.</p>}
      {problem && (
        <p className="alert" role="alert">
          {problem === "permission-denied"
            ? "La base refuse l'accès à ce compte. Ajoutez son adresse e-mail dans les règles Firestore."
            : `Les données ne se chargent pas (erreur ${problem}).`}
        </p>
      )}
      <main>{who && <View data={data} actions={actions} who={who} notify={notify} go={go} />}</main>
      <nav className="tabs" aria-label="Écrans">
        {Object.entries(SCREENS).map(([id, s]) => (
          <a key={id} href={`#${id}`} aria-current={screen === id ? "page" : undefined}>
            <span className="tab-icon"><Icon name={id} />{id === "messages" && unread > 0 && <b className="badge">{unread > 9 ? "9+" : unread}</b>}</span>
            {s.label}
          </a>
        ))}
      </nav>
      {toast && (
        <div className="toast" role="status" popover="manual" key={toast.text} ref={el => { if (el?.showPopover && !el.matches(":popover-open")) el.showPopover(); }}>
          <span>{toast.text}</span>
          {toast.actions.map(a => <button type="button" key={a.label} onClick={() => { setToast(null); a.run(); }}>{a.label}</button>)}
        </div>
      )}
      {settings && <Settings who={who} email={user.email} notify={notify} onClose={() => setSettings(false)} />}
    </div>
  );
}
