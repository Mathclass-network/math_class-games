# math_class Network
bug report: https://forms.gle/mwMz7hApSVHR9zPJ6

Watch any movie or show free and unblocked here: [math_class-streaming](https://github.com/NOTAM-bobk/math_class-streaming).

- **YouTube Proxy:** Watch YouTube videos (link not yet built)
- **Chat:** Chat with anyone, anywhere, and create your own groups (link not yet built)
- **More coming soon**

# Math Class

<div align="center">
  <img src="images/app-icon-512.png" alt="Math Class app icon" width="160">

  **A classroom-friendly browser game hub for quick, easy play.**

  [![Live site](https://img.shields.io/badge/Live-Site-2563eb?style=for-the-badge)](https://games.mathclass.uk)
  [![Version](https://img.shields.io/badge/Version-v1.7.6-7c3aed?style=for-the-badge)](src/lib/changelog.ts)
  [![License](https://img.shields.io/badge/License-MIT-16a34a?style=for-the-badge)](LICENSE)
</div>

Math Class brings hundreds of browser games and PolyTrack builds together in one organized, customizable hub. It includes search and filters, favourites, play stats, offline support, tab disguises, panic controls, and a password-protected admin panel.

<div align="center">
  <table>
    <tr>
      <td><img src="covers/cdn-minecraft.webp" alt="Minecraft" width="180"></td>
      <td><img src="covers/cdn-among-us.webp" alt="Among Us" width="180"></td>
      <td><img src="covers/cdn-roblox.webp" alt="Roblox" width="180"></td>
    </tr>
    <tr>
      <td><img src="covers/cdn-shell-shockers.webp" alt="Shell Shockers" width="180"></td>
      <td><img src="covers/cdn-slitherio.webp" alt="Slither.io" width="180"></td>
      <td><img src="covers/game-block-blast.jpg" alt="Block Blast" width="180"></td>
    </tr>
  </table>
</div>

## Highlights

| | |
| --- | --- |
| **Game catalog** | Search, category filters, Editor's Picks, verified games, bug flags, and sorting. |
| **Flexible layouts** | Switch between compact row cards and an artwork-first cover mosaic. |
| **Your device, your data** | Favourites and recently played games remain on the current device. |
| **Detailed stats** | Track session time, launches, games played, and most-played titles locally. |
| **Privacy controls** | Set a tab cloak, panic redirect, Site Lock password, and blocked-search behavior. |
| **Offline ready** | Download the hub and selected games for cache-first play during a schedule. |
| **Built-in moderation** | Report bugs through a password-protected admin dashboard. |

## Live mirrors

| Mirror | Notes |
| --- | --- |
| [games.mathclass.uk](https://games.mathclass.uk) | Primary mirror |
| [poly2.benlaunches.icu](https://poly2.benlaunches.icu) | Original mirror |
| [polytrack.sawyerbobk563.deno.net](https://polytrack.sawyerbobk563.deno.net) | May lag behind updates |
| [polytrack.sawyerbobk563.workers.dev](https://polytrack.sawyerbobk563.workers.dev) | Cloudflare mirror |
| [basket-random-1df0d.containers.snapdeploy.app](https://basket-random-1df0d.containers.snapdeploy.app) | May take a minute to start |
| [vh-prod-math-class-main-6f638f-09230ec8.livemy.site](https://vh-prod-math-class-main-6f638f-09230ec8.livemy.site) | May lag behind updates |

## Quick start

**Requirements:** Node.js 18+ and npm.

```bash
npm install
npm run build
```

## Deploy your own

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FNOTAM-bobk%2Fmath_class"><img src="https://vercel.com/button" alt="Deploy with Vercel"></a>
  <a href="https://deploy.workers.cloudflare.com/?url=github.com/NOTAM-bobk/math_class"><img src="https://deploy.workers.cloudflare.com/button" alt="Deploy to Cloudflare"></a>
  <a href="https://app.netlify.com/start/deploy?repository=https://github.com/NOTAM-bobk/math_class"><img src="https://www.netlify.com/img/deploy/button.svg" alt="Deploy to Netlify"></a>
  <a href="https://render.com/deploy?repo=https://github.com/NOTAM-bobk/math_class"><img src="https://render.com/images/deploy-to-render-button.svg" alt="Deploy to Render"></a>
</p>

Each button creates a fresh copy in your account and deploys from `main`. Vercel and Cloudflare run the full application and API. Netlify and Render serve the static front end and proxy `/api/*` to the primary Cloudflare deployment at `games.mathclass.uk`, so chat, game and hub routes work through the same backend; GIF search is available when that deployment has `VERCEL_ORIGIN`.

The `*.workers.dev` aliases only expose the game and version routes; the full API is on `games.mathclass.uk`. Vercel rewrites `/api/mp/*` to the game Worker and lets `/api/hub/*` go to the hub Worker, so it does not depend on that alias.

| Host | What you get | After the first deploy |
| --- | --- | --- |
| **Vercel** | Full app: `api/` functions and `vercel.json` rewrites. | Add `GIPHY_API_KEY` to enable GIF search. `games/` stays in `.vercelignore` for Vercel's size limit, so Cloudflare serves the self-hosted builds. |
| **Cloudflare Workers** | Full app: `worker.js`, `worker-api.js` and every static file through `wrangler.jsonc`. | Set the Worker secrets listed under [Environment variables](#environment-variables). The button uses Workers Builds. |
| **Netlify** | Static front end with `netlify.toml`; `/api/*` is proxied to `games.mathclass.uk`. | No build secrets. Chat, games and hub routes work; set `VERCEL_ORIGIN` on the deployment for GIF search and `ADMIN_PASSWORD` for admin. |
| **Render** | Static front end with `render.yaml`; `/api/*` is proxied to `games.mathclass.uk`. | Same scope as Netlify. |

The repo is self-contained: every game cover lives in `covers/`, the catalog is committed as `catalog.json`, and no image API or screenshot service is needed at runtime. A fork deploys as-is.

```bash
git clone https://github.com/<you>/math_class.git
cd math_class
npm ci
npm run build
```

- **Cloudflare (complete copy):** `npx wrangler deploy`. The Worker serves the repo's static assets, including `games/`, `0.5.0/` and `covers/`; set `ADMIN_PASSWORD` and, if you also run Vercel, `VERCEL_ORIGIN` as Worker secrets (`npx wrangler secret put …`). See [what the Cloudflare Worker does](#what-the-cloudflare-worker-does).
- **Vercel:** import the fork with the committed `vercel.json`. Covers, icons, lazy chunks and PolyTrack ship with the deployment; the large `games/` folder stays in `.vercelignore` to fit Vercel's deployment size limit, so Cloudflare serves that part of the catalogue.
- **Netlify / Render (static front end):** the committed `netlify.toml` or `render.yaml` sets the build command, publish directory, SPA fallback and `/api/*` proxy. Use a Node 18+ build image; no extra build flags are needed. The proxy points at `https://games.mathclass.uk`; change that host in the config file if you deploy your own backend.

To add artwork for a new game, drop a 512px `covers/<game-id>.webp` or run `npm run build:covers` for feed games. `npm run build:cover-art` fills any gaps from the imported games' own art, and `npm run build:cover-meta` rebuilds the responsive renditions and `covers/meta.json`. The catalog build then marks every game with a local cover. A locally drawn cover is the last resort, so a card never falls back to an external screenshot service.

## Environment variables

Only four runtime keys are used, and none are needed to build or browse the catalogue. There are no client-side secrets: the hub Worker owns the D1 database, and all game metadata is committed or deployed with the static files.

| Key | Where it goes | Required? | What it does |
| --- | --- | --- | --- |
| `GIPHY_API_KEY` | Vercel project → Settings → Environment Variables, or `.env` locally | Optional | Server-side GIPHY key for `/api/media/gifs` and `/api/media/gif`. Without it, GIF search returns `503` and the chat picker falls back. |
| `ADMIN_PASSWORD` | Cloudflare site Worker and the `polytrack-hub-api` Worker (same value) | Required for admin | Gates `/api/admin`, bug reports, badge changes and the hub admin routes. Without it, those routes return `503`. A Vercel-only deployment still needs it on the hub Worker. |
| `VERCEL_ORIGIN` | Cloudflare site Worker secret (full URL, no trailing slash) | Optional | Lets the Cloudflare Worker forward `/api/gifs`, `/api/media/gifs`, `/api/media/gif` and `/api/media/ftg` to the Vercel deployment that owns the GIPHY integration. Without it, those routes return `503` and the app uses its fallbacks. |
| `HUB_INTERNAL_KEY` | Cloudflare site Worker and the hub Worker (same value) | Optional | Lets the site Worker tell the hub that an admin request was already checked, so the hub does not re-check the password. |

```bash
# Cloudflare site Worker (worker.js)
npx wrangler secret put ADMIN_PASSWORD
npx wrangler secret put VERCEL_ORIGIN       # optional
npx wrangler secret put HUB_INTERNAL_KEY    # optional

# Hub Worker: Cloudflare dashboard → polytrack-hub-api → Settings → Variables and Secrets
# ADMIN_PASSWORD   = same value as the site Worker
# HUB_INTERNAL_KEY = same value as the site Worker (optional)
```

For Vercel, set `GIPHY_API_KEY` in the project's environment variables. It is read only by `api/media/[type].js` and never reaches the browser; `ADMIN_PASSWORD`, `VERCEL_ORIGIN` and `HUB_INTERNAL_KEY` are Worker secrets, not `VITE_*` variables.

Build scripts also accept optional, build-only variables such as `COVER_SCREENSHOT_ORIGIN`, `CHECK_BASE`, `GM_START`, `GM_PAGES`, `GM_REFRESH` and `FTG_REFRESH`; none are needed for a normal deploy.

## What the Cloudflare Worker does

`wrangler.jsonc` deploys `worker.js` as the `mathclassgames` Worker, with the repository root as its static asset directory and `run_worker_first: true`. The Worker runs before the assets, handles HTML and API requests, then hands files back to the `ASSETS` binding. It is a full deployment, not a static mirror.

- **Static hosting:** serves `index.html`, the client bundle, covers, games and every other asset, including the SPA fallback for `/games`, `/game/*`, `/bug` and `/settings`.
- **Per-domain HTML:** for the hostnames in `VERIFICATION_HOSTS`, rewrites the HTML response so BidVertiser sees only that domain's verification comment. The response is `no-store` because it depends on the hostname.
- **Hub proxy:** forwards `/api/hub/*` to the D1-backed hub Worker at `https://polytrack-hub-api.sawyerbobk563.workers.dev`. That separate Worker owns chat, presence, page views, play counts, game clicks, bug reports, newsletter signups, game flags and the temporary checkout tables.
- **Site APIs:** handles `/api/admin`, `/api/avatar`, `/api/flags`, `/api/submissions` and `/api/bidvertiser`. It forwards `/api/gifs`, `/api/media/gifs`, `/api/media/gif` and `/api/media/ftg` to `VERCEL_ORIGIN` when that secret is set.
- **Game proxies:** forwards `/api/mp/*` to `games.mathpapers.org`, `/api/g/*` to the configured external game hosts, `/api/proxy/*` to the listed CDNs, and `/api/cover` to the screenshot service. Vercel rewrites `/api/mp/*` to the Cloudflare game Worker at `https://polytrack.sawyerbobk563.workers.dev`, so the largest game traffic path does not run a Vercel Function and is cached at the edge.
- **Unknown APIs:** returns JSON `404` for an unknown `/api/*` path instead of `index.html`, so API clients never receive HTML.
- **Bindings:** only `ASSETS`. It does not own a database; the hub Worker's D1 database (`polytrack-hub-db`) is separate. `ADMIN_PASSWORD`, `VERCEL_ORIGIN` and `HUB_INTERNAL_KEY` are Worker secrets.

| Route | Served by |
| --- | --- |
| `/api/hub/*` | the D1 hub Worker (`polytrack-hub-api`) |
| `/api/admin` | bug reports and badge changes, gated by `ADMIN_PASSWORD` |
| `/api/avatar` | DiceBear proxy with an offline SVG fallback |
| `/api/gifs`, `/api/media/gifs` | forwarded to `VERCEL_ORIGIN`, which owns the GIPHY key |
| `/emojis.json` | the chat picker's emoji list, a static file built with `npm run build:emojis` |
| `/api/bidvertiser` | served by `worker-api.js` on the Worker itself, so in-page ad requests stay same-origin and do not need `VERCEL_ORIGIN` |
| `/api/media/gif`, `/api/media/ftg` | forwarded to `VERCEL_ORIGIN`: GIPHY pictures and sandboxed FreeToGame game pages, so blocked media and publisher hosts still load |
| `/api/cover`, `/api/version`, `/api/mp/*`, `/api/proxy/og*` | `worker.js` |

Deploy or update it with:

```bash
npx wrangler deploy
npx wrangler secret put ADMIN_PASSWORD
```

The hub Worker source is `cf/polytrack-hub-worker.js` and its D1 binding manifest is `cf/polytrack-hub.manifest.json`. The browser calls the hardcoded hub URL directly for chat, presence, play counts, game clicks and bug reports, with `/api/hub` as a fallback. The hub source allows every origin; redeploy that Worker after changing it so direct calls work on a custom domain.

The site no longer has a bot challenge. Turnstile is gone from the browser, the Vercel functions and the Worker; chat sends are limited in the browser with localStorage, bug posts still use the Worker's per-IP limit, and no Turnstile env vars are needed on either host.

## Improvement plan: retention, quality, satisfaction, ad revenue

Taken from the live `poly2.benlaunches.icu` mirror on 2026-12-02 — 58 listed games, four "coming soon" cards, and the home-page chat log — read against the routes above. Ordered by impact per hour of work.

### 1. Play games in-page instead of in a new tab

Every card opens the game in a new tab today. That means one pageview per visit, no ad impression while someone is actually playing, and a visitor lost completely if the game turns out to be dead. This is the highest-leverage change on the list.

- [ ] Add `/play/<slug>` that frames the game (`<iframe sandbox="allow-scripts allow-same-origin allow-pointer-lock">`) with title, controls note and tags, plus an "open in new tab / fullscreen" escape hatch for games that break when framed.
- [ ] Keep the direct `games/*.html` URLs working — mirrors and shared links depend on them.
- [ ] Track `play_start` separately from `play_click`, so the catalogue can tell "opened" from "actually played".
- [ ] Do the same for the subdomain-hosted titles (BitLife, Slope, Cut the Rope, Monster Truck, HexGL). Check frame and proxy headers per host before assuming they will embed.

### 2. Make the ✅ Verified badge mean something

The chat reports several dead games. In this category a kid who hits two broken games assumes the whole site is dead and does not come back.

- [ ] Nightly job (GitHub Action + Playwright) that loads each game at 1366×768, 1920×1080 and 390×844, clicks the start control, and asserts that something rendered.
- [ ] On failure, clear the verified badge and drop the game from "Most played". Write the result through the Worker's own flag routes (`/api/games/flags`, `/api/hub/admin/flags`); this site no longer reads them, so badges stay device-local until a shared read comes back.
- [ ] Re-check these first, reported by users: Retro Bowl (start button clipped), Basket Random, BitLife, Tiny Fishing (blocked), Flappy Bird, Slope, Moto X3M (keyboard stops working after switching tabs).
- [ ] Attach the last check result to bug reports, so a report arrives with a verdict already on it.

### 3. Discovery and social proof

- [ ] Public play counts currently read 22, 15, 4, 2, blank. That is negative social proof — hide counts under ~50, or replace them with "played today" or a rating.
- [ ] Sorting is "Most played" first, so a handful of games take nearly all the traffic and the other fifty are dead weight. Add a Game of the Day, three daily picks, and a random button.
- [ ] Per-game best score — local first, then the D1 hub worker. The cheapest reason for anyone to come back tomorrow.
- [ ] Resolve or date the four "coming soon" cards. An undated promise reads as an abandoned project.

### 4. Favourites that survive a cleared cache

Favourites are device-local (`localStorage`) today, and this audience moves between a school Chromebook and a phone.

- [ ] A 6-character sync code held in the hub worker — no email, no password, school-safe.
- [ ] Export/import favourites as a URL or a small file as the fallback.

### 5. Treat the chat as the retention feature

It is the only genuinely alive part of the site, and it is already where bug reports and game requests arrive.

- [ ] Per-game rooms, plus "N playing now" on the card (presence via the hub worker).
- [ ] Public "you asked, it's live" replies on requests — the Worker's own `/api/hub/submit-game` route still stores requests, though this site no longer has a submit form.
- [ ] Show the most recently fixed bug on the home page. It is visible proof the site is maintained.

### 6. Harden the panic and cloak path

- [ ] Panic must fire while focus is inside a game frame — that is the same root cause as the Moto X3M keyboard bug.
- [ ] Remember the disguise per tab, and make it reachable from every page, not just Settings.
- [ ] One key, no modifier.

### 7. Ad revenue

- [ ] Impressions per session is the real lever. Item 1 is worth more than any new ad unit.
- [ ] One slot above and one below the frame on `/play/*`, one on the home page. No interstitial before a game loads; if used at all, on exit only.
- [ ] Sell the existing "Ad space" box directly. A short media kit with sessions, countries and age band will beat a network CPM here, because school networks run ad blockers and most networks either reject or underpay unblocked-game traffic.
- [ ] Read the terms of the `bidvertiser` route (and any replacement) before scaling it. Network policy on this content category is the usual cause of a sudden, total revenue loss.

### Risk worth naming

Several listed titles are commercial — Nitrome's Bad Ice-Cream, Bloons TD4, Retro Bowl, the Henry Stickmin series, Papa's Pizzeria. Hosting them without a licence is the one issue that can end the project outright (takedown, host suspension, or ad account ban), and the "Education" framing does not change that. A smaller catalogue of licensed or original games is the durable version of this site.
