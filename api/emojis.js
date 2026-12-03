// The chat emoji picker's list. GitHub's gemoji database is free and needs no
// key; this route normalises it to the small shape the picker searches, so the
// browser never talks to GitHub and the response can be cached at the edge.
const SOURCE = "https://raw.githubusercontent.com/github/gemoji/master/db/emoji.json";
const UA = "math-class-hub/1.0 (+https://games.mathclass.uk)";

let cache = null;

function normalize(entries) {
  const seen = new Set();
  const emojis = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const emoji = typeof entry?.emoji === "string" ? entry.emoji : "";
    if (!emoji || seen.has(emoji)) continue;
    seen.add(emoji);
    const aliases = Array.isArray(entry.aliases) ? entry.aliases : [];
    const tags = Array.isArray(entry.tags) ? entry.tags : [];
    emojis.push({
      emoji,
      name: typeof entry.description === "string" && entry.description ? entry.description : emoji,
      category: typeof entry.category === "string" && entry.category ? entry.category : "Other",
      keywords: [...aliases, ...tags].filter(Boolean).join(" "),
    });
  }
  return emojis;
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ ok: false, error: "Use GET to load the emoji list." });
  }

  if (!cache) {
    let upstream;
    try {
      upstream = await fetch(SOURCE, {
        headers: { Accept: "application/json", "User-Agent": UA },
      });
    } catch {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ ok: false, error: "The emoji list could not be loaded." });
    }
    if (!upstream.ok) {
      res.setHeader("Cache-Control", "no-store");
      return res.status(502).json({ ok: false, error: "The emoji list could not be loaded." });
    }
    cache = normalize(await upstream.json());
  }

  res.setHeader("Cache-Control", "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400");
  if (req.method === "HEAD") return res.status(200).end();
  return res.status(200).json({ ok: true, emojis: cache });
};
