import { doc, setDoc } from "firebase/firestore";
import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { app, auth, db } from "./firebase";

async function call(body) {
  const token = await auth.currentUser.getIdToken();
  return fetch("/api/notify", {
    method: "POST",
    keepalive: true, // part même si on quitte l'appli juste après
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
}

const allowed = () => "Notification" in window && Notification.permission === "granted";
export const notificationsOn = allowed;

async function phoneToken() {
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  return getToken(getMessaging(app), { serviceWorkerRegistration });
}

export function morningOn() {
  try { return localStorage.getItem("morning") !== "off"; } catch (e) { return true; }
}

const register = async who => {
  const token = await phoneToken();
  await setDoc(doc(db, "pushTokens", token), { who, morning: morningOn() });
  return token;
};

// Inscrit ce téléphone, puis lui envoie une notification d'essai.
export async function enableNotifications(who) {
  if (!(await isSupported())) throw new Error("Ce navigateur ne gère pas les notifications. Sur iPhone, ajoutez d'abord l'appli à l'écran d'accueil.");
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Les notifications sont bloquées pour Better Together. Autorisez-les dans les réglages du téléphone.");
  }
  const token = await register(who);
  const res = await call({ type: "test", token });
  if (!res.ok) throw new Error("Téléphone inscrit, mais l'essai n'est pas parti. Vérifiez la clé de service dans Vercel.");
}

// À l'ouverture : l'adresse de notification du téléphone change parfois, on la remet à jour.
export async function refreshNotifications(who) {
  if (allowed() && navigator.onLine && (await isSupported())) await register(who);
}

export async function setMorning(who, on) {
  try { localStorage.setItem("morning", on ? "on" : "off"); } catch (e) { /* stockage bloqué */ }
  await register(who);
}

export async function tryMorning(who) {
  const res = await call({ type: "morning", token: await register(who) });
  if (!res.ok) throw new Error("Le résumé n'est pas parti. Réessayez dans un moment.");
}

export function notifyChange(screen, text) {
  call({ type: "change", screen, text }).catch(() => {});
}

export function notifyMessage(text) {
  call({ type: "message", text }).catch(() => {});
}
