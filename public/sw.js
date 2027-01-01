// 1. Garde l'appli sur le téléphone pour l'ouvrir sans réseau.
// 2. Affiche les notifications, même appli fermée.
const APP = "app";
const FONTS = "polices";
const PRIVATE = "telephone"; // dernière position connue, pour la météo du matin : ne quitte pas ce téléphone
const PATIENCE = 3000;

// Enregistre la page seulement quand tous ses fichiers le sont : une version à moitié
// téléchargée ne remplace jamais celle qui marche.
async function store(response) {
  const html = await response.clone().text();
  const files = [...new Set(html.match(/\/assets\/[^"']+/g) || [])];
  if (!files.length) return;
  const cache = await caches.open(APP);
  const extra = ["/manifest.json", "/logo192.png"];
  const missing = [];
  for (const f of files) if (!(await cache.match(f, { ignoreVary: true }))) missing.push(f);
  await cache.addAll([...missing, ...extra]);
  await cache.put("/", response);
  const keep = [...files, ...extra, "/"];
  for (const key of await cache.keys()) if (!keep.includes(new URL(key.url).pathname)) await cache.delete(key);
}

self.addEventListener("install", event => {
  self.skipWaiting();
  event.waitUntil(fetch("/", { cache: "no-store" }).then(r => r.ok && store(r)).catch(() => {}));
});
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

// La version du réseau si elle arrive vite, sinon celle du téléphone.
function openPage(event) {
  const network = fetch(event.request).then(response => {
    if (response.ok) event.waitUntil(store(response.clone()).catch(() => {}));
    return response;
  });
  return (async () => {
    const saved = await (await caches.open(APP)).match("/", { ignoreVary: true });
    if (!saved) return network;
    const late = new Promise(resolve => { setTimeout(resolve, PATIENCE, saved); });
    return Promise.race([network.then(r => (r.ok ? r : saved), () => saved), late]);
  })();
}

async function fromPhone(cacheName, request) {
  const cache = await caches.open(cacheName);
  const saved = await cache.match(request, { ignoreVary: true });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok && cacheName === FONTS) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    if (request.mode === "navigate" && url.pathname === "/") event.respondWith(openPage(event));
    else if (url.pathname.startsWith("/assets/") || ["/manifest.json", "/logo192.png"].includes(url.pathname)) event.respondWith(fromPhone(APP, request));
  } else if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    event.respondWith(fromPhone(FONTS, request));
  }
});

const SKY = [["thunder", "orages"], ["sleet", "pluie et neige"], ["snow", "neige"], ["showers", "averses"], ["rain", "pluie"], ["fog", "brouillard"], ["partlycloudy", "partiellement nuageux"], ["cloudy", "couvert"], ["fair", "peu nuageux"], ["clearsky", "ciel dégagé"]];

// « Fribourg : 2° à 6°, averses, 3 mm »
async function weatherLine() {
  const saved = await (await caches.open(PRIVATE)).match("/position");
  if (!saved) return "";
  const { lat, lon, place } = await saved.json();
  const res = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${lat}&lon=${lon}`);
  const now = new Date();
  const hours = (await res.json()).properties.timeseries.filter(e => {
    const t = new Date(e.time);
    return t.toDateString() === now.toDateString() && t.getHours() <= 21;
  });
  if (!hours.length) return "";
  const temps = hours.map(e => e.data.instant.details.air_temperature);
  const rain = hours.reduce((n, e) => n + (e.data.next_1_hours?.details?.precipitation_amount || 0), 0);
  const noon = hours.find(e => new Date(e.time).getHours() >= 12) || hours[0];
  const code = (noon.data.next_6_hours || noon.data.next_1_hours)?.summary.symbol_code || "";
  const sky = (SKY.find(([k]) => code.includes(k)) || [])[1];
  return `${place} : ${Math.round(Math.min(...temps))}° à ${Math.round(Math.max(...temps))}°${sky ? `, ${sky}` : ""}${rain >= 1 ? `, ${Math.round(rain)} mm` : ""}`;
}

self.addEventListener("push", event => {
  let data = {};
  try { data = event.data.json().data || {}; } catch (e) { /* message vide */ }
  event.waitUntil((async () => {
    let body = data.body || "";
    if (data.weather) {
      const late = new Promise(resolve => { setTimeout(resolve, 4000, ""); });
      const line = await Promise.race([weatherLine().catch(() => ""), late]);
      if (line) body = `${line}\n${body}`;
    }
    await self.registration.showNotification(data.title || "Better Together", {
      body,
      icon: "/logo192.png",
      tag: data.screen || "nousdeeux",
      renotify: true, // sonne aussi quand une notification plus ancienne est remplacée
      data: { screen: data.screen || "accueil" },
    });
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  const url = "/#" + event.notification.data.screen;
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    if (!open.length) return self.clients.openWindow(url);
    await open[0].focus();
    open[0].postMessage({ screen: event.notification.data.screen });
  })());
});
