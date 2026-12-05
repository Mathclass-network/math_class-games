// Shared pieces for offline game packs.
//
// Packs are downloaded by the page into the cache the root service worker
// serves from. The full-site "Download for offline" copy was removed because
// the whole hub is hundreds of megabytes; only per-game packs remain.

function withTimeout<T>(promise: Promise<T>, milliseconds: number): Promise<T | null> {
  return Promise.race([
    promise,
    new Promise<null>((resolve) => window.setTimeout(() => resolve(null), milliseconds)),
  ]);
}

function waitForActivation(worker: ServiceWorker, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const finish = () => {
      window.clearTimeout(timer);
      worker.removeEventListener("statechange", check);
      resolve();
    };
    const check = () => {
      if (worker.state === "activated" || worker.state === "redundant") finish();
    };
    const timer = window.setTimeout(finish, timeoutMs);
    worker.addEventListener("statechange", check);
    check();
  });
}

export async function ensureWorker(): Promise<ServiceWorker | null> {
  if (
    typeof window === "undefined" ||
    !("serviceWorker" in navigator) ||
    !("caches" in window)
  ) {
    return null;
  }
  try {
    const registration = await withTimeout(
      navigator.serviceWorker.register("/sw.js", { scope: "/" }),
      10000,
    );
    if (!registration) return null;

    // Immediately trigger an update check to pull the newest worker build.
    registration.update().catch(() => {});

    // An older worker may still be active while this deployment's script
    // installs. Wait for the update before returning it.
    const pending = registration.installing || registration.waiting;
    if (pending) await waitForActivation(pending, 10000);

    const ready = await withTimeout(navigator.serviceWorker.ready, 10000);
    return ready?.active ?? registration.active ?? null;
  } catch {
    return null;
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  const mb = bytes / 1024 / 1024;
  if (mb >= 1024) return `${(mb / 1024).toFixed(1)} GB`;
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}
