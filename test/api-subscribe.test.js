const assert = require("node:assert/strict");
const test = require("node:test");
const handler = require("../api/subscribe.js");

function mockResponse() {
  return {
    headers: {},
    statusCode: 200,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
    end() {
      return this;
    },
  };
}

test("subscribe handler dispatches the Turnstile site-key route", async () => {
  const previousSiteKey = process.env.TURNSTILE_SITE_KEY;
  process.env.TURNSTILE_SITE_KEY = "test-site-key";

  try {
    const res = mockResponse();
    await handler({ method: "GET", query: { mode: "turnstile" } }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { siteKey: "test-site-key" });
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.equal(res.headers["Access-Control-Allow-Origin"], undefined);
  } finally {
    if (previousSiteKey === undefined) delete process.env.TURNSTILE_SITE_KEY;
    else process.env.TURNSTILE_SITE_KEY = previousSiteKey;
  }
});

test("subscribe handler keeps the newsletter route as its default", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = String(url);
    return { status: 201, json: async () => ({ ok: true }) };
  };

  try {
    const res = mockResponse();
    await handler({ method: "POST", body: { email: "reader@example.com" } }, res);

    assert.equal(requestedUrl, "https://polytrack-hub-api.sawyerbobk563.workers.dev/api/newsletter/subscribe");
    assert.equal(res.statusCode, 201);
    assert.deepEqual(res.body, { ok: true });
    assert.equal(res.headers["Access-Control-Allow-Origin"], "*");
  } finally {
    global.fetch = originalFetch;
  }
});
