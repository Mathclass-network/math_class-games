# Prompt: keep emojis, drop the emoji function, remove Turnstile and editor's picks

Repo `NOTAM-bobk/math_class`, `main` at `59c5e7c`, 9 functions in `api/`.
**Target: 2 functions — `bidvertiser.js` and `media/[type].js`.**

## Can the emoji function go while emojis keep working? Yes.

`api/emojis.js` only returns a normalised copy of GitHub's free gemoji list, so ship
that list as a static file. Measured: 1,870 emojis, 175 KB of JSON, 29 KB gzipped — one
lazy fetch the first time the picker opens, no function, and the browser never talks
to GitHub.

1. Add `scripts/build-emojis.mjs`: fetch
   `https://raw.githubusercontent.com/github/gemoji/master/db/emoji.json`, dedupe by
   `emoji`, map to `{emoji, name: description, category, keywords: aliases+tags joined}`,
   and write `emojis.json` as `{"ok":true,"emojis":[…]}` at the repo root (drop the
   empty-emoji rows exactly like the current route does).
2. Run it once, commit `emojis.json`. Do not regenerate at build time; Vercel and the
   Worker should serve a fixed file and CI should not need network.
3. `src/lib/emojis.ts`: fetch `/emojis.json` instead of `/api/emojis`. Keep the
   `cache`/`pending` pair and `searchChatEmojis` unchanged; update the header comment.
4. Delete `api/emojis.js`.
5. `emojis.json` is not covered by `.assetsignore`; optionally add a
   `Cache-Control: public, max-age=86400, stale-while-revalidate=604800` header for
   `/emojis.json` in `vercel.json`. Add `"build:emojis"` to `package.json` scripts.

`EmojiPicker.tsx` needs no change. Search, categories and layout stay identical.

## Turnstile — remove all of it

Client: delete `src/lib/turnstile.ts`, `src/components/TurnstileGate.tsx`,
`src/components/BotChallengeGate.tsx`; drop the `<BotChallengeGate />` mount and import
in `src/App.tsx`; in `src/components/LiveMessageBoard.tsx` remove the `isChatVerified`
and `TurnstileGate` imports, the `chatVerified` state, `handleChatVerified` and the
`{!chatVerified && <TurnstileGate …>}` block (line ~912).

Server: delete `api/subscribe.js` (Turnstile plus the newsletter proxy, both going) and
the `/api/turnstile` + `/api/turnstile/` rewrites in `vercel.json` (lines ~420-425).

Cloudflare Worker (required — it verifies tokens server-side, so a client-only removal
leaves chat posts rejected): in `worker-api.js` delete `turnstile()` (~199-240), the
`case "/api/turnstile"` route (~784), `SITEVERIFY_URL` (~31) and any remaining
`siteverify`/`TURNSTILE` check on chat or bug posts; in `wrangler.jsonc` delete the
`TURNSTILE_SITE_KEY` and `TURNSTILE_ALLOWED_HOSTNAMES` vars and their comment; grep
`cf/*.js` for the same route. Then `npx wrangler deploy` — otherwise the live chat keeps
rejecting. Remove `TURNSTILE_SITE_KEY`/`TURNSTILE_SECRET_KEY` from the Vercel env and the
`/api/turnstile` row from the README.

Say it plainly in the commit message: the site no longer has a bot challenge; the
Worker's per-IP rate limits are the only protection left.

## Editor's picks

The backend list is only an override; the catalog already ships `editorsPick` flags and
already falls back to them locally, so removing it keeps the feature. Delete
`api/editor-picks.js` and `src/lib/editorPicks.ts`; in `src/components/GameCatalog.tsx`
remove the import (line 21), `editorPickIds` state (~1381), the `onEditorPicksChange`
effect (~1383) and `fetchEditorPicks()` effect (~1387), and make `isEditorPick` (~1391)
read the catalog field only. Leave `__POLYTRACK_EDITOR_PICKS__` in the Worker alone.

## The other five endpoints (not yet removed)

Same change, details in `docs/remove-endpoints-and-history-prompt.md` part 1: flags
(`api/flags.js`, `loadGameFlags` in `hubApi.ts`, sync effect in `GameCatalog.tsx`, 6
`vercel.json` rewrites, offline probe in `gamePacks.ts` → `/version.json`), submit a game
(`api/submissions.js`, `GameSubmitModal.tsx`, 3 entry points + state + render in
`App.tsx`, `submitGameRequest`, 2 rewrites), uptime (`api/uptime.js`, `UptimeMonitor.tsx`
and its use in `ChangelogModal.tsx`), newsletter (inside `subscribe.js`), share by email
(`api/share-email.js`, plus the `EMAILJS_*` env vars).

## Checks

`npm ci && npm test && npm run build`; `ls api api/media` shows two functions; greps for
`turnstile` in `src api worker-api.js wrangler.jsonc` and for
`api/flags|submit-game|api/submissions|api/uptime|api/emojis|api/editor-picks|share-email`
return nothing. In the browser: emoji picker searches with `emojis.json` in the network
panel (no `/api/emojis`), chat posts with no challenge, editor's picks filter still
populated, no Submit-a-game anywhere, changelog opens without the uptime timeline.
After `wrangler deploy`, a chat post works without a token and
`/api/turnstile` on the Worker returns 404.

## Commit and push

`Remove every serverless function except the ad feed and the media proxy` — push to
`main`, then run part 2 of `docs/remove-endpoints-and-history-prompt.md` to prune the
history (549 MiB → 302 MiB, all 615 commits kept).
