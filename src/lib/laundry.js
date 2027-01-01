// Programmes et températures du mode d'emploi Miele W1 (PowerWash, TwinDos).
// Miele : TwinDos ne peut pas être sélectionné pour la laine et la soie.
const TO_40 = ["Froid", "20 °C", "30 °C", "40 °C"];
const TO_60 = [...TO_40, "60 °C"];
const ALL = [...TO_60, "90 °C"];

export const PROGRAMS = [
  { name: "Coton", temps: ALL },
  { name: "ECO 40-60", temps: [] },
  { name: "QuickPowerWash", temps: ["40 °C", "60 °C"] },
  { name: "Synthétique", temps: TO_60 },
  { name: "Fin", temps: TO_40 },
  { name: "Express 20", temps: TO_40 },
  { name: "Foncé / Jeans", temps: TO_60 },
  { name: "Chemises", temps: TO_60 },
  { name: "Textiles sport", temps: TO_60 },
  { name: "Duvet / couvertures", temps: TO_60 },
  { name: "Laine", temps: TO_40, noTwinDos: true },
  { name: "Soie", temps: ["Froid", "20 °C", "30 °C"], noTwinDos: true },
  { name: "Autre programme", temps: ALL },
];
export const program = name => PROGRAMS.find(p => p.name === name) || PROGRAMS[PROGRAMS.length - 1];

// Un type de linge propose un programme et une température, modifiables ensuite.
export const KINDS = [
  { name: "Blanc", emoji: "🤍", program: "Coton", temp: "60 °C" },
  { name: "Couleurs", emoji: "🌈", program: "Coton", temp: "40 °C" },
  { name: "Foncé", emoji: "🖤", program: "Foncé / Jeans", temp: "30 °C" },
  { name: "Draps", emoji: "🛏️", program: "Coton", temp: "60 °C" },
  { name: "Serviettes", emoji: "🛁", program: "Coton", temp: "60 °C" },
  { name: "Chemises", emoji: "👔", program: "Chemises", temp: "40 °C" },
  { name: "Sport", emoji: "🎽", program: "Textiles sport", temp: "30 °C" },
  { name: "Délicat", emoji: "👗", program: "Fin", temp: "30 °C" },
  { name: "Laine", emoji: "🧶", program: "Laine", temp: "30 °C" },
  { name: "Autre", emoji: "🧺", program: "Coton", temp: "40 °C" },
];
export const kind = name => KINDS.find(k => k.name === name) || KINDS[KINDS.length - 1];

export const settings = m => [m.program, m.temp].filter(Boolean).join(" ");
export const soap = m => (m.detergent === "twindos" ? "TwinDos" : m.product ? `Lessive externe : ${m.product}` : "Lessive externe");
export const label = m => `${m.name} (${settings(m)}, ${soap(m)})`;

const oldest = (a, b) => (a.createdAt || 0) - (b.createdAt || 0);
export const waiting = list => (list || []).filter(m => m.status === "todo").sort(oldest);
export const running = list => (list || []).filter(m => m.status === "running").sort(oldest);

export function todoText(list) {
  const todo = waiting(list);
  return todo.length ? `${todo.length} machine${todo.length > 1 ? "s" : ""} à faire :\n${todo.map(m => `• ${label(m)}`).join("\n")}` : "";
}
