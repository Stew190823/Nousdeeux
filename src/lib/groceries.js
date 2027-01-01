// Articles proposés, par rayon.
const list = text => text.split(",").map(t => t.trim());
export const AISLES = [
  { name: "Fruits", emoji: "🍎", items: list("Pommes, Bananes, Oranges, Clémentines, Citrons, Poires, Raisin, Kiwis, Fraises, Framboises, Myrtilles, Ananas, Mangue, Avocats, Pêches, Melon, Fruits secs, Noix") },
  { name: "Légumes", emoji: "🥕", items: list("Pommes de terre, Carottes, Tomates, Salade, Concombre, Courgettes, Poivrons, Oignons, Ail, Échalotes, Champignons, Brocoli, Chou-fleur, Poireaux, Épinards, Haricots verts, Fenouil, Aubergine, Courge, Endives, Radis, Herbes fraîches, Gingembre") },
  { name: "Frais", emoji: "🧀", items: list("Lait, Beurre, Œufs, Yogourts, Crème entière, Demi-crème, Crème fraîche, Fromage blanc, Séré, Gruyère, Mozzarella, Parmesan, Feta, Fromage râpé, Fromage à raclette, Fondue, Vacherin, Pâte feuilletée, Pâte brisée, Pâte à pizza, Houmous, Tofu") },
  { name: "Viande et poisson", emoji: "🥩", items: list("Poulet, Viande hachée, Steaks, Émincé, Rôti, Côtelettes, Jambon, Lardons, Saucisses, Cervelas, Viande séchée, Salami, Saumon, Filets de perche, Cabillaud, Crevettes, Thon frais") },
  { name: "Pain", emoji: "🥖", items: list("Pain, Baguette, Tresse, Pain de mie, Petits pains, Croissants, Pain à burger, Wraps, Biscottes") },
  { name: "Épicerie", emoji: "🍝", items: list("Pâtes, Riz, Semoule, Polenta, Quinoa, Lentilles, Pois chiches, Farine, Sucre, Sel, Poivre, Huile d'olive, Huile de colza, Vinaigre, Moutarde, Mayonnaise, Ketchup, Sauce tomate, Tomates pelées, Thon en boîte, Maïs, Cornichons, Bouillon, Sauce soja, Lait de coco, Épices, Levure, Maïzena") },
  { name: "Petit-déj et sucré", emoji: "🍫", items: list("Café, Thé, Chocolat en poudre, Céréales, Müesli, Confiture, Miel, Pâte à tartiner, Chocolat, Biscuits, Compote, Bonbons, Chips, Cacahuètes, Crackers") },
  { name: "Surgelés", emoji: "🧊", items: list("Glace, Pizza surgelée, Légumes surgelés, Petits pois, Frites, Röstis, Fruits surgelés, Poisson pané, Glaçons") },
  { name: "Boissons", emoji: "🥤", items: list("Eau plate, Eau gazeuse, Jus d'orange, Jus de pomme, Sirop, Coca, Limonade, Thé froid, Bière, Vin rouge, Vin blanc, Prosecco") },
  { name: "Ménage", emoji: "🧽", items: list("Papier toilette, Papier ménage, Sacs poubelle, Sacs taxés, Liquide vaisselle, Tablettes lave-vaisselle, Lessive, Adoucissant, Éponges, Nettoyant, Papier cuisson, Papier aluminium, Film alimentaire, Sacs de congélation, Piles, Ampoules") },
  { name: "Hygiène", emoji: "🧴", items: list("Shampoing, Gel douche, Savon, Dentifrice, Brosses à dents, Déodorant, Mouchoirs, Coton, Rasoirs, Crème solaire, Crème hydratante, Serviettes hygiéniques, Pansements") },
];
export const OWN = { name: "Nos articles", emoji: "⭐" };

// « Œufs », « oeuf » et « ŒUFS » désignent le même article.
const plain = t => t.toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ").replace(/-/g, " ");
export const key = t => plain(t).split(/\s+/).filter(Boolean).map(w => (w.length > 3 ? w.replace(/[sx]$/, "") : w)).join(" ");

export function search(text, own) {
  const q = key(text);
  const all = [...own, ...AISLES.flatMap(a => a.items)];
  const unique = all.filter((t, i) => all.findIndex(x => key(x) === key(t)) === i);
  const hits = unique.filter(t => key(t).includes(q));
  return hits.sort((a, b) => key(b).startsWith(q) - key(a).startsWith(q));
}

const FILLER = /^(?:(?:alors|euh|et|puis|ajoute[rz]?|il (?:me |nous )?faut|il faudrait|on a besoin|j'ai besoin|achète[rz]?|prends|du|de la|de l'|de|des|d'|le|la|les|l')(?:\s+|(?<=')))+/i;
const tidy = t => {
  const s = t.trim().replace(/[.!?]+$/, "").replace(/’/g, "'").replace(FILLER, "").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Découpe une phrase dictée en articles. La dictée ne met souvent pas de virgules :
// « lait œufs deux paquets de pâtes » est alors coupé grâce aux articles connus.
export function parseList(text, own = []) {
  const known = [...own, ...AISLES.flatMap(a => a.items)].map(t => key(t).split(" ")).sort((a, b) => b.length - a.length);
  const out = [];
  text.replace(/’/g, "'").split(/[,;\n]|\s(?:et|puis|plus|ainsi que)\s/i).forEach(part => {
    // Chaque mot d'origine peut donner plusieurs mots simples (« d'olive »).
    const words = part.trim().split(/\s+/).filter(Boolean);
    const flat = words.flatMap((w, i) => key(w).split(" ").filter(Boolean).map(k => ({ k, i })));
    const ends = [];
    for (let p = 0; p < flat.length;) {
      const hit = known.find(ks => ks.every((k, j) => flat[p + j]?.k === k));
      if (hit) { ends.push(flat[p + hit.length - 1].i); p += hit.length; } else p += 1;
    }
    if (ends.length < 2) { out.push(part); return; }
    let from = 0;
    ends.forEach((end, n) => {
      const to = n === ends.length - 1 ? words.length : end + 1;
      out.push(words.slice(from, to).join(" "));
      from = to;
    });
  });
  const clean = out.map(tidy).filter(Boolean);
  return clean.filter((t, i) => clean.findIndex(x => key(x) === key(t)) === i);
}
