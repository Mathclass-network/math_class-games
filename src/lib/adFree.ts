import * as React from "react";

// The "Go ad free" reward: two sponsor clicks buy one hour without the
// sponsored link and without the in-game resume popup. The reward is a
// timestamp so the hour keeps running through a reload. A browser may claim
// three hours a day. The claim count lives in localStorage under the local
// calendar day, so a new day starts with three fresh hours at midnight.
//
// The form reward is different: one form send buys one hour, and a browser may
// send the form once, ever. The flag has no day, so filling the form again
// does not buy a second hour and the popup can say the form is already used.
export const AD_FREE_STORAGE_KEY = "polytrack_ad_free_until";
export const AD_FREE_USAGE_KEY = "polytrack_ad_free_usage";
export const AD_FREE_FORM_KEY = "polytrack_ad_free_form_used";
export const AD_FREE_HOUR_MS = 60 * 60 * 1000;
export const AD_FREE_DAILY_LIMIT = 3;
export const AD_FREE_CHANGE_EVENT = "polytrack:ad-free-change";

/** "2026-12-10" for the visitor's own time zone. */
export function adFreeDayKey(date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/**
 * Hours claimed today. A value saved on an earlier day counts as zero, and the
 * stale value is dropped, so the reset needs no timer: the first read after
 * midnight already sees a fresh allowance.
 */
export function adFreeHoursUsedToday(date = new Date()): number {
  const day = adFreeDayKey(date);
  try {
    const raw = localStorage.getItem(AD_FREE_USAGE_KEY);
    if (!raw) return 0;
    const saved = JSON.parse(raw) as { day?: unknown; hours?: unknown } | null;
    if (!saved || saved.day !== day) {
      localStorage.removeItem(AD_FREE_USAGE_KEY);
      return 0;
    }
    const hours = Number(saved.hours);
    if (!Number.isFinite(hours) || hours <= 0) return 0;
    return Math.min(AD_FREE_DAILY_LIMIT, Math.floor(hours));
  } catch {
    return 0;
  }
}

export function adFreeHoursLeftToday(date = new Date()): number {
  return Math.max(0, AD_FREE_DAILY_LIMIT - adFreeHoursUsedToday(date));
}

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

/**
 * Claims one of today's three hours and returns the moment it ends. Returns
 * null when the day's allowance is used up, so the button can say so.
 */
export function startAdFreeHour(): number | null {
  const now = new Date();
  const used = adFreeHoursUsedToday(now);
  if (used >= AD_FREE_DAILY_LIMIT) return null;
  const until = now.getTime() + AD_FREE_HOUR_MS;
  try {
    localStorage.setItem(
      AD_FREE_USAGE_KEY,
      JSON.stringify({ day: adFreeDayKey(now), hours: used + 1 })
    );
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

/** True once this browser has had the one hour that the form gives. */
export function adFreeFormUsed(): boolean {
  try {
    return localStorage.getItem(AD_FREE_FORM_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Claims the form's one hour. A second send, or a send today after the three
 * free hours are gone, gets null so the popup can explain why.
 */
export function startAdFreeHourFromForm(): number | null {
  if (adFreeFormUsed()) return null;
  const until = startAdFreeHour();
  if (until === null) return null;
  try {
    localStorage.setItem(AD_FREE_FORM_KEY, "true");
  } catch {
    // Storage can be unavailable; the hour still starts for this page.
  }
  try {
    window.dispatchEvent(new Event(AD_FREE_CHANGE_EVENT));
  } catch {}
  return until;
}

/** "59m" for the header chip. */
export function formatAdFreeLeft(ms: number): string {
  const minutes = Math.max(0, Math.ceil(ms / 60_000));
  if (minutes >= 60) return "60m";
  return `${minutes}m`;
}

export function onAdFreeChange(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === AD_FREE_STORAGE_KEY || event.key === AD_FREE_FORM_KEY) listener();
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
