/* Wish Well service worker: shows guests' "Remind me" notifications (wishes open, Memories begin). */
self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { title: "Wish Well", body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(data.title || "Wish Well", {
    body: data.body || "", icon: "/apple-icon.png", badge: "/apple-icon.png", data: { url: data.url || "/" },
  }));
});
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
    for (const c of list) if (c.url === url && "focus" in c) return c.focus();
    return self.clients.openWindow(url);
  }));
});
