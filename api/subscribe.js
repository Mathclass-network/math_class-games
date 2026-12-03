const WORKER_ORIGIN = "https://polytrack-hub-api.sawyerbobk563.workers.dev";
const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const attempts = new Map();
const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 15;

function clientIp(req) {
  const header = req.headers?.["x-forwarded-for"] ?? req.headers?.["X-Forwarded-For"];
  const value = Array.isArray(header) ? header[0] : header;
  return typeof value === "string" ? value.split(",")[0].trim() : "";
}

function isThrottled(ip) {
  if (!ip) return false;
  const now = Date.now();
  const recent = (attempts.get(ip) ?? []).filter((stamp) => now - stamp < WINDOW_MS);
  recent.push(now);
  attempts.set(ip, recent);
  if (attempts.size > 5000) attempts.clear();
  return recent.length > MAX_ATTEMPTS;
}

async function handleTurnstile(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    const siteKey = process.env.TURNSTILE_SITE_KEY;
    if (!siteKey) {
      res.status(503).json({ error: "Turnstile is not configured" });
      return;
    }
    res.status(200).json({ siteKey });
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    res.status(503).json({ verified: false, error: "Turnstile is not configured" });
    return;
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const token = body && typeof body.token === "string" ? body.token.slice(0, 2048) : "";
  if (!token) {
    res.status(400).json({ verified: false, error: "Missing verification token" });
    return;
  }

  const ip = clientIp(req);
  if (isThrottled(ip)) {
    res.status(429).json({ verified: false, error: "Too many verification attempts. Try again in a minute." });
    return;
  }

  try {
    const params = new URLSearchParams({ secret, response: token });
    if (ip) params.set("remoteip", ip);
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: params.toString(),
    });
    const data = await response.json().catch(() => ({}));
    const expectedAction = body && typeof body.action === "string" ? body.action : "";
    const allowedHostnames = (process.env.TURNSTILE_ALLOWED_HOSTNAMES || "")
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean);
    const actionMatches = !expectedAction || data.action === expectedAction;
    const hostnameMatches =
      allowedHostnames.length === 0 ||
      (typeof data.hostname === "string" && allowedHostnames.includes(data.hostname.toLowerCase()));
    const verified = data.success === true && actionMatches && hostnameMatches;
    res.status(verified ? 200 : 403).json({
      verified,
      errors: [
        ...(Array.isArray(data["error-codes"]) ? data["error-codes"] : []),
        ...(actionMatches ? [] : ["action-mismatch"]),
        ...(hostnameMatches ? [] : ["hostname-mismatch"]),
      ],
    });
  } catch {
    res.status(502).json({ verified: false, error: "Verification service unavailable" });
  }
}

async function handleSubscribe(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Use POST to subscribe." });
  }

  try {
    const upstream = await fetch(new URL("/api/newsletter/subscribe", WORKER_ORIGIN).toString(), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      },
      body: typeof req.body === "string" ? req.body : JSON.stringify(req.body || {}),
    });

    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({ ok: false, error: "Could not reach newsletter backend." });
  }
}

module.exports = async function handler(req, res) {
  if (req.query?.mode === "turnstile") {
    return handleTurnstile(req, res);
  }
  return handleSubscribe(req, res);
};
