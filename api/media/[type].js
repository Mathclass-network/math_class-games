const SHOT_BASE = "https://image.thum.io/get/width/800/crop/800/";
const MAX_BYTES = 4_000_000;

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
    res.setHeader("Cache-Control", "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400");
    return res.status(200).send(bytes);
  } catch {
    return res.status(504).json({ ok: false, error: "The cover service did not answer." });
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  const type = req.query && req.query.type;
  if (type === "avatar") return serveAvatar(req, res);
  if (type === "cover") return serveCover(req, res);
  return res.status(404).json({ ok: false, error: "Unknown media type." });
};
