import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "./firebase";

async function readKey() {
  const ref = doc(db, "config", "calendar");
  const saved = (await getDoc(ref)).data()?.key;
  if (saved) return saved;
  const key = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, "0")).join("");
  await setDoc(ref, { key });
  return key;
}

// Adresses d'abonnement des trois calendriers, après vérification qu'elles répondent.
export async function calendarLinks() {
  const key = await readKey();
  const path = who => `${window.location.host}/api/calendar?c=${who}&k=${key}`;
  const res = await fetch(`/api/calendar?c=nous&k=${key}`);
  if (!res.ok) throw new Error("Pas encore disponible : il manque la clé de service Firebase dans Vercel.");
  const apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent);
  return ["moi", "epouse", "nous"].map(who => ({
    who,
    url: `https://${path(who)}`,
    open: apple ? `webcal://${path(who)}` : `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(`webcal://${path(who)}`)}`,
  }));
}
