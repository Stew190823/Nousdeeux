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

// Programmes de séchage des sèche-linge Miele T1.
const LEVELS = ["Séchage normal", "Fer à repasser"];
const ALL_LEVELS = ["Séchage intensif", "Séchage normal", "Fer à repasser", "Repasseuse"];
export const DRY_PROGRAMS = [
  { name: "Coton", levels: ALL_LEVELS },
  { name: "Synthétique", levels: LEVELS },
  { name: "Fin", levels: LEVELS },
  { name: "Automatic", levels: LEVELS },
  { name: "Express", levels: ALL_LEVELS },
  { name: "Chemises", levels: LEVELS },
  { name: "Jeans", levels: LEVELS },
  { name: "Textiles sport", levels: LEVELS },
  { name: "Finish vapeur", levels: [] },
  { name: "Finish laine", levels: [], note: "Finish laine ne sèche pas complètement : étendez ensuite sur le Stewi." },
  { name: "Air chaud", levels: [] },
  { name: "Autre programme", levels: [] },
];
export const dryProgram = name => DRY_PROGRAMS.find(p => p.name === name) || DRY_PROGRAMS[0];

// Un type de linge propose un programme, une température et un séchage, modifiables ensuite.
// Sans « dry », on propose d'étendre sur le Stewi.
export const KINDS = [
  { name: "Blanc", emoji: "🤍", program: "Coton", temp: "60 °C", dry: "Coton" },
  { name: "Couleurs", emoji: "🌈", program: "Coton", temp: "40 °C", dry: "Coton" },
  { name: "Foncé", emoji: "🖤", program: "Foncé / Jeans", temp: "30 °C" },
  { name: "Draps", emoji: "🛏️", program: "Coton", temp: "60 °C", dry: "Coton" },
  { name: "Serviettes", emoji: "🛁", program: "Coton", temp: "60 °C", dry: "Coton" },
  { name: "Chemises", emoji: "👔", program: "Chemises", temp: "40 °C" },
  { name: "Sport", emoji: "🎽", program: "Textiles sport", temp: "30 °C" },
  { name: "Délicat", emoji: "👗", program: "Fin", temp: "30 °C" },
  { name: "Laine", emoji: "🧶", program: "Laine", temp: "30 °C" },
  { name: "Autre", emoji: "🧺", program: "Coton", temp: "40 °C" },
];
export const kind = name => KINDS.find(k => k.name === name) || KINDS[KINDS.length - 1];

export const settings = m => [m.program, m.temp].filter(Boolean).join(" ");
export const soap = m => (m.detergent === "twindos" ? "TwinDos" : m.product ? `Lessive externe : ${m.product}` : "Lessive externe");
// Vide pour une machine ajoutée avant que le séchage existe.
export const drying = m => (m.drying === "dryer"
  ? `Sèche-linge ${[m.dryProgram, m.dryLevel && m.dryLevel.toLowerCase()].filter(Boolean).join(", ")}`
  : m.drying === "stewi" ? "Étendre sur le Stewi" : "");
export const label = m => `${m.name} (${[settings(m), soap(m), drying(m)].filter(Boolean).join(", ")})`;

const oldest = (a, b) => (a.createdAt || 0) - (b.createdAt || 0);
export const waiting = list => (list || []).filter(m => m.status === "todo").sort(oldest);
export const running = list => (list || []).filter(m => m.status === "running").sort(oldest);

export const toDry = list => (list || []).filter(m => m.status === "drying").sort(oldest);

export const finished = list => (list || []).filter(m => m.status === "done").sort((a, b) => b.doneAt - a.doneAt);

// Machines déjà faites, gardées avec photos et réglages pour être refaites.
const KEPT = ["kind", "name", "program", "temp", "detergent", "product", "drying", "dryProgram", "dryLevel", "note", "photos"];
export const recipe = m => Object.fromEntries(KEPT.map(k => [k, m[k] ?? (k === "photos" ? [] : "")]));
const signature = m => [m.name.trim().toLowerCase(), settings(m), soap(m), drying(m)].join("|");
// Même nom et mêmes réglages : c'est la même machine, on ne la garde qu'une fois.
export const findModel = (models, m) => (models || []).find(x => signature(x) === signature(m));
export const byRecent = models => [...(models || [])].sort((a, b) => b.lastUsed - a.lastUsed);

export function todoText(list) {
  const todo = waiting(list);
  return todo.length ? `${todo.length} machine${todo.length > 1 ? "s" : ""} à faire :\n${todo.map(m => `• ${label(m)}`).join("\n")}` : "";
}
