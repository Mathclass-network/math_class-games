import { AD_CODE_RESUME, showAdCode } from "@/lib/adScripts";

// The sponsor's smart link. It opens in a new tab on every second game click,
// and the Go ad free popup uses it for its two offer cards. The resume popup
// still runs its popunder ad code (see src/lib/adScripts.ts).
export const SPONSOR_OFFER_URL = "https://asiafilm.org/4/a4cde414575965d242593c10e8c5b999";

const SPONSOR_OFFER_EVERY = 2;
const SPONSOR_CLICK_KEY = "polytrack_sponsor_continue_clicks";

// Kept outside localStorage so a browser that refuses storage still counts
// clicks for the current page.
let memoryClicks = 0;

/** Counts one game click and says whether this one runs the ad code. */
export function consumeSponsorOfferClick(): boolean {
  let clicks = memoryClicks + 1;
  try {
    const stored = Number(localStorage.getItem(SPONSOR_CLICK_KEY));
    clicks = (Number.isFinite(stored) && stored > 0 ? Math.floor(stored) : 0) + 1;
    localStorage.setItem(SPONSOR_CLICK_KEY, String(clicks));
  } catch {
    // Storage is optional; the in-memory count still holds this visit.
  }
  memoryClicks = clicks;
  return clicks % SPONSOR_OFFER_EVERY === 0;
}

/**
 * Runs the resume popup's ad code. Call it straight from the click handler.
 * The smart link opens instead when the popunder fails or opens no tab.
 */
export function showResumeAd(): void {
  showAdCode(AD_CODE_RESUME, SPONSOR_OFFER_URL);
}

/**
 * Opens the smart link in a new tab on every second game click. Call it
 * straight from the click handler so the popup blocker sees the user's click.
 */
export function showGameClickAd(): void {
  if (typeof window === "undefined") return;
  window.open(SPONSOR_OFFER_URL, "_blank", "noopener,noreferrer");
}
