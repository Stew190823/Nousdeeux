// Dit si les réglages Vercel sont en place. N'affiche jamais leur valeur.
import { database } from "./_admin.js";

function keyState() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return "absente";
  try {
    const j = JSON.parse(raw);
    if (j.type !== "service_account" || !j.private_key || !j.client_email) return "incomplete";
    return j.project_id === "nousdeeux-ce98b" ? "ok" : "autre projet";
  } catch (e) {
    return "illisible";
  }
}

export default async function handler(req, res) {
  const cle = keyState();
  let base = "non testee";
  if (cle === "ok") {
    try { await database().doc("config/calendar").get(); base = "ok"; } catch (e) { console.error(e); base = `erreur ${e.code ?? ""}`.trim(); }
  }
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ cle, base, rappels: process.env.CRON_SECRET ? "ok" : "absent" });
}
