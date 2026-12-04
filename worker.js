import { handleSiteApi } from "./worker-api.js";

const HUB_ORIGIN = "https://polytrack-hub-api.sawyerbobk563.workers.dev";
const THUM_BASE = "https://image.thum.io/get/width/800/crop/800/";
const MAX_COVER_BYTES = 4_000_000;

const PROXY_ORIGINS = {
  og: "https://www.onlinegames.io",
  ogc: "https://cloud.onlinegames.io",
  gh: "https://rawcdn.githack.com",
  // The four shelf games load their Unity builds from hosts a school filter can
  // block, so every file is requested from this origin instead.
  raw: "https://raw.githubusercontent.com",
  jsd: "https://cdn.jsdelivr.net",
  skc: "https://googleusercontent.b-cdn.net",
  skb: "https://smashkartsgc.b-cdn.net",
  gs: "https://www.gstatic.com",
};

// Short names for the quality games that live off-site. The browser only ever
// asks this origin, so a network that blocks the game's own host still plays it,
// and the address no longer gives the title away.
const GAME_ORIGINS = {
  sl: "https://slope.benlaunches.icu",
  sls: "https://super.benlaunches.icu",
  bl: "https://bitlife.benlaunches.icu",
  sr: "https://html5.gamemonetize.co/9km7avlf26r9se5gam8028uq4p6drmx1",
};

// A short path segment standing in for an upstream folder whose name was the
// game's title.
const EXTERNAL_GAME_ALIASES = {
  ogc: { d: "/games/2025/unity4/dublix" },
};
const MATHPAPERS_ALIASES = { vx: "vex5" };

// The chat emoji picker's list. GitHub's gemoji database is free and needs no
// key; the browser reads this Worker's normalised copy instead of GitHub.
const EMOJI_SOURCE = "https://raw.githubusercontent.com/github/gemoji/master/db/emoji.json";
let emojiCache = null;

// The in-page ad script is loaded through this origin (index.html). Without
// this route the Worker answered that script request with the SPA HTML, so the
// ad unit never ran and none of its impressions or clicks reached the network.
const AD_SCRIPT_ORIGINS = {
  bauval: "https://bauval.org",
  abscloud: "https://abscloud.org",
};
const AD_SCRIPT_DEFAULT_ORIGIN = "https://n6wxm.com";

// BidVertiser verifies a site by looking for its own code on the homepage, and
// it gets it wrong when another account's code comes first. Each domain is its
// own property, so this rewrite leaves exactly one code on the page: the one
// for the account that domain was verified under. index.html carries the
// default; games.mathclass.uk gets its own here. Keep this in step with
// src/lib/adAccounts.ts.
const VERIFICATION_HOSTS = {
  "poly2.benlaunches.icu": "Bidvertiser2108105",
  "games.mathclass.uk": "Bidvertiser2109175",
};
const VERIFICATION_COMMENT = /<!--\s*Bidvertiser\d+\s*-->\s*/g;
const CHARSET_TAG = /<meta\s+charset\s*=\s*["']?utf-8["']?\s*>/i;

function verificationCommentFor(hostname) {
  const host = String(hostname || "").toLowerCase();
  for (const [domain, code] of Object.entries(VERIFICATION_HOSTS)) {
    if (host === domain || host.endsWith("." + domain)) return `<!-- ${code} -->`;
  }
  return null;
}

function withVerificationComment(html, hostname) {
  const comment = verificationCommentFor(hostname);
  if (!comment) return html;
  const stripped = html.replace(VERIFICATION_COMMENT, "");
  if (CHARSET_TAG.test(stripped)) {
    return stripped.replace(CHARSET_TAG, (tag) => `${tag}\n    ${comment}`);
  }
  return stripped.replace(/<head[^>]*>/i, (tag) => `${tag}\n    ${comment}`);
}

// Every SPA route is the same index.html, so the verification code is chosen
// here rather than in the static file.
async function htmlAsset(request, env) {
  const response = await env.ASSETS.fetch(request);
  const type = response.headers.get("content-type") || "";
  if (request.method !== "GET" || response.status !== 200 || !/text\/html/i.test(type)) {
    return response;
  }
  const html = withVerificationComment(await response.text(), new URL(request.url).hostname);
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.delete("content-encoding");
  headers.delete("etag");
  // The body depends on the hostname, so a cached copy must never be replayed
  // for another domain or left over from before a verification attempt.
  headers.set("Cache-Control", "no-store");
  headers.set("CDN-Cache-Control", "no-store");
  return new Response(html, { status: 200, headers });
}

function withCors(response, cacheControl = "no-store") {
  const headers = new Headers(response.headers);
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, X-Admin-Password");
  headers.set("Cache-Control", cacheControl);
  return new Response(response.body, { status: response.status, headers });
}

function forwardedRequest(request, target, extraHeaders = {}, dropHeaders = []) {
  const headers = new Headers(request.headers);
  headers.delete("host");
  headers.delete("content-length");
  for (const name of dropHeaders) headers.delete(name);
  for (const [key, value] of Object.entries(extraHeaders)) headers.set(key, value);
  const body = request.method === "GET" || request.method === "HEAD" ? undefined : request.body;
  return new Request(target, {
    method: request.method,
    headers,
    body,
    redirect: "manual",
  });
}

async function proxyHub(request, pathname) {
  const suffix = pathname.slice("/api/hub".length) || "/";
  return fetch(forwardedRequest(request, `${HUB_ORIGIN}/api${suffix}${new URL(request.url).search}`));
}

function safeExternalPath(pathname, prefix) {
  const raw = pathname.slice(prefix.length);
  if (!raw || raw.includes("..")) return null;
  return raw;
}

function aliasedExternalPath(network, path) {
  const [first, ...rest] = path.replace(/^\//, "").split("/");
  const alias = EXTERNAL_GAME_ALIASES[network]?.[first];
  if (!alias) return path;
  return `${alias}${rest.length ? `/${rest.join("/")}` : ""}`;
}

async function proxyExternalGame(request, pathname) {
  const match = pathname.match(/^\/api\/proxy\/(ogc|og|raw|jsd|skc|skb|gs|gh)(\/.*)$/);
  if (!match || match[2].includes("..")) return null;
  const network = match[1];
  // The Smash Karts CDNs sit behind bunny.net, which rejects a request that
  // carries a foreign Referer. The game page sends no referrer, and the Worker
  // drops it too, so both fetch paths look like a direct visit to the CDN.
  const dropHeaders = network === "skc" || network === "skb" ? ["referer"] : [];
  const target = `${PROXY_ORIGINS[network]}${aliasedExternalPath(network, match[2])}${new URL(request.url).search}`;
  return fetch(forwardedRequest(request, target, {}, dropHeaders));
}

function normalizeEmojiList(entries) {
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

async function emojiResponse() {
  if (!emojiCache) {
    const upstream = await fetch(EMOJI_SOURCE, {
      headers: { Accept: "application/json", "User-Agent": "math-class-hub/1.0" },
    });
    if (!upstream.ok) throw new Error(`Emoji source returned ${upstream.status}`);
    emojiCache = normalizeEmojiList(await upstream.json());
  }
  return new Response(JSON.stringify({ ok: true, emojis: emojiCache }), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=3600, s-maxage=604800, stale-while-revalidate=86400",
    },
  });
}

async function proxyGamePage(request, pathname) {
  const match = pathname.match(/^\/api\/g\/([a-z0-9]+)(\/.*)?$/);
  if (!match || (match[2] || "").includes("..")) return null;
  const origin = GAME_ORIGINS[match[1]];
  if (!origin) return null;
  const suffix = match[2] || "/";
  return fetch(forwardedRequest(request, `${origin}${suffix}${new URL(request.url).search}`));
}

// /api/proxy/ads/<network>/<path> is the ad script's same-origin name, so a
// filtered network that blocks the ad host still loads the unit.
async function proxyAdScript(request, pathname) {
  const rest = safeExternalPath(pathname, "/api/proxy/ads/");
  if (!rest || rest.includes("..")) {
    return new Response(JSON.stringify({ ok: false, error: "Bad ad path." }), {
      status: 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  const slash = rest.indexOf("/");
  const prefix = slash === -1 ? rest : rest.slice(0, slash);
  const known = Object.prototype.hasOwnProperty.call(AD_SCRIPT_ORIGINS, prefix);
  const origin = known ? AD_SCRIPT_ORIGINS[prefix] : AD_SCRIPT_DEFAULT_ORIGIN;
  const suffix = known ? (slash === -1 ? "" : rest.slice(slash)) : `/${rest}`;
  const target = `${origin}${suffix}${new URL(request.url).search}`;
  return fetch(forwardedRequest(request, target));
}

function aliasedMathpapersPath(suffix) {
  const [first, ...rest] = suffix.split("/");
  const alias = MATHPAPERS_ALIASES[first];
  if (!alias) return suffix;
  return [alias, ...rest].join("/");
}

async function proxyMathpapers(request, pathname) {
  const rawSuffix = safeExternalPath(pathname, "/api/mp/");
  const suffix = rawSuffix ? aliasedMathpapersPath(rawSuffix) : null;
  if (!suffix || (request.method !== "GET" && request.method !== "HEAD")) {
    return new Response(JSON.stringify({ ok: false, error: "Use GET or HEAD to load a game file." }), {
      status: suffix ? 405 : 400,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  const url = new URL(request.url);
  const target = `https://games.mathpapers.org/${suffix}${url.search}`;
  const headers = new Headers({
    Referer: "https://mathpapers.org/",
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    Accept: request.headers.get("Accept") || "*/*",
    "Accept-Encoding": "identity",
  });
  const range = request.headers.get("Range");
  if (range) headers.set("Range", range);
  const upstream = await fetch(new Request(target, { method: request.method, headers, redirect: "manual" }));
  if (upstream.status >= 300 && upstream.status < 400) {
    return new Response(JSON.stringify({ ok: false, error: "That game file is not available." }), {
      status: 404,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  }
  const output = new Response(upstream.body, upstream);
  // Game files never change under a given path, so the CDN (Vercel's, when this
  // Worker answers a rewrite from there) holds assets for a week and the entry
  // document only briefly. s-maxage is what lets that edge cache at all; the
  // browser keeps the shorter max-age.
  output.headers.set(
    "Cache-Control",
    /\.html?$/i.test(suffix)
      ? "public, max-age=300, s-maxage=60, stale-while-revalidate=600"
      : "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
  );
  return output;
}

async function coverResponse(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*" } });
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(JSON.stringify({ ok: false, error: "Use GET for a game cover." }), { status: 405, headers: { "Content-Type": "application/json" } });
  }
  const target = new URL(request.url).searchParams.get("url") || "";
  let parsed;
  try {
    parsed = new URL(target);
  } catch {
    parsed = null;
  }
  if (!parsed || !/^https?:$/.test(parsed.protocol) || !parsed.hostname || parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
    return new Response(JSON.stringify({ ok: false, error: "A public http(s) game page is required." }), { status: 400, headers: { "Content-Type": "application/json" } });
  }
  try {
    const upstream = await fetch(`${THUM_BASE}${target}`, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)", Accept: "image/*" } });
    const type = (upstream.headers.get("content-type") || "").split(";", 1)[0].trim().toLowerCase();
    if (!upstream.ok || !type.startsWith("image/")) return new Response(JSON.stringify({ ok: false, error: "That cover could not be captured." }), { status: 502, headers: { "Content-Type": "application/json" } });
    const bytes = await upstream.arrayBuffer();
    if (!bytes.byteLength || bytes.byteLength > MAX_COVER_BYTES) return new Response(JSON.stringify({ ok: false, error: "The cover was empty or too large." }), { status: 502, headers: { "Content-Type": "application/json" } });
    return new Response(request.method === "HEAD" ? null : bytes, { status: 200, headers: { "Content-Type": type, "Access-Control-Allow-Origin": "*", "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400" } });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "The cover service did not answer." }), { status: 504, headers: { "Content-Type": "application/json" } });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === "/api/emojis" || pathname === "/api/emojis/") {
      try {
        return await emojiResponse();
      } catch {
        return new Response(JSON.stringify({ ok: false, error: "The emoji list could not be loaded." }), {
          status: 502,
          headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
        });
      }
    }
    if (pathname === "/api/cover") return coverResponse(request);
    if (pathname === "/api/version" || pathname === "/api/version/") {
      return env.ASSETS.fetch(new Request(new URL("/version.json", request.url), request));
    }
    if (pathname === "/api/flags" && request.method === "GET") {
      return withCors(await fetch(`${HUB_ORIGIN}/api/games/flags`, { headers: { Accept: "application/json" } }));
    }
    // Routes that only existed as Vercel functions in api/ or as vercel.json
    // rewrites. Handled before the generic /api/hub proxy so the aliases
    // (/api/hub/submit-game, /api/hub/games/flags) keep their Vercel meaning.
    // Returns null for anything it does not own.
    const siteApi = await handleSiteApi(request, url, env);
    if (siteApi) return siteApi;

    if (pathname.startsWith("/api/hub/")) {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, HEAD, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type, X-Admin-Password" } });
      return withCors(await proxyHub(request, pathname));
    }
    if (pathname.startsWith("/api/mp/")) return proxyMathpapers(request, pathname);
    if (pathname.startsWith("/api/g/")) {
      const proxied = await proxyGamePage(request, pathname);
      if (proxied) return proxied;
    }
    if (pathname.startsWith("/api/proxy/ads/")) return proxyAdScript(request, pathname);
    if (pathname.startsWith("/api/proxy/og/") || pathname.startsWith("/api/proxy/ogc/") || pathname.startsWith("/api/proxy/gh/") || pathname.startsWith("/api/proxy/raw/") || pathname.startsWith("/api/proxy/jsd/") || pathname.startsWith("/api/proxy/skc/") || pathname.startsWith("/api/proxy/skb/") || pathname.startsWith("/api/proxy/gs/")) return proxyExternalGame(request, pathname);

    return htmlAsset(request, env);
  },
};
