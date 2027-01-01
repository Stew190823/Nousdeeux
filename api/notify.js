// Envoi des notifications (Vercel).
// Variables à définir dans Vercel : FIREBASE_SERVICE_ACCOUNT (JSON complet) et CRON_SECRET.
import { getAuth } from "firebase-admin/auth";
import { getMessaging } from "firebase-admin/messaging";
import { database } from "./_admin.js";
import { morning } from "./_morning.js";

const NAMES = { moi: "Stew", epouse: "Laurettina" };
const CHANGED = { agenda: "a modifié l'agenda", courses: "a modifié les courses", congelo: "a modifié le congélateur", lavage: "a mis à jour le lavage" };

export function freezerText(foods, today) {
  const due = foods
    .filter(f => f.useBy && (Date.parse(f.useBy) - Date.parse(today)) / 86400000 <= 30)
    .sort((a, b) => a.useBy.localeCompare(b.useBy));
  if (!due.length) return null;
  const names = due.slice(0, 3).map(f => f.name).join(", ");
  return due.length > 3 ? `${names} et ${due.length - 3} de plus` : names;
}

async function send(db, tokens, data) {
  if (!tokens.length) return 0;
  const result = await getMessaging().sendEachForMulticast({ tokens, data, webpush: { headers: { Urgency: "high" } } });
  // Oublie les téléphones qui ne sont plus inscrits.
  await Promise.all(result.responses.map((r, i) =>
    r.error?.code === "messaging/registration-token-not-registered" ? db.doc(`pushTokens/${tokens[i]}`).delete() : null));
  return result.successCount;
}

async function morningData(db) {
  const read = async (name, ...fields) => (await (fields.length ? db.collection(name).select(...fields) : db.collection(name)).get()).docs.map(d => d.data());
  const [events, foods, laundry] = await Promise.all([read("events"), read("freezerItems", "name", "useBy"), read("laundry", "name", "status")]);
  return { events, foods, laundry };
}

const sendMorning = (db, who, tokens, data, today) => send(db, tokens, { ...morning(who, data, today), screen: "accueil", weather: "1" });

// Vrai une seule fois par jour, même si Vercel appelle deux fois.
const firstToday = (db, today) => db.runTransaction(async t => {
  const ref = db.doc("config/morning");
  if ((await t.get(ref)).data()?.date === today) return false;
  t.set(ref, { date: today });
  return true;
});

export default async function handler(req, res) {
  try {
    const db = database();
    const bearer = (req.headers.authorization || "").replace(/^Bearer /, "");

    if (req.method === "GET") {
      if (!process.env.CRON_SECRET || bearer !== process.env.CRON_SECRET) return res.status(401).end();
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
      if (req.query.job === "matin") {
        // Appelé à 5 h et à 6 h UTC : l'un des deux tombe entre 7 h et 8 h, été comme hiver.
        const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hour: "2-digit", hourCycle: "h23" }).format(new Date()));
        if (hour < 7 || !(await firstToday(db, today))) return res.status(200).json({ sent: 0 });
        const data = await morningData(db);
        const phones = (await db.collection("pushTokens").get()).docs.map(d => ({ id: d.id, ...d.data() })).filter(t => t.morning !== false);
        const sent = await Promise.all(Object.keys(NAMES).map(who => sendMorning(db, who, phones.filter(t => t.who === who).map(t => t.id), data, today)));
        return res.status(200).json({ sent: sent.reduce((a, b) => a + b, 0) });
      }
      const foods = (await db.collection("freezerItems").select("name", "useBy").get()).docs.map(d => d.data());
      const body = freezerText(foods, today);
      if (!body) return res.status(200).json({ sent: 0 });
      const tokens = (await db.collection("pushTokens").get()).docs.map(d => d.id);
      return res.status(200).json({ sent: await send(db, tokens, { title: "À sortir du congélateur", body, screen: "congelo" }) });
    }

    if (req.method !== "POST") return res.status(405).end();
    const user = await getAuth().verifyIdToken(bearer).catch(() => null);
    // La fiche « people » ne peut être créée que par les deux adresses autorisées dans firestore.rules.
    const person = user && (await db.doc(`people/${user.uid}`).get()).data();
    if (!person) return res.status(403).end();

    const { type, token, text, screen } = req.body || {};
    const all = (await db.collection("pushTokens").get()).docs.map(d => ({ id: d.id, ...d.data() }));
    if (type === "test") {
      const mine = all.filter(t => t.id === token).map(t => t.id);
      const sent = await send(db, mine, { title: "Better Together", body: "Les notifications marchent sur ce téléphone.", screen: "accueil" });
      return res.status(sent ? 200 : 502).json({ sent });
    }
    if (type === "morning") {
      const mine = all.filter(t => t.id === token).map(t => t.id);
      const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich" }).format(new Date());
      const sent = await sendMorning(db, person.who, mine, await morningData(db), today);
      return res.status(sent ? 200 : 502).json({ sent });
    }
    if (type === "message") {
      const others = all.filter(t => t.who !== person.who).map(t => t.id);
      const sent = await send(db, others, { title: NAMES[person.who] || "Better Together", body: String(text || "").slice(0, 200), screen: "messages" });
      return res.status(200).json({ sent });
    }
    if (type === "change" && Object.hasOwn(CHANGED, screen) && text) {
      const others = all.filter(t => t.who !== person.who).map(t => t.id);
      const sent = await send(db, others, { title: `${NAMES[person.who] || "Better Together"} ${CHANGED[screen]}`, body: String(text).slice(0, 600), screen });
      return res.status(200).json({ sent });
    }
    return res.status(400).end();
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Envoi impossible" });
  }
}
