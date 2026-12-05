const assert = require("node:assert/strict");
const test = require("node:test");
const handler = require("../api/turnstile.js");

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

test("turnstile handler serves the public site key", async () => {
  const previousSiteKey = process.env.TURNSTILE_SITE_KEY;
  process.env.TURNSTILE_SITE_KEY = "test-site-key";

  try {
    const res = mockResponse();
    await handler({ method: "GET" }, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { siteKey: "test-site-key" });
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.equal(res.headers["Access-Control-Allow-Origin"], undefined);
  } finally {
    if (previousSiteKey === undefined) delete process.env.TURNSTILE_SITE_KEY;
    else process.env.TURNSTILE_SITE_KEY = previousSiteKey;
  }
});

test("turnstile handler only answers GET and POST", async () => {
  const res = mockResponse();
  await handler({ method: "DELETE" }, res);

  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "GET, POST");
});

test("turnstile handler verifies a token with Cloudflare", async () => {
  const originalFetch = global.fetch;
  const previousSecret = process.env.TURNSTILE_SECRET_KEY;
  process.env.TURNSTILE_SECRET_KEY = "test-secret";
  let request;

  global.fetch = async (url, init) => {
    request = { url: String(url), body: String(init?.body || "") };
    return { json: async () => ({ success: true }) };
  };

  try {
    const res = mockResponse();
    await handler({ method: "POST", headers: {}, body: { token: "token-123" } }, res);

    assert.equal(request.url, "https://challenges.cloudflare.com/turnstile/v0/siteverify");
    assert.match(request.body, /response=token-123/);
    assert.match(request.body, /secret=test-secret/);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { verified: true, errors: [] });
  } finally {
    global.fetch = originalFetch;
    if (previousSecret === undefined) delete process.env.TURNSTILE_SECRET_KEY;
    else process.env.TURNSTILE_SECRET_KEY = previousSecret;
  }
});
