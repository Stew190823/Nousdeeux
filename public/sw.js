// Affiche les notifications, même appli fermée.
self.addEventListener("push", event => {
  let data = {};
  try { data = event.data.json().data || {}; } catch (e) { /* message vide */ }
  event.waitUntil(self.registration.showNotification(data.title || "Better Together", {
    body: data.body || "",
    icon: "/logo192.png",
    tag: data.screen || "nousdeeux",
    renotify: true, // sonne aussi quand une notification plus ancienne est remplacée
    data: { screen: data.screen || "accueil" },
  }));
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
