// Service worker used only for notifications, on its own scope so it never
// replaces the ad network's worker at "/".
//
// Besides showing alerts on request from an open page, this worker receives
// browser pushes and a periodic background check. That is what lets an installed
// hub tell someone about a new version while no hub tab is open.
const STATE_CACHE = "polytrack-notify-state-v1";
const STATE_URL = "/notifications/state.json";
const PERIODIC_TAG = "polytrack-updates";
const VERSION_URL = "/version.json";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function readState() {
  try {
    const cache = await caches.open(STATE_CACHE);
    const response = await cache.match(STATE_URL);
    if (!response) return null;
    const state = await response.json();
    return state && typeof state === "object" ? state : null;
  } catch {
    return null;
  }
}

async function writeState(state) {
  try {
    const cache = await caches.open(STATE_CACHE);
    await cache.put(
      STATE_URL,
      new Response(JSON.stringify(state), {
        headers: { "Content-Type": "application/json" },
      })
    );
  } catch {
    // Private mode can block storage; the page-level check still runs.
  }
}

function show(title, body, tag, url) {
  return self.registration.showNotification(title, {
    body,
    tag,
    icon: "/images/app-icon-192.png",
    badge: "/images/app-icon-192.png",
    data: { url: url || "/" },
  });
}

/**
 * Reads the deployed version with no tab open. The first check stores the
 * baseline, so a new install is not told about the release it arrived on.
 */
async function checkForUpdates() {
  const state = (await readState()) || {};
  let version = "";
  try {
    const response = await fetch(`${VERSION_URL}?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (response.ok) {
      const data = await response.json();
      version = typeof data?.version === "string" ? data.version : "";
    }
  } catch {
    return; // offline: keep the state and try again next time
  }
  if (!version) return;

  const previous = typeof state.version === "string" ? state.version : "";
  await writeState({
    version,
    gameIds: Array.isArray(state.gameIds) ? state.gameIds : [],
    checkedAt: Date.now(),
  });

  if (!previous || previous === version) return;
  await show(
    "Update ready 🚀",
    `Version ${version} is live. Open math_games to get the new games and fixes.`,
    `polytrack-background-update-${version}`,
    "/"
  );
}

self.addEventListener("periodicsync", (event) => {
  if (event.tag === PERIODIC_TAG) event.waitUntil(checkForUpdates());
});

// One-off sync is the fallback where the browser offers it instead.
self.addEventListener("sync", (event) => {
  if (event.tag === PERIODIC_TAG) event.waitUntil(checkForUpdates());
});

self.addEventListener("message", (event) => {
  const data = event.data || {};

  if (data.type === "polytrack:notification-baseline") {
    event.waitUntil(
      writeState({
        version: typeof data.version === "string" ? data.version : "",
        gameIds: Array.isArray(data.gameIds) ? data.gameIds.slice(0, 2000) : [],
        checkedAt: Date.now(),
      })
    );
  } else if (data.type === "polytrack:check-now") {
    event.waitUntil(checkForUpdates());
  }
});

// A real web-push payload is shown the same way as an in-page alert, so a
// future server-side sender needs no client change.
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const title = typeof payload.title === "string" && payload.title ? payload.title : "math_games";
  const body =
    typeof payload.body === "string" ? payload.body : "A new game is live. Tap to play.";
  const tag = typeof payload.tag === "string" && payload.tag ? payload.tag : "polytrack-push";
  const url = typeof payload.url === "string" && payload.url ? payload.url : "/";
  event.waitUntil(show(title, body, tag, url));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target =
    event.notification.data && typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) return client.focus();
      }
      return self.clients.openWindow(target);
    })
  );
});
