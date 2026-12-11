import { AD_CODE_GAME_CLICK, AD_CODE_RESUME, showAdCode } from "@/lib/adScripts";

// The sponsor's direct link. The Go ad free popup still uses it for its two
// offer cards; the popunder ad codes run only on the resume click and on every
// second game click (see src/lib/adScripts.ts).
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
 * Runs the every second game click ad code. Call it from the click handler.
 * The smart link opens instead when the popunder fails or opens no tab.
 */
export function showGameClickAd(): void {
  showAdCode(AD_CODE_GAME_CLICK, SPONSOR_OFFER_URL);
}
