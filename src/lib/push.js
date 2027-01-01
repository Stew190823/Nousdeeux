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

// Inscrit ce téléphone, puis lui envoie une notification d'essai.
export async function enableNotifications(who) {
  if (!(await isSupported())) throw new Error("Ce navigateur ne gère pas les notifications. Sur iPhone, ajoutez d'abord l'appli à l'écran d'accueil.");
  if ((await Notification.requestPermission()) !== "granted") {
    throw new Error("Les notifications sont bloquées pour Better Together. Autorisez-les dans les réglages du téléphone.");
  }
  await navigator.serviceWorker.register("/sw.js");
  const serviceWorkerRegistration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { serviceWorkerRegistration });
  await setDoc(doc(db, "pushTokens", token), { who });
  const res = await call({ type: "test", token });
  if (!res.ok) throw new Error("Téléphone inscrit, mais l'essai n'est pas parti. Vérifiez la clé de service dans Vercel.");
}

export function notifyChange(screen, text) {
  call({ type: "change", screen, text }).catch(() => {});
}

export function notifyMessage(text) {
  call({ type: "message", text }).catch(() => {});
}
