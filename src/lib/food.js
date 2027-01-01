import { daysBetween, format, today } from "./dates";

// Durées indicatives de conservation au congélateur, en mois. Modifiables pour chaque aliment.
export const CATEGORIES = [
  { id: "viande", label: "Viande", emoji: "🥩", months: 6 },
  { id: "hachee", label: "Viande hachée", emoji: "🍔", months: 3 },
  { id: "volaille", label: "Volaille", emoji: "🍗", months: 9 },
  { id: "poisson", label: "Poisson", emoji: "🐟", months: 3 },
  { id: "legumes", label: "Légumes", emoji: "🥦", months: 10 },
  { id: "fruits", label: "Fruits", emoji: "🍓", months: 10 },
  { id: "maison", label: "Plat maison", emoji: "🍲", months: 3 },
  { id: "pain", label: "Pain", emoji: "🥖", months: 2 },
  { id: "glace", label: "Glace", emoji: "🍨", months: 3 },
  { id: "autre", label: "Autre", emoji: "📦", months: 6 },
];
export const category = id => CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

export const SOON = 30;
export const byDate = (a, b) => a.useBy.localeCompare(b.useBy);
export const isSoon = f => daysBetween(today(), f.useBy) <= SOON;

export function deadline(useBy) {
  const n = daysBetween(today(), useBy);
  if (n < 0) return { level: "late", text: `Date dépassée depuis ${-n} jour${n < -1 ? "s" : ""}` };
  if (n === 0) return { level: "late", text: "À manger aujourd'hui" };
  if (n <= SOON) return { level: "soon", text: `Encore ${n} jour${n > 1 ? "s" : ""}` };
  return { level: "ok", text: `Jusqu'au ${format(useBy, { day: "numeric", month: "long", year: "numeric" })}` };
}

const NUMBERS = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };

// « trois filets de perche » -> { qty: 3, name: "Filets de perche" }
export function parseSpeech(text) {
  const words = text.trim().split(/\s+/);
  const first = words[0].toLowerCase();
  const qty = /^\d+$/.test(first) ? Number(first) : NUMBERS[first];
  const rest = qty && words.length > 1 ? words.slice(1).join(" ") : words.join(" ");
  const name = rest.charAt(0).toUpperCase() + rest.slice(1);
  return qty && words.length > 1 ? { qty, name } : { name };
}

// Réduit la photo pour qu'elle tienne dans la fiche.
export async function shrinkPhoto(file, side = 400) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, side / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.7);
  } finally {
    URL.revokeObjectURL(url);
  }
}
