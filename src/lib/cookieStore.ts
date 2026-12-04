// Mirrors the site's `polytrack_*` localStorage keys into real cookies, so progress
// and settings survive when localStorage is cleared or blocked, and follow the
// visitor across browsers that accept cookies. localStorage stays the primary store.

const PREFIX = "polytrack_";
const COOKIE_DAYS = 365;
// Every cookie rides along on every request to the site, including the game
// proxies. Mirroring every key made the Cookie header so big that Vercel turned
// game pages away with 494 REQUEST_HEADER_TOO_LARGE, so only small values are
// mirrored and all polytrack_ cookies together stay under a small budget.
const MAX_COOKIE_VALUE_BYTES = 400;
const MAX_TOTAL_COOKIE_BYTES = 3000;

function expireCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

function mirroredCookies(): Map<string, number> {
  const sizes = new Map<string, number>();
  for (const pair of document.cookie.split("; ")) {
    const eq = pair.indexOf("=");
    if (eq === -1) continue;
    const name = pair.slice(0, eq);
    if (name.startsWith(PREFIX)) sizes.set(name, pair.length);
  }
  return sizes;
}

/** Drops oversized polytrack_ cookies, then the largest ones until the total fits. */
function trimMirroredCookies() {
  const sizes = mirroredCookies();
  let total = 0;
  for (const [name, size] of sizes) {
    if (size - name.length - 1 > MAX_COOKIE_VALUE_BYTES) {
      expireCookie(name);
      sizes.delete(name);
    } else {
      total += size;
    }
  }
  const largestFirst = [...sizes].sort((a, b) => b[1] - a[1]);
  for (const [name, size] of largestFirst) {
    if (total <= MAX_TOTAL_COOKIE_BYTES) break;
    expireCookie(name);
    total -= size;
  }
}

function readCookie(name: string): string | null {
  const match = document.cookie.match(
    new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}=([^;]*)`)
  );
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  const encoded = encodeURIComponent(value);
  const sizes = mirroredCookies();
  const othersTotal = [...sizes].reduce((sum, [key, size]) => (key === name ? sum : sum + size), 0);
  if (encoded.length > MAX_COOKIE_VALUE_BYTES || othersTotal + name.length + 1 + encoded.length > MAX_TOTAL_COOKIE_BYTES) {
    // Too big to carry on every request; localStorage still holds it.
    if (sizes.has(name)) expireCookie(name);
    return;
  }
  const expires = new Date(Date.now() + COOKIE_DAYS * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encoded}; expires=${expires}; path=/; SameSite=Lax`;
}

/**
 * Restores any `polytrack_*` cookie that is missing from localStorage, then keeps
 * the two in sync: every localStorage write to a `polytrack_*` key is copied to a cookie.
 */
export function initCookieStore() {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  for (const pair of document.cookie.split("; ")) {
    const eq = pair.indexOf("=");
    if (eq === -1) continue;
    const name = pair.slice(0, eq);
    if (!name.startsWith(PREFIX)) continue;
    if (localStorage.getItem(name) === null) {
      try {
        localStorage.setItem(name, decodeURIComponent(pair.slice(eq + 1)));
      } catch {
        // Storage can be unavailable; the cookie still holds the value for next time.
      }
    }
  }

  trimMirroredCookies();

  const originalSetItem = Storage.prototype.setItem;
  Storage.prototype.setItem = function (key: string, value: string) {
    originalSetItem.call(this, key, value);
    if (this === window.localStorage && key.startsWith(PREFIX)) {
      writeCookie(key, value);
    }
  };

  const originalRemoveItem = Storage.prototype.removeItem;
  Storage.prototype.removeItem = function (key: string) {
    originalRemoveItem.call(this, key);
    if (this === window.localStorage && key.startsWith(PREFIX)) {
      expireCookie(key);
    }
  };

  // Write current values into cookies once, so existing localStorage data is saved too.
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(PREFIX) && readCookie(key) === null) {
      writeCookie(key, localStorage.getItem(key) ?? "");
    }
  }
}
