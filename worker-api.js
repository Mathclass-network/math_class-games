// The hub's /api routes that used to exist only as Vercel functions in api/ or
// as vercel.json rewrites. Cloudflare runs neither, so worker.js calls this
// module before falling back to static assets.
//
// Everything the hub's own backend already serves on Cloudflare (messages,
// views, clicks, bug reports) stays in the /api/hub/* proxy in worker.js; this
// file covers the rest of what the app asks for:
//
//   /api/search                         the built catalog.json
//   /api/flags (GET/POST), /api/games/flags
//   /api/admin                          bug admin + badge changes
//   /api/submissions, /api/hub/submit-game
//   /api/turnstile                      Cloudflare Turnstile siteverify
//   /api/avatar                         DiceBear proxy with an SVG fallback
//   /api/editor-picks, /api/share-email, /api/uptime, /api/gifs,
//   /api/media/gifs                     proxied to the Vercel deployment, which
//                                       owns those integrations' keys
//   /api/bidvertiser, /adserv/*,
//   /imasdk/*                           served here, so the ad chain stays
//                                       same-origin without VERCEL_ORIGIN
//
// Secrets and vars this expects on the Worker:
//   ADMIN_PASSWORD             gates /api/admin and badge writes
//   HUB_INTERNAL_KEY           optional, the same value as on the
//                              polytrack-hub-api Worker, so the hub trusts
//                              admin requests this Worker already checked
//   TURNSTILE_SITE_KEY         public, also in wrangler.jsonc vars
//   TURNSTILE_SECRET_KEY       secret, `wrangler secret put`
//   TURNSTILE_ALLOWED_HOSTNAMES  comma separated, optional
//   VERCEL_ORIGIN              optional, the Vercel deployment serving api/
const HUB_ORIGIN = "https://polytrack-hub-api.sawyerbobk563.workers.dev";
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const SUBMISSION_PREFIX = "__POLYTRACK_GAME_SUBMISSION__";
const MAX_RESULTS = 120;
const VERCEL_ROUTES = new Set([
  "/api/editor-picks",
  "/api/share-email",
  "/api/uptime",
  "/api/gifs",
  "/api/media/gifs",
  "/api/media/gif",
  "/api/media/ftg",
]);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

const fail = (error, status = 400, extra = {}) => json({ ok: false, error, ...extra }, status);

const host = (value) => String(value || "").trim().replace(/\/+$/, "");

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

const clean = (value, max) => String(value == null ? "" : value).replace(/\s+/g, " ").trim().slice(0, max);

// Read once: the body is forwarded to the hub backend as well, so it cannot be
// consumed by the password check and then read again.
function parse(text) {
  if (!text) return {};
  try {
    const parsed = JSON.parse(text);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

// Only the headers that describe the caller matter upstream, not Cloudflare's
// own request markers.
function forwarded(request, extra = {}) {
  const headers = new Headers(request.headers);
  for (const name of ["host", "cf-connecting-ip", "cf-ipcountry", "cf-ray", "cf-visitor", "x-forwarded-host", "x-forwarded-proto"]) {
    headers.delete(name);
  }
  for (const [name, value] of Object.entries(extra)) if (value) headers.set(name, value);
  return headers;
}

// After this Worker has checked the admin password, the hub checks it again
// with its own ADMIN_PASSWORD (or trusts HUB_INTERNAL_KEY). When the hub has
// neither, it answers 401 even for the right password, which the panel used to
// show as "wrong password". Say what is actually missing instead.
const HUB_ADMIN_SETUP_ERROR =
  "Your admin password is correct, but the polytrack-hub-api Worker rejected it. " +
  "In Cloudflare, open Workers & Pages > polytrack-hub-api > Settings > Variables and Secrets " +
  "and add ADMIN_PASSWORD with the same value as this site.";

async function toHub(request, path, extraHeaders = {}, text = "", env = {}) {
  const headers = { ...extraHeaders };
  const adminVerified = headers["x-vercel-admin-verified"] === "1";
  if (adminVerified && env.HUB_INTERNAL_KEY) headers["x-hub-internal-key"] = env.HUB_INTERNAL_KEY;
  const init = { method: request.method, headers: forwarded(request, headers), cf: { cacheTtl: 0 } };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = text;
  try {
    const response = await fetch(HUB_ORIGIN + path, init);
    if (!(response.headers.get("content-type") || "").includes("application/json")) {
      return fail("The hub backend returned an unexpected response.", 502);
    }
    if (adminVerified && response.status === 401) {
      return fail(HUB_ADMIN_SETUP_ERROR, 502, { hubNeedsSetup: true });
    }
    return new Response(response.body, {
      status: response.status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": "*" },
    });
  } catch {
    return fail("Could not reach the hub backend.", 502);
  }
}

function requireAdmin(request, payload, env) {
  const given = request.headers.get("x-admin-password") || (typeof payload.password === "string" ? payload.password : "");
  if (!env.ADMIN_PASSWORD) {
    return { error: fail("ADMIN_PASSWORD is not configured on this Worker yet.", 503, { needsSetup: true }) };
  }
  if (!safeEqual(given, env.ADMIN_PASSWORD)) return { error: fail("Incorrect admin password.", 401) };
  return { given };
}

let catalogCache = null;

async function search(request, url, env) {
  if (request.method !== "GET") return fail("Use GET to search the catalog.", 405);

  if (!catalogCache) {
    try {
      const response = await env.ASSETS.fetch(new Request(new URL("/catalog.json", url.origin), request));
      const parsed = await response.json();
      catalogCache = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.games) ? parsed.games : null;
    } catch {
      catalogCache = null;
    }
  }
  if (!catalogCache) return fail("The catalog is unavailable right now.", 503);

  const query = url.searchParams.get("q") || "";
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit")) || MAX_RESULTS, 1), MAX_RESULTS);
  const words = String(query).toLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = words.length
    ? catalogCache.filter((game) => {
        const text = [game.name, game.description, ...(Array.isArray(game.tags) ? game.tags : [])].join(" ").toLowerCase();
        return words.every((word) => text.includes(word));
      })
    : catalogCache;

  return new Response(JSON.stringify({ ok: true, query, total: matches.length, games: matches.slice(0, limit) }), {
    status: 200,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
      "access-control-allow-origin": "*",
    },
  });
}

async function avatar(url) {
  const seed = url.searchParams.get("seed") || "Racer";
  const style = url.searchParams.get("style") || "bottts";
  const safeStyle = /^[a-z0-9-]+$/i.test(style) ? style : "bottts";

  try {
    const response = await fetch(
      `https://api.dicebear.com/9.x/${encodeURIComponent(safeStyle)}/svg?seed=${encodeURIComponent(seed)}`,
      { headers: { accept: "image/svg+xml", "user-agent": "PolyTrack-Hub/1.0" } },
    );
    if (response.ok) {
      return new Response(await response.text(), {
        status: 200,
        headers: {
          "content-type": "image/svg+xml; charset=utf-8",
          "cache-control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000",
        },
      });
    }
  } catch {}

  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  const colors = ["#3b82f6", "#10b981", "#f59e0b", "#8b5cf6", "#ec4899", "#06b6d4"];
  const bg = colors[Math.abs(hash) % colors.length];
  const initial = seed.charAt(0).toUpperCase() || "R";
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="100" height="100"><rect width="100" height="100" rx="50" fill="${bg}"/><text x="50" y="63" font-size="44" font-weight="bold" fill="#ffffff" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif">${initial}</text></svg>`,
    { status: 200, headers: { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "public, max-age=3600" } },
  );
}

const attempts = new Map();

async function turnstile(request, env) {
  if (request.method === "GET") {
    if (!env.TURNSTILE_SITE_KEY) return fail("Turnstile is not configured", 503);
    return json({ siteKey: env.TURNSTILE_SITE_KEY });
  }
  if (request.method !== "POST") return fail("Method not allowed", 405);
  if (!env.TURNSTILE_SECRET_KEY) return json({ verified: false, error: "Turnstile is not configured" }, 503);

  const payload = parse(await request.text());
  const token = typeof payload.token === "string" ? payload.token.slice(0, 2048) : "";
  if (!token) return json({ verified: false, error: "Missing verification token" }, 400);

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (ip) {
    const now = Date.now();
    const recent = (attempts.get(ip) || []).filter((stamp) => now - stamp < 60_000);
    recent.push(now);
    attempts.set(ip, recent);
    if (attempts.size > 5000) attempts.clear();
    if (recent.length > 15) return json({ verified: false, error: "Too many verification attempts. Try again in a minute." }, 429);
  }

  const params = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  if (ip) params.set("remoteip", ip);

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = await response.json().catch(() => ({}));
    const expectedAction = typeof payload.action === "string" ? payload.action : "";
    const allowedHostnames = String(env.TURNSTILE_ALLOWED_HOSTNAMES || "")
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean);
    const actionMatches = !expectedAction || data.action === expectedAction;
    const hostnameMatches =
      allowedHostnames.length === 0 ||
      (typeof data.hostname === "string" && allowedHostnames.includes(data.hostname.toLowerCase()));
    const verified = data.success === true && actionMatches && hostnameMatches;
    return json(
      {
        verified,
        errors: [
          ...(Array.isArray(data["error-codes"]) ? data["error-codes"] : []),
          ...(actionMatches ? [] : ["action-mismatch"]),
          ...(hostnameMatches ? [] : ["hostname-mismatch"]),
        ],
      },
      verified ? 200 : 403,
    );
  } catch {
    return json({ verified: false, error: "Verification service unavailable" }, 502);
  }
}

async function flags(request, env, method) {
  if (method === "GET") {
    try {
      const response = await fetch(`${HUB_ORIGIN}/api/games/flags`, {
        headers: { accept: "application/json", "user-agent": "PolyTrack-Hub/1.0" },
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) return fail("Game badges are temporarily unavailable.", 503);
      return json({
        ok: true,
        verified: Array.isArray(data.verified) ? data.verified : [],
        buggy: Array.isArray(data.buggy) ? data.buggy : [],
        notMobile: Array.isArray(data.notMobile) ? data.notMobile : [],
        blocked: Array.isArray(data.blocked) ? data.blocked : [],
      });
    } catch {
      return fail("Game badges are temporarily unavailable.", 503);
    }
  }
  if (method !== "POST") return fail("Method not allowed.", 405);

  const text = await request.text();
  const payload = parse(text);
  const auth = requireAdmin(request, payload, env);
  if (auth.error) return auth.error;

  return toHub(
    request,
    "/api/admin/flags",
    { "content-type": "application/json", "x-admin-password": auth.given, "x-vercel-admin-verified": "1" },
    text,
    env,
  );
}

async function admin(request, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (request.method !== "POST") return fail("Use POST for the admin API.", 405);

  const text = await request.text();
  const payload = parse(text);
  const auth = requireAdmin(request, payload, env);
  if (auth.error) return auth.error;

  const action = typeof payload.action === "string" ? payload.action : "";
  const isSubscribers =
    payload.target === "subscribers" ||
    action.includes("subscriber");

  if (isSubscribers) {
    return toHub(
      request,
      "/api/admin/subscribers",
      { "content-type": "application/json", "x-admin-password": auth.given, "x-vercel-admin-verified": "1" },
      text,
      env,
    );
  }

  const isFlags =
    payload.target === "flags" ||
    action.includes("flag") ||
    /verified|buggy|blocked|not_mobile/.test(action);

  return toHub(
    request,
    isFlags ? "/api/admin/flags" : "/api/admin/bugs",
    { "content-type": "application/json", "x-admin-password": auth.given, "x-vercel-admin-verified": "1" },
    text,
    env,
  );
}

const submissions = new Map();

async function submit(request, env) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204 });
  if (request.method !== "POST") return fail("Use POST to submit a game.", 405);

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  const now = Date.now();
  const recent = (submissions.get(ip) || []).filter((stamp) => now - stamp < 600_000);
  recent.push(now);
  submissions.set(ip, recent);
  if (submissions.size > 5000) submissions.clear();
  if (recent.length > 5) {
    return fail(`Too many submissions. Please wait ${Math.ceil((600_000 - (now - recent[0])) / 60_000)} minute(s) before trying again.`, 429);
  }

  const payload = parse(await request.text());
  if (clean(payload.website, 100)) return json({ ok: true }); // honeypot: accept silently

  const name = clean(payload.name, 120);
  if (name.length < 2) return fail("Enter the name of the game.", 400);

  const raw = clean(payload.url, 500);
  let url = "";
  if (raw) {
    if (raw.startsWith("/")) {
      url = raw;
    } else {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") url = parsed.toString();
      } catch {}
    }
  }
  if (!url) return fail("Enter a valid http(s) link or a path like /games/my-game.html.", 400);

  try {
    const response = await fetch(`${HUB_ORIGIN}/api/bugs`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      },
      body: JSON.stringify({
        title: `${SUBMISSION_PREFIX} ${name}`,
        description: JSON.stringify({
          name,
          url,
          category: clean(payload.category, 40),
          description: clean(payload.description, 1000),
          submittedBy: clean(payload.submittedBy, 60),
        }),
        gameUrl: url,
        pageUrl: clean(payload.pageUrl, 200) || "/",
        browserInfo: "Game submission form (Cloudflare)",
      }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return fail(data.error || "Could not save the submission right now. Please try again.", response.status === 429 ? 429 : 502, {
        resetIn: data.resetIn,
      });
    }
    return json({ ok: true });
  } catch {
    return fail("Could not reach the submissions backend.", 502);
  }
}

// ---------------------------------------------------------------------------
// Ads.
//
// Vercel served these from vercel.json rewrites and api/bidvertiser.js, neither
// of which Cloudflare applies. A filtered network blocks the ad domains, so the
// browser can only reach ad content through this origin; while /api/bidvertiser
// answered 503 the ad slots were guaranteed to stay empty. The code below is the
// Worker equivalent of api/bidvertiser.js and the /adserv and /imasdk rewrites,
// so ads no longer depend on VERCEL_ORIGIN.

const BIDVERTISER_FEED = "http://2108662.bdv-w.bidvertiser.com/BidVertiser.dbm";
const BIDVERTISER_WIDGET = "https://cdn.hyperpromote.com/bidvertiser/tags/active/bdvws.js";
// bidvjs.bidvertiser.com serves an incomplete TLS chain, so plain HTTP is the
// fallback; nothing sensitive is sent.
const BIDVERTISER_DATA = [
  "https://bdvjs.bidvertiser.com/bidvertiser.dbm",
  "http://bdvjs.bidvertiser.com/bidvertiser.dbm",
];
const BIDVERTISER_MARKUP = "https://d2b9l3u54v5v39.cloudfront.net/active/bdvw.html";
const BIDVERTISER_DISPLAY = [
  "https://bdv.bidvertiser.com/BidVertiser.dbm",
  "http://bdv.bidvertiser.com/BidVertiser.dbm",
];
const BIDVERTISER_DISPLAY_PID = "945850";
const BIDVERTISER_DISPLAY_BID = "2108105";
const BIDVERTISER_PUSH = "https://cdn.hyperpromote.com/bidvertiser/tags/activejs/bdpush.js";
const BIDVERTISER_ASSET_HOSTS = ["bidvertiser.com", "hyperpromote.com", "cloudfront.net", "amazonaws.com"];
const BIDVERTISER_ASSET_MAX = 1.5 * 1024 * 1024;
const BIDVERTISER_WIDGET_TTL = 6 * 60 * 60 * 1000;
const BIDVERTISER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

let bidvertiserWidgetCache = null;

function visitorIp(request) {
  return (request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || "")
    .split(",")[0]
    .trim();
}

// Only what describes the visitor upstream, not Cloudflare's request markers.
function adHeaders(request) {
  const headers = {
    "user-agent": request.headers.get("user-agent") || BIDVERTISER_UA,
    accept: "*/*",
  };
  for (const name of [
    "referer",
    "accept-language",
    "sec-ch-ua",
    "sec-ch-ua-mobile",
    "sec-ch-ua-platform",
    "sec-ch-ua-platform-version",
    "sec-ch-ua-full-version-list",
  ]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }
  return headers;
}

function jsResponse(body, status = 200, cacheControl = "no-store") {
  return new Response(body, {
    status,
    headers: { "content-type": "application/javascript; charset=utf-8", "cache-control": cacheControl },
  });
}

// Injected at the top of the loader. Creatives live on the ad CDNs, so the img
// src is pointed back at ?what=asset whenever the proxy can reach that host.
const BIDVERTISER_PROXY_HELPER = [
  "",
  "// Added by the hub's proxy: keep creatives on this origin when their host is",
  "// one the proxy can fetch, so a blocked CDN shows the ad, not a broken image.",
  "function bvProxyUrl(u) {",
  "  if (typeof u !== 'string' || !/^https?:\\/\\//i.test(u)) return u;",
  "  var host = u.replace(/^https?:\\/\\//i, '').split('/')[0].toLowerCase();",
  "  var hosts = " + JSON.stringify(BIDVERTISER_ASSET_HOSTS) + ";",
  "  for (var i = 0; i < hosts.length; i += 1) {",
  "    var h = hosts[i];",
  "    if (host === h || host.slice(-(h.length + 1)) === '.' + h) {",
  "      return '/api/bidvertiser?what=asset&u=' + encodeURIComponent(u);",
  "    }",
  "  }",
  "  return u;",
  "}",
  "",
].join("\n");

function rewriteBidvertiserWidget(js) {
  return js
    // Ad data, loaded as JSONP. The loader finds the widget by looking for a
    // script whose src holds "bidvertiser" and "bvwidgetid", and this URL still
    // carries both, so the lookup keeps working.
    .replace(
      /\/\/bdvjs\.bidvertiser\.com\/bidvertiser\.dbm\?pid=/i,
      "/api/bidvertiser?what=data&pid=",
    )
    // The native markup, fetched with XHR from the ad CDN.
    .replace(
      /pcol\s*\+\s*':\/\/d2b9l3u54v5v39\.cloudfront\.net\/active\/bdvw\.html\?cb='/i,
      "location.origin + '/api/bidvertiser?what=markup&cb='",
    )
    // The creative image, plus the placeholder used when an ad has no image.
    .replace(/imageElement\.src\s*=\s*bv_ad_adsource;/i, "imageElement.src = bvProxyUrl(bv_ad_adsource);")
    .replace(
      /"https:\/\/d2b9l3u54v5v39\.cloudfront\.net\/images\/get50\.png"/i,
      "bvProxyUrl('https://d2b9l3u54v5v39.cloudfront.net/images/get50.png')",
    )
    // The helper has to exist before the IIFE body runs.
    .replace(/\(\s*function\s*\(\s*\)\s*\{/, (open) => open + BIDVERTISER_PROXY_HELPER);
}

async function bidvertiserWidget() {
  if (bidvertiserWidgetCache && Date.now() - bidvertiserWidgetCache.at < BIDVERTISER_WIDGET_TTL) {
    return jsResponse(bidvertiserWidgetCache.body, 200, "public, max-age=600, s-maxage=3600");
  }
  try {
    const upstream = await fetch(BIDVERTISER_WIDGET, { headers: { "user-agent": BIDVERTISER_UA } });
    if (!upstream.ok) throw new Error("BidVertiser widget returned " + upstream.status);
    const body = rewriteBidvertiserWidget(await upstream.text());
    bidvertiserWidgetCache = { at: Date.now(), body };
    return jsResponse(body, 200, "public, max-age=600, s-maxage=3600");
  } catch {
    return jsResponse("/* BidVertiser widget unavailable */", 502);
  }
}

async function bidvertiserData(request, url) {
  const params = new URLSearchParams(url.search);
  params.delete("what");
  // The loader hardcodes an old cip; the real visitor IP belongs here so the
  // feed targets the device that will see the ad.
  params.set("cip", visitorIp(request));

  let body = null;
  for (const base of BIDVERTISER_DATA) {
    try {
      const upstream = await fetch(base + "?" + params.toString(), { headers: adHeaders(request) });
      if (!upstream.ok) continue;
      body = await upstream.text();
      break;
    } catch {
      // Try the next origin; a TLS refusal on one says nothing about the other.
    }
  }
  if (body === null) return jsResponse("/* BidVertiser data unavailable */", 502);
  return jsResponse(body);
}

// The display tag decides its own fill, so an empty answer (the placeholder
// document BidVertiser returns when it has nothing to show) is reported as
// unavailable rather than cached or replayed.
async function bidvertiserDisplay(request, url) {
  const ref = (url.searchParams.get("ref") || request.headers.get("referer") || "").slice(0, 500);
  const params = new URLSearchParams({
    pid: BIDVERTISER_DISPLAY_PID,
    bid: BIDVERTISER_DISPLAY_BID,
    cip: visitorIp(request),
  });
  const ua = request.headers.get("user-agent");
  if (ua) params.set("u_agnt", ua);
  const lang = (request.headers.get("accept-language") || "").split(",")[0];
  if (lang) params.set("bvlang", lang);
  if (ref) params.set("bvref", ref);

  let body = "";
  for (const base of BIDVERTISER_DISPLAY) {
    try {
      const upstream = await fetch(base + "?" + params.toString(), { headers: adHeaders(request) });
      if (!upstream.ok) continue;
      body = (await upstream.text()).trim();
      break;
    } catch {
      // Try the next origin; a TLS refusal on one says nothing about the other.
    }
  }

  // BidVertiser answers with an HTML stub, not script, when it has no fill.
  if (!body || body.startsWith("<")) {
    return jsResponse("/* BidVertiser display unit unavailable */", 502);
  }
  return jsResponse(body);
}

async function bidvertiserPush() {
  try {
    const upstream = await fetch(BIDVERTISER_PUSH, { headers: { "user-agent": BIDVERTISER_UA } });
    if (!upstream.ok) throw new Error("BidVertiser push loader returned " + upstream.status);
    return jsResponse(await upstream.text(), 200, "public, max-age=600, s-maxage=3600");
  } catch {
    return jsResponse("/* BidVertiser push loader unavailable */", 502);
  }
}

async function bidvertiserMarkup(request, url) {
  const cb = (url.searchParams.get("cb") || "").replace(/\D/g, "").slice(0, 20) || String(Date.now());
  try {
    const upstream = await fetch(BIDVERTISER_MARKUP + "?cb=" + cb, { headers: adHeaders(request) });
    if (!upstream.ok) return new Response(null, { status: 502 });
    return new Response(await upstream.text(), {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}

function bidvertiserAssetAllowed(value) {
  try {
    const target = new URL(value);
    if (target.protocol !== "https:" && target.protocol !== "http:") return false;
    const host = target.hostname.toLowerCase();
    return BIDVERTISER_ASSET_HOSTS.some((allowed) => host === allowed || host.endsWith("." + allowed));
  } catch {
    return false;
  }
}

async function bidvertiserAsset(request, url) {
  const target = url.searchParams.get("u") || "";
  if (!bidvertiserAssetAllowed(target)) return new Response("Unsupported asset host.", { status: 400 });

  try {
    const upstream = await fetch(target, { headers: adHeaders(request) });
    if (!upstream.ok) return new Response(null, { status: 502 });
    const type = upstream.headers.get("content-type") || "image/png";
    if (!/^image\//i.test(type)) return new Response(null, { status: 415 });
    const body = await upstream.arrayBuffer();
    if (body.byteLength > BIDVERTISER_ASSET_MAX) return new Response(null, { status: 413 });
    return new Response(body, {
      status: 200,
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=86400, s-maxage=604800, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}

function feedTag(block, name) {
  const m = block.match(new RegExp("<" + name + ">\\s*(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))\\s*</" + name + ">", "i"));
  return m ? (m[1] ?? m[2] ?? "").trim() : "";
}

async function bidvertiserFeed(request, url) {
  const ip = visitorIp(request);
  const max = Math.min(Math.max(Number(url.searchParams.get("max")) || 5, 1), 10);
  const keywords = (url.searchParams.get("q") || "games").slice(0, 100);
  const ref = (url.searchParams.get("ref") || request.headers.get("referer") || "").slice(0, 500);
  const subid = (url.searchParams.get("subid") || "xml1").replace(/[^\w-]/g, "").slice(0, 40) || "xml1";

  const params = new URLSearchParams({
    pid: "945850",
    bid: "2108662",
    xml: "1",
    czero: "4",
    dlt: "0",
    maxcount: String(max),
    ownid: subid,
    Kterm: keywords,
    cip: ip,
    bvref: ref,
    u_agnt: request.headers.get("user-agent") || "",
    bvlang: (request.headers.get("accept-language") || "").split(",")[0],
  });
  for (const name of [
    "sec-ch-ua",
    "sec-ch-ua-mobile",
    "sec-ch-ua-platform",
    "sec-ch-ua-platform-version",
    "sec-ch-ua-full-version-list",
  ]) {
    params.set("ch-" + name.slice("sec-ch-".length), request.headers.get(name) || "");
  }
  const userId = (url.searchParams.get("user_id") || "").replace(/[^\w-]/g, "").slice(0, 64);
  if (userId) params.set("user_id", userId);

  try {
    const upstream = await fetch(BIDVERTISER_FEED + "?" + params.toString(), {
      headers: { "user-agent": request.headers.get("user-agent") || BIDVERTISER_UA },
    });
    const xml = await upstream.text();
    if (!upstream.ok) return json({ ok: false, error: "BidVertiser returned " + upstream.status, ads: [] }, 502);
    const ads = [...xml.matchAll(/<adcontent>([\s\S]*?)<\/adcontent>/gi)]
      .map((m) => ({
        title: feedTag(m[1], "title"),
        description: feedTag(m[1], "description"),
        displayURL: feedTag(m[1], "displayURL"),
        redirect: feedTag(m[1], "redirect"),
        image: feedTag(m[1], "image"),
      }))
      .filter((ad) => /^https?:\/\//i.test(ad.redirect));
    return json({ ok: true, ads });
  } catch {
    return json({ ok: false, error: "Could not reach BidVertiser.", ads: [] }, 502);
  }
}

async function bidvertiser(request, url) {
  if (request.method !== "GET" && request.method !== "HEAD") return fail("Use GET.", 405);
  switch ((url.searchParams.get("what") || "").toLowerCase()) {
    case "bdvws":
      return bidvertiserWidget();
    case "data":
      return bidvertiserData(request, url);
    case "markup":
      return bidvertiserMarkup(request, url);
    case "asset":
      return bidvertiserAsset(request, url);
    case "display":
      return bidvertiserDisplay(request, url);
    case "push":
      return bidvertiserPush();
    default:
      return bidvertiserFeed(request, url);
  }
}

// /adserv and /imasdk were vercel.json rewrites. Without them the pre-roll could
// never start on Cloudflare: both paths fell through to the SPA index.html.
async function proxyAdRoute(request, url) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response("Use GET or HEAD.", { status: 405 });
  }
  if (url.pathname.includes("..")) return new Response("Bad path.", { status: 400 });

  const imaSdk = url.pathname.startsWith("/imasdk/");
  const target = imaSdk
    ? "https://imasdk.googleapis.com/js/sdkloader/" + url.pathname.slice("/imasdk/".length)
    : "https://youradexchange.com/" + url.pathname.slice("/adserv/".length);

  try {
    const upstream = await fetch(target + url.search, {
      headers: { "user-agent": request.headers.get("user-agent") || BIDVERTISER_UA, accept: "*/*" },
    });
    const headers = new Headers();
    headers.set("content-type", upstream.headers.get("content-type") || (imaSdk ? "application/javascript; charset=utf-8" : "text/plain; charset=utf-8"));
    headers.set("cache-control", imaSdk ? "public, max-age=86400, s-maxage=604800" : "no-store");
    headers.set("x-content-type-options", "nosniff");
    return new Response(request.method === "HEAD" ? null : upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(imaSdk ? "/* IMA SDK unavailable */" : "", { status: 502, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

// These integrations hold their keys in Vercel's environment, so the Worker
// forwards to that deployment instead of carrying a second copy of the logic.
async function toVercel(request, url, env) {
  const origin = host(env.VERCEL_ORIGIN);
  if (!origin) {
    return fail("This integration is not configured on the Cloudflare deployment yet.", 503, { needsSetup: true });
  }
  const init = { method: request.method, headers: forwarded(request, { accept: "*/*" }) };
  if (request.method !== "GET" && request.method !== "HEAD") init.body = await request.arrayBuffer();
  try {
    const response = await fetch(origin + url.pathname + url.search, init);
    const headers = new Headers(response.headers);
    headers.delete("set-cookie");
    return new Response(request.method === "HEAD" ? null : response.body, { status: response.status, headers });
  } catch {
    return fail("The integration backend did not answer.", 502);
  }
}

/**
 * Returns a Response for a route this module owns, or null so worker.js can
 * keep looking (the /api/hub proxy, game proxies, static assets).
 */
export async function handleSiteApi(request, url, env) {
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (url.pathname.startsWith("/adserv/") || url.pathname.startsWith("/imasdk/")) {
    return proxyAdRoute(request, url);
  }

  switch (path) {
    case "/api/search":
      return search(request, url, env);
    case "/api/turnstile":
      return turnstile(request, env);
    case "/api/admin":
      return admin(request, env);
    case "/api/newsletter/subscribe":
    case "/api/subscribe":
      return toHub(request, "/api/newsletter/subscribe", { "content-type": "application/json" });
    case "/api/admin/subscribers":
      return admin(request, env);
    case "/api/submissions":
    case "/api/hub/submit-game":
      return submit(request, env);
    case "/api/flags":
    case "/api/games/flags":
    case "/api/hub/games/flags":
      return flags(request, env, request.method);
    case "/api/hub/admin/flags":
      return flags(request, env, request.method === "GET" ? "GET" : request.method);
    case "/api/avatar":
      return avatar(url);
    case "/api/bidvertiser":
      return bidvertiser(request, url);
    default:
      break;
  }

  if (path.startsWith("/api/avatar/")) return avatar(url);
  if (VERCEL_ROUTES.has(path)) return toVercel(request, url, env);
  return null;
}
