const SHOT_BASE = "https://image.thum.io/get/width/800/crop/800/";
const MAX_BYTES = 4_000_000;

const GIPHY_API = "https://api.giphy.com/v1/gifs";
const GIPHY_MEDIA_HOST = /^(?:media\d?|i)\.giphy\.com$/i;
const FREETOGAME_OPEN = "https://www.freetogame.com/open/";
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36";
const PROXY_TIMEOUT_MS = 20_000;
const MAX_RESULTS = 24;
const MAX_QUERY_LENGTH = 50;
// GIPHY pages by offset; this keeps a caller from walking the whole catalogue.
const MAX_OFFSET = 480;
const MAX_GIF_BYTES = 500 * 1024;
const SEND_RENDITIONS = [
  "downsized",
  "fixed_width",
  "fixed_height",
  "fixed_width_downsampled",
  "fixed_width_small",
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

// Chat shows and downloads every GIF through this site, so a network that
// blocks GIPHY's media host still gets the pictures. The direct link rides
// along as a fallback for hosts without this route.
function gifMediaSrc(url) {
  return url ? `/api/media/gif?url=${encodeURIComponent(url)}` : "";
}

function proxyGifMedia(gif) {
  return {
    ...gif,
    previewUrl: gifMediaSrc(gif.previewUrl),
    directPreviewUrl: gif.previewUrl,
    candidates: gif.candidates.map((candidate) => ({
      ...candidate,
      url: gifMediaSrc(candidate.url),
      directUrl: candidate.url,
    })),
  };
}

function toGif(item) {
  const images = item && item.images;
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

function isPublicPage(value) {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const host = new URL(value).hostname;
    if (!host || host === "localhost" || host === "127.0.0.1") return false;
    return host.includes(".");
  } catch {
    return false;
  }
}

async function serveAvatar(req, res) {
  try {
    const host = req.headers["x-forwarded-host"] || req.headers.host || "localhost";
    const url = new URL(req.url, `https://${host}`);
    const seed = url.searchParams.get("seed") || "Racer";
    const style = url.searchParams.get("style") || "bottts";
    const safeStyle = /^[a-z0-9-]+$/i.test(style) ? style : "bottts";
    const dicebearUrl = `https://api.dicebear.com/9.x/${encodeURIComponent(safeStyle)}/svg?seed=${encodeURIComponent(seed)}`;

    const upstream = await fetch(dicebearUrl, {
      headers: {
        "User-Agent": "PolyTrack-Hub/1.0",
        Accept: "image/svg+xml",
      },
    });

    if (upstream.ok) {
      const svg = await upstream.text();
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000");
      return res.status(200).send(svg);
    }
  } catch (err) {
    console.error("Avatar proxy error:", err);
  }

  const seed = req.query && req.query.seed ? String(req.query.seed) : "R";
  const initial = seed.charAt(0).toUpperCase() || "R";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];
  const bg = colors[Math.abs(hash) % colors.length];
  const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" rx="50" fill="${bg}"/><text x="50" y="63" font-size="44" font-weight="bold" fill="#ffffff" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">${initial}</text></svg>`;

  res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  return res.status(200).send(fallbackSvg);
}

async function serveCover(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ ok: false, error: "Use GET for a game cover." });
  }

  const url = new URL(req.url || "/api/media/cover", "https://polytrack.local");
  const target = url.searchParams.get("url") || "";
  if (!isPublicPage(target)) {
    return res.status(400).json({ ok: false, error: "A public http(s) game page is required." });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const response = await fetch(`${SHOT_BASE}${target}`, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        Accept: "image/*",
      },
    });
    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : 502).json({
        ok: false,
        error: "That cover could not be captured.",
      });
    }
    const type = (response.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!type.startsWith("image/")) {
      return res.status(502).json({ ok: false, error: "The cover service sent no image." });
    }
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) {
      return res.status(502).json({ ok: false, error: "The cover was empty or too large." });
    }
    res.setHeader("Content-Type", type);
    // A cover is captured once and then stable for weeks; holding it at the
    // edge keeps the screenshot service off the function quota.
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=2592000, stale-while-revalidate=604800");
    return res.status(200).send(bytes);
  } catch {
    return res.status(504).json({ ok: false, error: "The cover service did not answer." });
  } finally {
    clearTimeout(timer);
  }
}

async function serveGifs(req, res) {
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

  const url = new URL(req.url || "/api/media/gifs", "https://polytrack.local");
  const query = (url.searchParams.get("q") || "").trim().slice(0, MAX_QUERY_LENGTH);
  const limit = Math.min(
    Math.max(Number(url.searchParams.get("limit")) || MAX_RESULTS, 1),
    MAX_RESULTS,
  );
  const offset = Math.min(
    Math.max(Math.round(Number(url.searchParams.get("offset")) || 0), 0),
    MAX_OFFSET,
  );

  const upstreamUrl = new URL(`${GIPHY_API}/${query ? "search" : "trending"}`);
  upstreamUrl.searchParams.set("api_key", key);
  upstreamUrl.searchParams.set("limit", String(limit));
  upstreamUrl.searchParams.set("rating", "pg");
  if (offset > 0) upstreamUrl.searchParams.set("offset", String(offset));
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
    if (upstream.status === 401 || upstream.status === 403) {
      return res.status(502).json({ ok: false, error: "GIF search is not working right now." });
    }
    return res.status(502).json({ ok: false, error: "GIF search is unavailable right now." });
  }

  const gifs = data.data.map(toGif).filter(Boolean).map(proxyGifMedia);
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=600, stale-while-revalidate=3600");
  // A full page means GIPHY has more behind it; the picker pages with offset.
  const hasMore = gifs.length >= limit;
  return res.status(200).json({ ok: true, query, gifs, hasMore, nextOffset: offset + gifs.length });
}

// One GIPHY picture by URL, restricted to its media hosts so this cannot be
// used as an open image proxy.
async function serveGif(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, OPTIONS");
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ ok: false, error: "Use GET for a GIF." });
  }

  const url = new URL(req.url || "/api/media/gif", "https://polytrack.local");
  const target = url.searchParams.get("url") || "";
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    parsed = null;
  }
  if (!parsed || parsed.protocol !== "https:" || !GIPHY_MEDIA_HOST.test(parsed.hostname)) {
    return res.status(400).json({ ok: false, error: "A GIPHY media link is required." });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);
  try {
    const upstream = await fetch(parsed.toString(), {
      signal: controller.signal,
      headers: { "User-Agent": BROWSER_UA, Accept: "image/*,*/*" },
    });
    const type = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!upstream.ok || !type.startsWith("image/")) {
      return res.status(502).json({ ok: false, error: "That GIF could not be loaded." });
    }
    const bytes = Buffer.from(await upstream.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_BYTES) {
      return res.status(502).json({ ok: false, error: "That GIF was empty or too large." });
    }
    res.setHeader("Content-Type", type);
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400");
    return res.status(200).send(bytes);
  } catch {
    return res.status(504).json({ ok: false, error: "The GIF host did not answer." });
  } finally {
    clearTimeout(timer);
  }
}

function escapeAttribute(value) {
  return String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// FreeToGame's launch links are blocked on filtered networks. This fetches the
// publisher page the link points at and serves it from this site, so the game
// opens in the hub's launcher. The document is sandboxed: it is someone else's
// page running on our origin, and must not reach this site's storage.
async function serveFreetogame(req, res) {
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET" && req.method !== "HEAD") {
    return res.status(405).json({ ok: false, error: "Use GET to open a game." });
  }

  const slug = String((req.query && req.query.slug) || "").trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{0,80}$/.test(slug)) {
    return res.status(400).json({ ok: false, error: "A FreeToGame game id is required." });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROXY_TIMEOUT_MS);
  try {
    const upstream = await fetch(`${FREETOGAME_OPEN}${slug}`, {
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": BROWSER_UA,
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });
    const type = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!upstream.ok || !type.includes("text/html")) {
      return res.status(502).json({ ok: false, error: "That game page could not be opened." });
    }

    const html = await upstream.text();
    if (!html) return res.status(502).json({ ok: false, error: "That game page was empty." });

    // Relative files (scripts, styles, sprites) resolve against the publisher,
    // not this site, so the game keeps loading its own assets.
    const pageUrl = upstream.url || `${FREETOGAME_OPEN}${slug}`;
    const baseTag = `<base href="${escapeAttribute(pageUrl)}">`;
    const body = /<base[\s>]/i.test(html)
      ? html
      : /<head([^>]*)>/i.test(html)
        ? html.replace(/<head([^>]*)>/i, (tag) => `${tag}\n    ${baseTag}`)
        : `${baseTag}\n${html}`;

    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader(
      "Content-Security-Policy",
      "sandbox allow-scripts allow-forms allow-popups allow-modals allow-downloads allow-pointer-lock allow-orientation-lock allow-presentation",
    );
    return res.status(200).send(body);
  } catch {
    return res.status(504).json({ ok: false, error: "The game host did not answer." });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  const type = req.query && req.query.type;
  if (type === "avatar") return serveAvatar(req, res);
  if (type === "cover") return serveCover(req, res);
  if (type === "gifs") return serveGifs(req, res);
  if (type === "gif") return serveGif(req, res);
  if (type === "ftg") return serveFreetogame(req, res);
  return res.status(404).json({ ok: false, error: "Unknown media type." });
};
