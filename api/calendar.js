// Calendrier en lecture seule, par abonnement : /api/calendar?c=moi&k=CLE
// La clé est au hasard, rangée dans la base. La supprimer (config/calendar) coupe les abonnements.
import { database } from "./_admin.js";
import { CALENDARS, toIcs } from "./_ics.js";

export default async function handler(req, res) {
  try {
    const { c, k } = req.query;
    const db = database();
    const key = (await db.doc("config/calendar").get()).data()?.key;
    if (!key || k !== key || !Object.hasOwn(CALENDARS, c)) return res.status(404).end();
    const events = (await db.collection("events").get()).docs.map(d => ({ ...d.data(), id: d.id }));
    res.setHeader("Content-Type", "text/calendar; charset=utf-8");
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).send(toIcs(c, events));
  } catch (e) {
    console.error(e);
    return res.status(500).end();
  }
}
