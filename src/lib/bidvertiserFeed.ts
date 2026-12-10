// One shared request for the BidVertiser text-ad fallback.
//
// The feed is built server-side from the visitor's IP, user agent and page URL,
// so it cannot be cached at the edge. Every ad slot on a page wants the same
// list, though, so keep one in-flight promise and a short memory cache instead
// of one function call per slot.

export type RawBidvertiserAd = Record<string, unknown>;

const CACHE_MS = 2 * 60 * 1000;
const FEED_SIZE = 10;

let cached: { at: number; ads: RawBidvertiserAd[] } | null = null;
let inflight: Promise<RawBidvertiserAd[]> | null = null;

export function loadBidvertiserFeed(): Promise<RawBidvertiserAd[]> {
  if (cached && Date.now() - cached.at < CACHE_MS) return Promise.resolve(cached.ads);
  if (inflight) return inflight;

  const query = new URLSearchParams({
    max: String(FEED_SIZE),
    q: "games",
    ref: typeof location === "undefined" ? "" : location.href,
  });

  inflight = fetch(`/api/bidvertiser?${query.toString()}`)
    .then((response) => (response.ok ? response.json() : { ads: [] }))
    .then((data) => (Array.isArray(data?.ads) ? (data.ads as RawBidvertiserAd[]) : []))
    .catch(() => [] as RawBidvertiserAd[])
    .then((ads) => {
      cached = { at: Date.now(), ads };
      inflight = null;
      return ads;
    });

  return inflight;
}
