const assert = require("node:assert/strict");
const test = require("node:test");
const handler = require("../api/media/[type].js");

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
    send(value) {
      this.body = value;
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

test("media route preserves the avatar proxy behavior", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = url;
    return { ok: true, text: async () => "<svg />" };
  };

  try {
    const res = mockResponse();
    await handler(
      {
        method: "GET",
        query: { type: "avatar" },
        headers: { host: "mathclass.uk" },
        url: "/api/media/avatar?seed=Racer&style=bottts",
      },
      res,
    );

    assert.equal(
      requestedUrl,
      "https://api.dicebear.com/9.x/bottts/svg?seed=Racer",
    );
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Content-Type"], "image/svg+xml; charset=utf-8");
    assert.equal(res.body, "<svg />");
  } finally {
    global.fetch = originalFetch;
  }
});

test("media route preserves the cover proxy behavior", async () => {
  const originalFetch = global.fetch;
  const target = "https://example.com/game";
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = url;
    return {
      ok: true,
      headers: { get: () => "image/webp" },
      arrayBuffer: async () => Uint8Array.from([1, 2, 3]).buffer,
    };
  };

  try {
    const res = mockResponse();
    await handler(
      {
        method: "GET",
        query: { type: "cover" },
        url: `/api/media/cover?url=${encodeURIComponent(target)}`,
      },
      res,
    );

    assert.equal(requestedUrl, `https://image.thum.io/get/width/800/crop/800/${target}`);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Content-Type"], "image/webp");
    assert.deepEqual(res.body, Buffer.from([1, 2, 3]));
  } finally {
    global.fetch = originalFetch;
  }
});

test("media route proxies a GIPHY picture through this site", async () => {
  const originalFetch = global.fetch;
  const target = "https://media.giphy.com/media/abc/giphy.gif";
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = String(url);
    return {
      ok: true,
      headers: { get: () => "image/gif" },
      arrayBuffer: async () => Uint8Array.from([7, 8, 9]).buffer,
    };
  };

  try {
    const res = mockResponse();
    await handler(
      {
        method: "GET",
        query: { type: "gif" },
        url: `/api/media/gif?url=${encodeURIComponent(target)}`,
      },
      res,
    );

    assert.equal(requestedUrl, target);
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Content-Type"], "image/gif");
    assert.deepEqual(res.body, Buffer.from([7, 8, 9]));
  } finally {
    global.fetch = originalFetch;
  }
});

test("media route refuses to proxy other image hosts", async () => {
  const res = mockResponse();
  await handler(
    {
      method: "GET",
      query: { type: "gif" },
      url: "/api/media/gif?url=https%3A%2F%2Fexample.com%2Fsecret.gif",
    },
    res,
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.ok, false);
});

test("media route brings the publisher page behind a FreeToGame launch", async () => {
  const originalFetch = global.fetch;
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = String(url);
    return {
      ok: true,
      status: 200,
      url: "https://www.elvenar.com/",
      headers: { get: () => "text/html; charset=utf-8" },
      text: async () => "<!doctype html><html><head><title>Elvenar</title></head><body>play</body></html>",
    };
  };

  try {
    const res = mockResponse();
    await handler(
      {
        method: "GET",
        query: { type: "ftg", slug: "elvenar" },
        url: "/api/media/ftg?slug=elvenar",
      },
      res,
    );

    assert.equal(requestedUrl, "https://www.freetogame.com/open/elvenar");
    assert.equal(res.statusCode, 200);
    assert.equal(res.headers["Content-Type"], "text/html; charset=utf-8");
    assert.equal(res.body.includes('<base href="https://www.elvenar.com/">'), true);
    assert.equal(res.headers["Content-Security-Policy"].startsWith("sandbox"), true);
  } finally {
    global.fetch = originalFetch;
  }
});

test("media route serves GIF search through the shared function", async () => {
  const originalFetch = global.fetch;
  const originalKey = process.env.GIPHY_API_KEY;
  process.env.GIPHY_API_KEY = "test-key";
  let requestedUrl;
  global.fetch = async (url) => {
    requestedUrl = url;
    return { ok: true, status: 200, json: async () => ({ data: [] }) };
  };

  try {
    const res = mockResponse();
    await handler(
      {
        method: "GET",
        query: { type: "gifs" },
        url: "/api/media/gifs?q=cat&limit=3",
      },
      res,
    );

    assert.equal(String(requestedUrl).startsWith("https://api.giphy.com/v1/gifs/search"), true);
    assert.equal(String(requestedUrl).includes("api_key=test-key"), true);
    assert.equal(String(requestedUrl).includes("q=cat"), true);
    assert.equal(String(requestedUrl).includes("rating=pg"), true);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, { ok: true, query: "cat", gifs: [], hasMore: false, nextOffset: 0 });
  } finally {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GIPHY_API_KEY;
    else process.env.GIPHY_API_KEY = originalKey;
  }
});
