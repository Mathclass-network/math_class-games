const WORKER_ORIGIN = "https://polytrack-hub-api.sawyerbobk563.workers.dev";

module.exports = async function handler(req, res) {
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
};
