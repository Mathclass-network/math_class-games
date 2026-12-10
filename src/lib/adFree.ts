import * as React from "react";

// The "Go ad free" reward: two sponsor clicks buy one hour without the
// sponsored link and without the in-game resume popup. The reward is a
// timestamp so the hour keeps running through a reload.
export const AD_FREE_STORAGE_KEY = "polytrack_ad_free_until";
export const AD_FREE_HOUR_MS = 60 * 60 * 1000;
export const AD_FREE_CHANGE_EVENT = "polytrack:ad-free-change";

export function adFreeUntil(): number {
  try {
    const stored = Number(localStorage.getItem(AD_FREE_STORAGE_KEY));
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

export function isAdFreeActive(): boolean {
  return adFreeUntil() > Date.now();
}

export function remainingAdFreeMs(now = Date.now()): number {
  return Math.max(0, adFreeUntil() - now);
}

/** Starts a fresh hour and returns the moment it ends. */
export function startAdFreeHour(): number {
  const until = Date.now() + AD_FREE_HOUR_MS;
  try {
    localStorage.setItem(AD_FREE_STORAGE_KEY, String(until));
  } catch {
    // Storage can be unavailable; the event below still updates this page.
  }
  try {
    window.dispatchEvent(new Event(AD_FREE_CHANGE_EVENT));
  } catch {}
  return until;
}

/** Ends the reward now, so the ads come back on the next tick. */
export function endAdFreeHour(): void {
  try {
    localStorage.removeItem(AD_FREE_STORAGE_KEY);
  } catch {
    // Storage can be unavailable; the event below still updates this page.
  }
  try {
    window.dispatchEvent(new Event(AD_FREE_CHANGE_EVENT));
  } catch {}
}

/** "59m" for the header chip. */
export function formatAdFreeLeft(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  if (minutes >= 60) return "60m";
  return `${minutes}m`;
}

export function onAdFreeChange(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === AD_FREE_STORAGE_KEY) listener();
  };
  window.addEventListener(AD_FREE_CHANGE_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(AD_FREE_CHANGE_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * True while the reward is running. The reward expires without a reload, so a
 * slow beat also turns the ads back on when the hour ends.
 */
export function useAdFreeActive(): boolean {
  const [active, setActive] = React.useState(isAdFreeActive);
  React.useEffect(() => {
    const sync = () => setActive(isAdFreeActive());
    const stop = onAdFreeChange(sync);
    const interval = window.setInterval(sync, 15_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") sync();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stop();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return active;
}
