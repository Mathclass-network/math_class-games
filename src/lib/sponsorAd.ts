import { AD_CODE_ONE, showAdCode } from "@/lib/adScripts";

// The sponsor's direct link. Only the text link in the hub still uses it; the
// ad slots run the sponsor ad code instead (see src/lib/adScripts.ts), and that
// code opens the network's own ad.
export const SPONSOR_OFFER_URL = "https://asiafilm.org/4/a4cde414575965d242593c10e8c5b999";

const SPONSOR_OFFER_EVERY = 2;
const SPONSOR_CLICK_KEY = "polytrack_sponsor_continue_clicks";

// Kept outside localStorage so a browser that refuses storage still counts
// clicks for the current page.
let memoryClicks = 0;

/** Counts one Continue click and says whether this one shows the ad. */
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
 * Runs the sponsor ad code for the resume popup and for every second game
 * launch. Call it straight from the click handler, so the browser lets the
 * network open its ad.
 */
export function showSponsorAd(): void {
  showAdCode(AD_CODE_ONE);
}
