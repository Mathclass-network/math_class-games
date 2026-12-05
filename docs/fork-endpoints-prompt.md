# Prompt: one config file for every network endpoint (fork-and-deploy)

## What this is

Repo: `NOTAM-bobk/math_class` → live at `poly2.benlaunches.icu` (Vercel), mirrored at
`games.mathclass.uk` (Cloudflare Worker `mathclassgames`, `wrangler.jsonc` → `worker.js`).

The site currently hardcodes one person's Cloudflare endpoints in a dozen places. Anyone who
forks and deploys it silently talks to **my** chat backend, **my** media worker and **my**
game mirrors. Fix that this way:

- **One file at the repo root, `site.config.json`, holds every network address.** Its defaults
  are my endpoints, so the main site's behaviour does not change at all.
- **A fork edits only that file** to point at their own worker. Nothing else.
- **The browser never names a host.** It calls its own origin (`/api/hub/...`, `/api/mp/...`,
  `/api/g/...`); the server it is served from reads the config and makes the outbound call.
  This also sidesteps CORS: `cf/polytrack-hub-worker.js` only echoes `Access-Control-Allow-Origin`
  for known origins, so a fork calling my worker from a browser would be blocked, but a
  server-to-server proxy is not subject to CORS at all.

Use skills where they apply. Prefer React, keep it deployable on **both** Vercel and Cloudflare,
and do not change any user-visible behaviour when the defaults are in use.

## Step 1 — Create `site.config.json` at the repo root

Exact contents (defaults are the current live values; change nothing here):

```json
{
  "$comment": "Every network endpoint this site calls. Forked? Edit this file and nothing else. Defaults point at the upstream operator's Cloudflare Workers.",
  "site": {
    "name": "math_games",
    "canonicalUrl": "https://poly2.benlaunches.icu",
    "supportEmail": "games@mathclass.uk"
  },
  "hub": {
    "apiBase": "https://polytrack-hub-api.sawyerbobk563.workers.dev"
  },
  "media": {
    "gameOrigin": "https://polytrack.sawyerbobk563.workers.dev"
  },
  "mirrors": {
    "sl": "https://slope.benlaunches.icu",
    "sls": "https://super.benlaunches.icu",
    "bl": "https://bitlife.benlaunches.icu"
  },
  "network": {
    "games": "https://games.mathclass.uk",
    "chat": "https://chat.mathclass.uk",
    "videos": "https://videos.mathclass.uk",
    "ai": "https://ai.mathclass.uk",
    "yt": "https://yt.mathclass.uk",
    "watch": "https://watch.benlaunches.icu"
  },
  "ads": {
    "verification": {
      "poly2.benlaunches.icu": "Bidvertiser2108105",
      "games.mathclass.uk": "Bidvertiser2109175"
    }
  },
  "turnstile": {
    "siteKey": "0x4AAAAAAGD_UD2iO_H1KdGs",
    "allowedHostnames": ["games.mathclass.uk"]
  }
}
```

Every value must be overridable by an environment variable of the same shape, so a fork can
configure it from the Vercel/Cloudflare dashboard instead of committing:
`HUB_API_BASE`, `MEDIA_GAME_ORIGIN`, `MIRROR_SL`, `MIRROR_SLS`, `MIRROR_BL`, `NETWORK_GAMES`,
`NETWORK_CHAT`, `NETWORK_VIDEOS`, `NETWORK_AI`, `NETWORK_YT`, `NETWORK_WATCH`,
`SITE_CANONICAL_URL`, `SITE_SUPPORT_EMAIL`. Add these to `.env.example` with a one-line comment
each. Env wins over the JSON; JSON wins over the hardcoded fallback.

## Step 2 — One loader per runtime, all reading the same file

1. **Browser (build-time).** Add `src/lib/instanceConfig.ts` exporting a typed
   `instanceConfig` object plus `hubApiBase`, `mediaGameOrigin`, `networkLink(key)`.
   In `scripts/build-client.mjs` (esbuild, it already has a `define` block at line 21) add:
   `"__INSTANCE_CONFIG__": JSON.stringify(configFromFile)` so the JSON is inlined once at build.
   Never `fetch("/site.config.json")` at runtime — it would add a request and a failure mode.
2. **Vercel functions (Node).** Add `api/_config.js` that reads `site.config.json` with
   `fs.readFileSync` relative to `process.cwd()` inside a try/catch, applies the `process.env`
   overrides, and exports the resolved object. Plain CommonJS, no dependencies. Vercel's
   functions must not crash when the file is missing — fall back to the same defaults.
3. **Cloudflare Worker.** In `worker.js`, replace the top-level constants with a JSON import:
   `import config from "./site.config.json";` then `const HUB_ORIGIN = config.hub.apiBase;`
   Confirm `wrangler deploy --dry-run` bundles the JSON (Wrangler/esbuild supports JSON imports).

## Step 3 — Vercel: replace the static rewrites with config-driven proxies

`vercel.json` cannot read the config, so **every rewrite whose destination is a Cloudflare host
must go**. Verified list (line numbers in the current file):

| Source | Destination |
| --- | --- |
| `/api/hub/messages`, `/api/hub/messages/` | `.../api/messages` |
| `/api/hub/chat/username`, `.../` | `.../api/chat/username` |
| `/api/hub/views`, `.../` | `.../api/views` |
| `/api/hub/bugs`, `.../` | `.../api/bugs` |
| `/api/hub/admin/bugs`, `.../` | `.../api/admin/bugs` |
| `/api/hub/games/flags`, `.../` | `.../api/games/flags` |
| `/api/hub/admin/flags`, `.../` | `.../api/admin/flags` |
| `/api/hub/submit-game`, `.../` | `.../api/submit-game` |
| `/api/hub/:path*` | `.../api/:path*` |
| `/api/mp/:path*` | `polytrack.sawyerbobk563.workers.dev/api/mp/:path*` |
| `/api/g/sl`, `/api/g/sl/:path*` | `slope.benlaunches.icu` |
| `/api/g/sls`, `/api/g/sls/:path*` | `super.benlaunches.icu` |
| `/api/g/bl`, `/api/g/bl/:path*` | `bitlife.benlaunches.icu` |

Add three catch-all functions and delete those rewrites:

- `api/hub/[...path].js` — forwards to `${config.hub.apiBase}/api/<path>` , preserving method,
  body, `authorization`, `x-admin-password`, `x-vercel-admin-verified`, `x-hub-internal-key`
  headers, and streaming the response back. The existing alias rewrites are only path shortening
  (`/api/hub/admin/bugs` → `/api/admin/bugs`), so the catch-all covers them unchanged. Watch the
  `/api/hub/chat/images/:id` route: `src/lib/hubApi.ts` already treats `/api/hub/...` and
  `/api/...` as the same path, so keep that regex intact.
- `api/mp/[...path].js` — forwards to `${config.media.gameOrigin}/api/mp/<path>`.
- `api/g/[...path].js` — maps the first segment through `config.mirrors`, forwarding the rest.

These must stream (Web `fetch` + returning the `Response` body, not buffering) so multi-megabyte
Unity builds still work, and must send `Cache-Control` through unchanged.

Keep every rewrite that does not point at a Cloudflare host (`/api/proxy/*` to the CDNs,
ads, `unpkg.com`, `gstatic`, etc.) exactly as they are.

## Step 4 — Replace every hardcoded endpoint (verified, current HEAD `484bbfd`)

| File | Line | Today | Replace with |
| --- | --- | --- | --- |
| `worker.js` | 3 | `HUB_ORIGIN = "https://polytrack-hub-api.sawyerbobk563.workers.dev"` | `config.hub.apiBase` |
| `worker.js` | 24–27 | `GAME_ORIGINS.sl/sls/bl` | `config.mirrors.*` |
| `worker.js` | 58–60 | `VERIFICATION_HOSTS` | `config.ads.verification` |
| `api/flags.js` | 1 | `WORKER_ORIGIN` | `require("./_config").hubApiBase` |
| `api/editor-picks.js` | 6 | same | same |
| `api/submissions.js` | 1 | same | same |
| `api/subscribe.js` | 1 | same | same |
| `src/lib/hubApi.ts` | 5 | `WORKER_ORIGIN` fallback | `instanceConfig.hub.apiBase` |
| `src/lib/checkoutApi.ts` | 2 | same | same |
| `src/lib/chatImageUrl.test.ts` | 5 | test constant | import from config so the test cannot drift |
| `src/components/GameCoverArt.tsx` | 36 | `PUBLIC_GAME_ORIGIN` | `instanceConfig.media.gameOrigin` |
| `src/lib/autoHiddenGames.ts` | 15 | `AUTO_HIDDEN_BASE = "https://poly2.benlaunches.icu"` | `instanceConfig.site.canonicalUrl` |
| `src/lib/adAccounts.ts` | 6 | `MATHCLASS_HOST = "games.mathclass.uk"` | derived from `config.ads.verification` keys |
| `src/components/GameCatalog.tsx` | 636 | hardcoded `.benlaunches.icu` suffix test | derive the host from `canonicalUrl` |
| `src/components/GameCatalog.tsx` | 2779, 2789 | `watch.` / `chat.` links | `networkLink("watch")`, `networkLink("chat")` |
| `src/App.tsx` | 1022–1024 | watch / games / chat links | `networkLink(...)` |
| `src/App.tsx`, `SettingsModal.tsx`, `BugReportModal.tsx` | mailto links | `games@mathclass.uk` | `instanceConfig.site.supportEmail` |
| `src/components/SettingsModal.tsx` | 99–102 | health-check host list | keep the list, but build the first two entries from config |
| `scripts/check-games.mjs` | 34 | `https://games.mathclass.uk` default | `config.network.games` |
| `wrangler.jsonc` | vars | `TURNSTILE_ALLOWED_HOSTNAMES`, `TURNSTILE_SITE_KEY` | leave the file valid, but document that a fork changes these two lines (Wrangler cannot read the JSON at deploy time; say so in a comment). |

`catalog.json` and `api/_catalog.json` contain absolute URLs (`https://videos.mathclass.uk`,
`https://chat.mathclass.uk`, `https://hexgl.poly2.benlaunches.icu`, `https://cutthe.benlaunches.icu`,
`https://ducklings.io`, …). Do **not** rewrite the JSON by hand. Add
`scripts/apply-instance-links.mjs`, run it from `npm run build` after `export-catalog.mjs`, and let
it rewrite entries whose host matches a `network`/`mirrors` default to the configured value. Data
files that nothing maps are left untouched.

## Step 5 — Stop the drift coming back

Add `scripts/check-instance-config.mjs`, called by `npm test`:

- fails if any of these appear outside `site.config.json`: `sawyerbobk563`, `mathclass.uk`,
  `benlaunches.icu`, unless the line is a comment or in an allowlist whose entries each carry a
  reason (e.g. `cf/polytrack-hub-worker.js` legitimately names its own origins);
- fails if `site.config.json` is missing a section the loaders use;
- prints, at build time, one warning line when the config still equals the upstream defaults:
  `site.config.json still points at the upstream endpoints — edit it to run your own`.

## Step 6 — README

Add a short `## Fork and deploy` section above `## Quick start`: fork → connect the repo in Vercel
or Cloudflare → the site runs on my endpoints by default → to run your own, edit
`site.config.json` (one file), then optionally deploy your own hub with `cf/polytrack-hub-worker.js`.
State plainly that the default sends chat messages to the upstream operator's backend, and that a
fork should switch before inviting users.

## Step 7 — Verify before committing

```bash
npm ci
npm run build
npm test
node scripts/check-instance-config.mjs
npx wrangler deploy --dry-run --outdir /tmp/cf-dry     # proves the Worker bundles the JSON
grep -rn "sawyerbobk563" --include="*.ts" --include="*.tsx" --include="*.js" \
  --include="*.json" --exclude-dir=node_modules --exclude-dir=dist . | grep -v site.config.json
```

Then, with the dev server up, confirm all four paths still work end to end — chat send, chat
image load, a `/api/mp/` game, and an `/api/g/sl/` mirror game — and that swapping
`hub.apiBase` to a bogus host and rebuilding produces a visible failure rather than a silent
fallback to my worker. Keep the diff to the endpoints; do not restyle or refactor anything else.

## Step 8 — Commit

Branch `main`, message along the lines of *"Move every Cloudflare endpoint into one fork-editable site.config.json"*,
with a body naming the rewrite removal and the CORS reasoning. Push. Nothing else in the repo
should change behaviour when the defaults are untouched — say so in the report, with the test
and dry-run output you actually saw.
