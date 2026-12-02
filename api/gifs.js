// GIF search for the chat composer.
//
// GIPHY is the free API behind this route: Tenor's free API was shut down on
// June 30, 2026, and GIPHY's beta key is free (100 calls/hour). The key stays in
// the Vercel environment so the browser never sees it; the client only gets
// compact results and fetches the chosen rendition from GIPHY's public media
// host, then uploads it through the hub like any other chat photo.
const GIPHY_API = "https://api.giphy.com/v1/gifs";
const MAX_RESULTS = 24;
const MAX_QUERY_LENGTH = 50;

// The hub stores chat photos up to 500 KB, so only GIF renditions that can fit
// are offered. Renditions without a plain GIF URL (downsized_small is MP4-only)
// are skipped automatically.
const MAX_GIF_BYTES = 500 * 1024;
const SEND_RENDITIONS = [
  "downsized", // under 2 MB, best quality when it fits
  "fixed_width", // 200px wide, full frame count
  "fixed_height", // 200px tall
  "fixed_width_downsampled", // 200px wide, fewer frames
  "fixed_width_small", // 100px wide, always tiny
];

function rendition(images, name) {
  const image = images && images[name];
  if (!image || typeof image.url !== "string" || !image.url) return null;
  return {
    url: image.url,
    width: Number(image.width) || 0,
    height: Number(image.height) || 0,
    size: Number(image.size) || 0,
  };
}

function toGif(item) {
  const images = item && item.images;
  // Preview images are short, light GIFs; the grid shows many at once.
  const preview =
    rendition(images, "preview_gif") ||
    rendition(images, "fixed_width_small") ||
    rendition(images, "fixed_width") ||
    rendition(images, "original");
  if (!preview) return null;

  const candidates = [];
  for (const name of SEND_RENDITIONS) {
    const variant = rendition(images, name);
    if (!variant) continue;
    if (variant.size && variant.size > MAX_GIF_BYTES) continue;
    if (candidates.some((candidate) => candidate.url === variant.url)) continue;
    candidates.push(variant);
  }
  // A GIF with no known-small rendition is still worth offering: the browser
  // checks the real byte count before uploading it.
  if (candidates.length === 0) {
    const fallback = rendition(images, "fixed_width_small") || rendition(images, "original");
    if (fallback) candidates.push(fallback);
  }

  return {
    id: String(item.id || ""),
    title: String(item.title || "GIF").slice(0, 120),
    width: preview.width,
    height: preview.height,
    previewUrl: preview.url,
    candidates,
  };
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, error: "Use GET to search GIFs." });
  }

  const key = process.env.GIPHY_API_KEY;
  if (!key) {
    res.setHeader("Cache-Control", "no-store");
    return res.status(503).json({ ok: false, error: "GIF search is not set up yet." });
  }

  const url = new URL(req.url || "/api/gifs", "https://polytrack.local");
  const query = (url.searchParams.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
  const limit = Math.min(
    Math.max(Number(url.searchParams.get("limit")) || MAX_RESULTS, 1),
    MAX_RESULTS
  );

  const upstreamUrl = new URL(`${GIPHY_API}/${query ? "search" : "trending"}`);
  upstreamUrl.searchParams.set("api_key", key);
  upstreamUrl.searchParams.set("limit", String(limit));
  // Keep the picker school-friendly.
  upstreamUrl.searchParams.set("rating", "pg");
  if (query) upstreamUrl.searchParams.set("q", query);

  let upstream;
  try {
    upstream = await fetch(upstreamUrl, { headers: { Accept: "application/json" } });
  } catch {
    res.setHeader("Cache-Control", "no-store");
    return res.status(502).json({ ok: false, error: "GIF search is unreachable right now." });
  }

  const data = await upstream.json().catch(() => null);
  if (!upstream.ok || !data || !Array.isArray(data.data)) {
    res.setHeader("Cache-Control", "no-store");
    if (upstream.status === 429) {
      return res.status(429).json({ ok: false, error: "GIF search is busy right now. Try again shortly." });
    }
    // A rejected key is a setup problem, not a user error.
    if (upstream.status === 401 || upstream.status === 403) {
      return res.status(502).json({ ok: false, error: "GIF search is not working right now." });
    }
    return res.status(502).json({ ok: false, error: "GIF search is unavailable right now." });
  }

  const gifs = data.data.map(toGif).filter(Boolean);
  // The same popular queries repeat across visitors, so let the edge cache them.
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=3600");
  return res.status(200).json({ ok: true, query, gifs });
};
