/**
 * Service worker V1: cache-first dla assetów statycznych, offline-capable shell.
 * Dane użytkownika NIE przechodzą przez cache (żyją w IndexedDB, patrz datastore.js).
 */
const CACHE_NAME = "control-balance-v33";
const APP_PREFIX = "/ControlBalance/app";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./onboarding.css",
  "./manifest.json",
  "./apple-touch-icon.png",
  "./src/app.js",
  "./src/onboarding.js",
  "./src/datastore.js",
  "./src/timeline.js",
  "./src/sleep.js",
  "./src/work.js",
  "./src/activity.js",
  "./src/tasks.js",
  "./src/reminders.js",
  "./src/dashboard.js",
  "./src/chat.js",
  "./src/schedule.js",
  "./src/wellbeing.js",
  "./src/weeklyTargets.js",
  "./src/moduleRegistry.js",
  "./src/moduleEvents.js",
  "./src/profiles.js",
  "./src/bodyMetrics.js",
  "./src/diet.js",
  "./src/budget.js",
  "./src/views/dietView.js",
  "./src/views/budgetView.js",
  "./src/data/nutritionSeed.js",
  "./src/modules/index.js",
  "./src/modules/sleep.js",
  "./src/modules/work.js",
  "./src/modules/activity.js",
  "./src/modules/tasks.js",
  "./src/modules/diet.js",
  "./src/modules/budget.js",
];

self.addEventListener("install", (event) => {
  // Bugfix (2026-10-21, zgłoszone przez właściciela po G14: "widzę tylko
  // stronę główną, nawigacja nie działa"): `cache.addAll(ASSETS)` używał
  // domyślnego `fetch()`, który respektuje HTTP-cache przeglądarki — po
  // dużej zmianie wielu plików naraz (G14: index.html + app.js + 5 innych)
  // mogło dojść do niekonsekwentnego zestawu w nowym cache'u (część
  // plików ze starej, "ciepłej" kopii HTTP-cache, część świeża), co
  // łamało appkę bez błędu JS widocznego od razu. Jawne `{ cache: "reload" }`
  // wymusza pominięcie HTTP-cache przy KAŻDYM budowaniu cache'u SW, więc
  // bump CACHE_NAME zawsze daje w 100% świeży, spójny zestaw plików.
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(
          ASSETS.map((url) =>
            fetch(url, { cache: "reload" }).then((response) => cache.put(url, response))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

/**
 * Kliknięcie w powiadomienie (w tym przycisk akcji, np. "Wstałem"/"Drzemka").
 * Przyciski akcji działają tylko na Android/Chrome — iOS je ignoruje i
 * dostarcza tylko samo kliknięcie treści (patrz reminders.js, komentarz
 * przy setupWaketimeReminder — potwierdzone badaniem przed implementacją).
 * Dlatego zawsze: otwórz/sfokusuj appkę i przekaż tam akcję — appka ma
 * dostęp do pełnego stanu (IndexedDB + localStorage), service worker nie.
 */
self.addEventListener("notificationclick", (event) => {
  const reminderId = event.notification.data?.reminderId || event.notification.tag;
  const action = event.action || "";
  event.notification.close();

  event.waitUntil(
    (async () => {
      const allClients = await clients.matchAll({ type: "window", includeUncontrolled: true });
      const client = allClients[0];
      if (client) {
        client.postMessage({ type: "cb:notification-action", reminderId, action });
        await client.focus();
      } else {
        const opened = await clients.openWindow(APP_PREFIX + "/index.html");
        if (opened) {
          // Nowo otwarta karta jeszcze nie słucha — poczekaj chwilę i wyślij.
          setTimeout(() => opened.postMessage({ type: "cb:notification-action", reminderId, action }), 1000);
        }
      }
    })()
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // CDN Trystero i inne zewnętrzne skrypty — zawsze sieć, bez cache'owania.
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      }).catch(() => cached);
    })
  );
});
