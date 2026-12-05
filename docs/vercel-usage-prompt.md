# Task: cut Vercel usage (active CPU + CDN requests) without changing features

Repo: `NOTAM-bobk/math_class`, deployed on Vercel with `outputDirectory: "."`, plus a
Cloudflare Worker (`worker-api.js`) behind `/api/hub/*` and `/api/mp/*` rewrites.

Work on `main`. Do not open a PR. Do not add dependencies. Keep the app React + Vite-free
static export it already is. Do not touch ad code, ad revenue paths, or the catalog.

## Step 0 — audit first (three items are already done; do not redo them)

Run this and read the output before editing anything:

```bash
ls api api/media; ls src/lib | grep -Ei "turnstile|editorPicks"; ls -l emojis.json
grep -rni "turnstile" --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=dist --exclude-dir=.test-build . | head
grep -rln "editorPicks(" src | head
```

Expected on current `main`, and all of it must stay true afterwards:

1. **Static emojis** — `emojis.json` is committed (built by `scripts/build-emojis.mjs`,
   `npm run build:emojis`), `src/lib/emojis.ts` fetches `/emojis.json`, and `api/emojis.js`
   does not exist. The emoji picker must keep working from the static file.
2. **No Turnstile** — no `api/turnstile.js`, no `src/lib/turnstile.ts`, no
   `TurnstileGate.tsx` / `BotChallengeGate.tsx`, no `/api/turnstile` route in
   `worker-api.js`, and no `turnstile` entry in `vercel.json`. Chat posting must work with
   no challenge. (Ignore stale `.test-build/` output — it is git-ignored.)
3. **No editor's-picks endpoint** — no `api/editor-picks.js`, no `src/lib/editorPicks.ts`,
   no `/api/editor-picks` route. The catalog's own `editorsPick: true` flags keep the badge
   and filter working; leave those alone.

If any of the three is missing, delete the stale file(s) and their client caller before
moving on, then re-run the greps until they come back clean. Do not add a replacement
endpoint for any of them.

## Step 1 — reduce polling

Change only these constants, and update the comment above each so it states the new
interval and why. Everything already pauses on `document.visibilityState === "hidden"`;
keep that guard.

| File | Constant | From | To |
| --- | --- | --- | --- |
| `src/components/LiveMessageBoard.tsx` | `POLL_MS` | `60_000` | `180_000` |
| `src/components/VisitorCounter.tsx` | `VIEW_REFRESH_MS` | `300_000` | `900_000` |
| `src/components/NotificationsButton.tsx` | the `300_000` in its `setInterval` | `300_000` | `600_000` |

Do **not** change `HEARTBEAT_MS` in `src/lib/presence.ts` — the hub counts a session as
online for 90 seconds, so dropping the beat from 60s breaks the "online now" count.
Do **not** change `UPDATE_POLL_MS` (already 30 min), `FLUSH_INTERVAL_MS` (localStorage
only), or `CACHE_MS` in `src/lib/bidvertiserFeed.ts` (ad freshness = revenue).

Sending a chat message must still show immediately; the poll only adds other people's
messages, so a longer interval is safe.

## Step 2 — edge-cache the proxied rewrites in `vercel.json`

Today only `/api/mp/*` is cached. Every `/api/proxy/*`, `/api/g/*`, `/bidvertiser/*`,
`/imasdk/*` and `/adserv/*` request reaches Vercel uncached, which is most of the CDN
request and data-transfer volume. Add these entries to the `headers` array, directly after
the existing `/api/mp/(.*\\.html?)` entry, keeping the general rule before its `.html`
rule exactly like the `/api/mp` pair already does:

```json
{ "source": "/api/proxy/(.*)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=86400, stale-while-revalidate=604800" } ] },
{ "source": "/api/proxy/(.*\\.html?)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=60, stale-while-revalidate=600" } ] },
{ "source": "/api/g/(.*)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=86400, stale-while-revalidate=604800" } ] },
{ "source": "/api/g/(.*\\.html?)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=60, stale-while-revalidate=600" } ] },
{ "source": "/bidvertiser/(.*)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=3600, stale-while-revalidate=86400" } ] },
{ "source": "/imasdk/(.*)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=3600, stale-while-revalidate=86400" } ] },
{ "source": "/adserv/(.*)", "headers": [
  { "key": "x-vercel-enable-rewrite-caching", "value": "1" },
  { "key": "CDN-Cache-Control", "value": "public, s-maxage=600, stale-while-revalidate=3600" } ] }
```

Leave `/api/hub/*` uncached (chat, presence and view counts must be live), and leave the
`/api/bidvertiser` and `/api/media/*` functions alone — they already set `s-maxage`
themselves. Keep `vercel.json` valid JSON with 2-space indentation.

## Step 3 — verify

```bash
npm ci
npm run build        # must exit 0
npm test             # must be all green
node -e "JSON.parse(require('fs').readFileSync('vercel.json','utf8'))"
node -e "JSON.parse(require('fs').readFileSync('emojis.json','utf8'))"
grep -rn "turnstile" src api worker-api.js vercel.json | grep -v node_modules   # empty
grep -n "POLL_MS =\|VIEW_REFRESH_MS =\|300_000\|600_000" src/components/LiveMessageBoard.tsx src/components/VisitorCounter.tsx src/components/NotificationsButton.tsx
git status --short
```

Confirm `dist/` is not staged (the site is rebuilt on Vercel), and that only the three
component files plus `vercel.json` changed.

## Step 4 — commit and push

One commit on `main`:

```
Cut Vercel active CPU and CDN requests

Poll chat, the visitor counter and the notification badge less often, and let
the edge cache the game, ad and proxy rewrites the way it already caches
/api/mp. Emojis stay static, Turnstile and the editor's-picks proxy stay gone.
```

Then `git push origin main` and report the pushed commit SHA plus the before/after of
each changed constant.
