// public/notification-sw.js

self.addEventListener("push", function (event) {
  const data = event.data ? event.data.json() : {};
  const title = data.title || "DontoDoctor";
  const options = {
    body: data.body || "You have a new notification.",
    icon: "/icon.png", // optional: add a 128x128 PNG in public/
    badge: "/badge.png", // optional
  };

  event.waitUntil(self.registration.showNotification(title, options));
});
