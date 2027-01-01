import { useState } from "react";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { auth } from "../lib/firebase";
import { Duo } from "../ui";

const ERRORS = {
  "auth/invalid-credential": "L'adresse ou le mot de passe ne correspond pas.",
  "auth/wrong-password": "L'adresse ou le mot de passe ne correspond pas.",
  "auth/user-not-found": "L'adresse ou le mot de passe ne correspond pas.",
  "auth/invalid-email": "Cette adresse e-mail n'est pas valide.",
  "auth/too-many-requests": "Trop d'essais. Attendez quelques minutes.",
  "auth/network-request-failed": "Pas de réseau. Réessayez une fois connecté.",
};
const explain = e => ERRORS[e.code] || (String(e.code).includes("api-key")
  ? "La clé Firebase de l'appli n'est pas valide."
  : `Connexion impossible (${e.code}).`);

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setNote("");
    try { await signInWithEmailAndPassword(auth, email.trim(), password); } catch (err) { setNote(explain(err)); setBusy(false); }
  }

  async function reset() {
    if (!email.trim()) { setNote("Écrivez d'abord votre adresse e-mail."); return; }
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNote("Si cette adresse a un compte, un e-mail vient de partir.");
    } catch (err) { setNote(explain(err)); }
  }

  return (
    <form className="splash" onSubmit={submit}>
      <Duo size={150} faces />
      <h1>Better Together</h1>
      <label>Adresse e-mail<input type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      {note && <p role="alert">{note}</p>}
      <button className="btn wide" disabled={busy}>{busy ? "Connexion…" : "Se connecter"}</button>
      <button type="button" className="link" onClick={reset}>Mot de passe oublié</button>
    </form>
  );
}
