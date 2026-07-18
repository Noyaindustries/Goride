/* Service worker GoRide — notifications push (géofencing, sécurité) */
self.addEventListener("push", (event) => {
  let data = { title: "GoRide", body: "Nouvelle alerte de sécurité", url: "/compte/securite" };
  try {
    if (event.data) {
      data = { ...data, ...event.data.json() };
    }
  } catch {
    /* ignore */
  }

  const options = {
    body: data.body,
    icon: "/file.svg",
    badge: "/file.svg",
    tag: data.tag || "goride-security",
    data: { url: data.url || "/compte/securite" },
    requireInteraction: data.severity === "high" || data.severity === "critical",
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url || "/compte/securite";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if (client.url.includes(url) && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    }),
  );
});
