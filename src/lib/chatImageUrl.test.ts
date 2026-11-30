import test from "node:test";
import assert from "node:assert/strict";
import { directChatImageUrl, proxiedChatImageUrl } from "./hubApi";

const WORKER = "https://polytrack-hub-api.sawyerbobk563.workers.dev";
const ID = "123e4567-e89b-12d3-a456-426614174000";

test("hub photos load through the site's own /api/hub proxy", () => {
  assert.equal(proxiedChatImageUrl(`/api/chat/images/${ID}`), `/api/hub/chat/images/${ID}`);
  assert.equal(
    proxiedChatImageUrl(`${WORKER}/api/chat/images/${ID}`),
    `/api/hub/chat/images/${ID}`
  );
  // Messages already normalized by normalizeMessage carry the proxy path, and
  // must still resolve to the same photo and the Worker fallback.
  assert.equal(proxiedChatImageUrl(`/api/hub/chat/images/${ID}`), `/api/hub/chat/images/${ID}`);
});

test("the Worker's own URL stays available as the fallback", () => {
  assert.equal(
    directChatImageUrl(`${WORKER}/api/chat/images/${ID}`),
    `${WORKER}/api/chat/images/${ID}`
  );
  assert.equal(directChatImageUrl(`/api/chat/images/${ID}`), `${WORKER}/api/chat/images/${ID}`);
  assert.equal(directChatImageUrl(`/api/hub/chat/images/${ID}`), `${WORKER}/api/chat/images/${ID}`);
});

test("off-site, relative and malformed pictures are left alone", () => {
  assert.equal(proxiedChatImageUrl("https://example.com/pic.png"), "https://example.com/pic.png");
  assert.equal(proxiedChatImageUrl("/images/local.png"), undefined);
  assert.equal(
    proxiedChatImageUrl(`${WORKER}/api/other/${ID}`),
    `${WORKER}/api/other/${ID}`
  );
  assert.equal(proxiedChatImageUrl(""), undefined);
  assert.equal(proxiedChatImageUrl(null), undefined);
  assert.equal(directChatImageUrl("https://example.com/pic.png"), undefined);
});
