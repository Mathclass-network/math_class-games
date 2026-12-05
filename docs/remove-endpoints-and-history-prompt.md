# Prompt: remove five Vercel functions, then shrink git history but keep every commit

Hand this whole file to a coding agent (Code mode) with write access to
`NOTAM-bobk/math_class`. Push to `main` when the checks pass.

Repo state this was written against: `main` at `543954d` (615 commits, ~549 MiB pack,
~402.7 MB of files at HEAD). Re-check line numbers before editing; they are accurate
at that commit.

---

## Part 0 — What "done" means

1. Five Vercel serverless functions are gone, along with every client call, rewrite
   and doc reference that pointed at them:
   - game flags (`api/flags.js`)
   - submit a game (`api/submissions.js`)
   - uptime (`api/uptime.js`)
   - newsletter signup (the newsletter half of `api/subscribe.js`)
   - share by email (`api/share-email.js`)
2. Turnstile keeps working — it is the *other* half of `api/subscribe.js` and is
   required for chat posting and the bot gate. It moves to `api/turnstile.js`.
3. Function count drops from 9 to 5: `bidvertiser.js`, `editor-picks.js`,
   `emojis.js`, `media/[type].js`, `turnstile.js`. (Hobby plan allows 12, so this
   is headroom, not a fix for a limit.)
4. `npm run build` and `npm test` pass, and nothing in `src/` or `api/` still
   references a removed endpoint.
5. Git history is rewritten so a full clone of `main` is ~302 MiB instead of
   ~549 MiB, **with all 615 commits, messages, authors, dates and code diffs intact**.
6. Both changes are pushed to `main` (the history rewrite is a force-push; see
   Part 2, it is the only destructive step).

Do not touch: `worker.js`, `worker-api.js`, `cf/**`, `vercel.json` rewrites that are
not listed here, the game assets under `games/` and `covers/`, and the remaining
functions (`editor-picks`, `media`, `emojis`, `bidvertiser`). The Cloudflare worker
keeps its own `/api/hub/submit-game` and flag routes — they are not part of this task
and nothing calls them from this site afterwards.

---

## Part 1 — Remove the five features

Work top to bottom; each block is self-contained.

### 1. Game flags

Server side:

- Delete `api/flags.js`.

Client side:

- `src/lib/hubApi.ts`
  - Delete `GameFlagsData` interface (lines ~115-120).
  - Delete `readNotMobileFlags()` (~64-66) and `readBlockedFlags()` (~68-70).
  - Delete `loadGameFlags()` and its doc comment (~363-407).
  - Delete the now-unused imports `loadNotMobileGameIds` and `loadBlockedGameIds`
    (lines 1-2) — they are used only by those two helpers. Confirm with a grep
    before deleting; if something else in the file uses them, keep the import.
- `src/components/GameCatalog.tsx`
  - Remove `loadGameFlags` from the `@/lib/hubApi` import (line 8); keep
    `loadGameStats`, `recordGameClick`, `GameStats`.
  - Delete the whole "Fetch flags from Cloudflare backend" `React.useEffect`
    (lines ~1617-1638).
  - Leave the local badge plumbing alone: `src/lib/verifiedGames.ts`,
    `buggyGames.ts`, `notMobileGames.ts`, `blockedGames.ts`, their
    `save*`/`load*`/`on*Change` calls, the badge UI, and the filter menu all stay.
    Badges simply stop syncing from the worker and live per-device from now on.
- `src/lib/gamePacks.ts` line ~109: `detectOffline()` uses
  `fetch("/api/flags", { method: "HEAD" })` as a connectivity probe. Point it at a
  same-origin URL that still exists, e.g. `/version.json` (present at the repo root,
  served through the `/api/version` rewrite). Behaviour must stay: any response means
  online, a thrown fetch means offline.

Config:

- `vercel.json`: delete the rewrites
  - `/api/games/flags` and `/api/games/flags/` (lines ~348-353)
  - `/api/hub/games/flags` and `/api/hub/games/flags/` (lines ~396-401)
  - `/api/hub/admin/flags` and `/api/hub/admin/flags/` (lines ~404-409)

### 2. Submit a game

- Delete `api/submissions.js`.
- Delete `src/components/GameSubmitModal.tsx` (only `src/App.tsx` imports it).
- `src/App.tsx`
  - Delete `import { GameSubmitModal } from "./components/GameSubmitModal";` (line 16).
  - Delete the `submitModalOpen` state (line 214).
  - Delete the three entry points: the mobile-nav item `{ id: "submit", label: "Submit a game", … }` (~lines 920-928), the header-menu button (~lines 1225-1236), and the footer button (~lines 1461-1470).
  - Delete the `<GameSubmitModal … />` render (~lines 1544-1552).
  - Drop the `Send` icon from the `lucide-react` import if nothing else in `App.tsx`
    uses it (grep first).
  - Leave "Report a bug" (`openBugReport`) untouched.
- `src/lib/hubApi.ts`: delete `GameSubmissionInput` (~319-327) and
  `submitGameRequest()` (~331-362).
- `vercel.json`: delete the rewrites `/api/hub/submit-game` and
  `/api/hub/submit-game/` (lines ~412-417).

### 3. Uptime

- Delete `api/uptime.js`.
- Delete `src/components/UptimeMonitor.tsx` (only `ChangelogModal` imports it).
- `src/components/ChangelogModal.tsx`: remove the import (line 7) and the
  `<UptimeMonitor />` element (line 160). Keep the update banner, the GitHub activity
  grid and the release-history list — the modal must still open and scroll.
- No `vercel.json` rewrite exists for `/api/uptime`; nothing to delete there.

### 4. Newsletter signup (keep Turnstile)

`api/subscribe.js` currently does two unrelated jobs behind a `?mode=` query:
`handleSubscribe()` proxies to the worker's `/api/newsletter/subscribe`, and
`handleTurnstile()` serves the site key (GET) and verifies tokens (POST). Only the
newsletter half goes away.

- Create `api/turnstile.js` containing `handleTurnstile` (unchanged behaviour:
  `GET` returns `{ siteKey }` from `TURNSTILE_SITE_KEY`, `POST` verifies the token
  against `https://challenges.cloudflare.com/turnstile/v0/siteverify` with the
  hostname/action checks already in the file) plus the rate-limit map and
  `clientIp`/`isThrottled` helpers it uses. Export it as
  `module.exports = async function handler(req, res) { return handleTurnstile(req, res); }`.
  Drop `WORKER_ORIGIN`, `handleSubscribe`, the newsletter fetch and the `mode`
  dispatcher.
- Delete `api/subscribe.js`.
- `vercel.json`: delete the `/api/turnstile` and `/api/turnstile/` rewrites
  (lines ~420-425) — `/api/turnstile` is now a real function and must not be
  rewritten.
- Nothing in `src/` calls the newsletter endpoint (verified), so there is no client
  code to change. `src/lib/turnstile.ts` and `src/components/BotChallengeGate.tsx`
  keep working unchanged against `/api/turnstile`.
- Deployment note for the README: `TURNSTILE_SITE_KEY` is still required; any
  newsletter env vars / worker route are no longer used by this site.

### 5. Share by email

- Delete `api/share-email.js`. Nothing in `src/` references it any more (grep for
  `share-email`, `shareEmail`, `emailjs` to confirm) and there is no rewrite.
- Deployment note: `EMAILJS_SERVICE_ID`, `EMAILJS_TEMPLATE_ID`, `EMAILJS_PUBLIC_KEY`
  and `EMAILJS_PRIVATE_KEY` are now unused and can be removed from Vercel.

### 6. Docs

- `README.md` lines ~82-87 and ~143 and any env-var table: remove the flags,
  submissions, newsletter, uptime and share-email rows; state that `/api/turnstile`
  is its own function. Keep the `editor-picks`, `media`/`gifs`, `emojis` and
  `bidvertiser` rows.
- `docs/fork-endpoints-prompt.md`: it lists `api/flags.js` and the
  `submit-game` rewrites as things a fork must repoint. Update those lines so the
  doc matches the repo. Do not rewrite the rest of that document.

---

## Part 2 — Shrink git history, keep all 615 commits

Measured on a clean clone of `main` (`543954d`):

| Variant | Bare clone size | Commits |
|---|---|---|
| Untouched | 549 MiB | 615 |
| Repack only (`--window=50`) | 440 MiB | 615 |
| Prune old blob versions > 1 MB | 402 MiB | 615 |
| **Prune old blob versions > 50 KB** | **302 MiB** | **615** |

The 302 MiB figure is the recommended target and is already validated end to end:
`HEAD` tree hash unchanged (`3a074224601691036895d5286608c0c605d3c23f`), HEAD file
byte total unchanged (402,713,986), oldest commit still `Initial commit`, an
arbitrary old commit still lists 320 files with readable source.

What it does: every blob that is *not* in the current `HEAD` and is larger than
50 KB is replaced by a one-line placeholder. Commit objects, trees for small files,
messages, authors and dates are untouched, so history still reads normally; only
outdated copies of big binaries (game builds, cover images, old `dist/` bundles)
turn into a placeholder line. The current version of every file stays byte-identical.

### Procedure (do it in `/tmp`, on a bare clone, not in the working tree)

```bash
# 1. Fresh bare clone of the repo as it will be after Part 1 is pushed.
cd /tmp && rm -rf mc-bare mc-new
git clone --bare https://github.com/NOTAM-bobk/math_class mc-bare
cd mc-bare && git rev-parse HEAD && git rev-list HEAD --count   # note these two values

# 2. Blobs that exist at HEAD — these are never touched.
git ls-tree -r HEAD | awk '{print $3}' > /tmp/keeps.txt
wc -l /tmp/keeps.txt    # ~4073

# 3. /tmp/prune.py
cat > /tmp/prune.py <<'PY'
import sys, hashlib
KEEP = set(open('/tmp/keeps.txt').read().split())
REPL = b"[history-compacted: an old version of this large asset was removed to shrink the repo; the current version is intact]\n"
inp, out = sys.stdin.buffer, sys.stdout.buffer
replaced = kept = 0
while True:
    line = inp.readline()
    if not line:
        break
    if line.startswith(b'data '):
        n = int(line[5:].strip())
        if n > 50_000:
            data = inp.read(n)
            oid = hashlib.sha1(b'blob %d\0' % n + data).hexdigest()
            if oid in KEEP:
                kept += 1
                out.write(line); out.write(data)
                continue
            replaced += 1
            out.write(b'data %d\n' % len(REPL)); out.write(REPL)
            continue
        out.write(line); out.write(inp.read(n))
        continue
    out.write(line)
out.flush()
sys.stderr.write("replaced %d, kept %d\n" % (replaced, kept))
PY

# 4. Rebuild every ref through the filter.
git init -q --bare /tmp/mc-new
git fast-export --all --signed-tags=strip 2>/dev/null \
  | python3 /tmp/prune.py 2>/tmp/prune.err \
  | git -C /tmp/mc-new fast-import --force --quiet
cat /tmp/prune.err      # expect ~2032 replaced, ~289 kept

# 5. Repack tightly.
git -C /tmp/mc-new repack -adf -q --window=50 --depth=100
git -C /tmp/mc-new count-objects -vH | grep size-pack    # expect ~302 MiB
```

`fast-export | fast-import` preserves every commit and every ref (branches and
tags); it does **not** renumber commits, it rewrites their IDs because their trees
changed. `git fast-export` emits `data <n>` payloads immediately followed by the
next command with no trailing newline — the script above respects that; do not add
newlines after payloads or `fast-import` fails with `Unsupported command:`.

### Verify before pushing (all four must pass)

```bash
cd /tmp/mc-new
git rev-list main --count                       # same as step 1 (615)
git rev-parse main^{tree}                       # must equal the original HEAD tree
git ls-tree -r -l main | awk '{s+=$4} END {print s}'   # 402713986, same as before
c=$(git log --format=%H main | sed -n 300p); git ls-tree -r --name-only $c | wc -l
git show $c:README.md | head -3                 # old code still readable
```

Also confirm a big game file mid-history now reports a ~117-byte blob while
`main:games/tunnel-rush.html` is still 17,360,925 bytes.

### Push (destructive — do this once, after Part 1 is merged)

```bash
cd /tmp && rm -rf mc-push && git clone https://github.com/NOTAM-bobk/math_class mc-push
cd mc-push
git remote add rewritten /tmp/mc-new
git fetch rewritten '+refs/heads/*:refs/remotes/rewritten/*' --force
# main is the branch that matters; push it first and confirm the site still deploys.
git push origin rewritten/main:main --force
```

Other stale branches (`copilot/*`, `fix/*`, `freebuff/*`) keep the old blobs alive on
GitHub and a clone can still pull them. Either rewrite them too (re-point each branch
to its rewritten counterpart from `refs/remotes/rewritten/*` and force-push), or
simply delete the ones nobody needs with `git push origin --delete <branch>` — a
rewritten orphan branch is usually worse than no branch.

### Caveats to state when reporting

- Every commit ID changes. Anyone with a clone or fork must re-clone; PRs open
  against old SHAs will not apply.
- Old commits still list their files, but an outdated copy of a large asset is a
  placeholder line instead of the real file. Current `main` is unaffected.
- GitHub may keep the old objects server-side for a while even after the force-push,
  so a fresh `git clone --bare` plus `git count-objects -vH` is the real measurement;
  if it is still large, the stale refs above are the cause, not the rewrite.
- A gentler run (`n > 1_000_000` instead of `50_000`) keeps more old binaries and
  lands at ~402 MiB; the 50 KB threshold is what gets to ~302 MiB.

---

## Part 3 — Checks, then push

Run from a normal working clone of `main`:

```bash
npm ci
npm run build            # css + catalog + offline packs + client bundle
npm test
```

Then verify by hand:

```bash
ls api api/media                       # exactly 5 functions, no flags/submissions/uptime/subscribe/share-email
grep -rn --include=*.ts --include=*.tsx -e "api/flags" -e "submit-game" -e "api/submissions" -e "api/uptime" -e "share-email" src api
grep -n "api/flags\|submit-game\|api/submissions\|api/uptime\|api/subscribe\|share-email" vercel.json
```

Both greps must return nothing.

Smoke test in the browser (dev server, one pass):

- Catalogue loads, badges/filters still render from local storage, no console errors.
- Chat: Turnstile widget still renders and sending a message still verifies
  (`GET /api/turnstile` returns a `siteKey`, `POST` returns `verified: true`).
- Settings → Change log opens, no uptime timeline, release history still there.
- No "Submit a game" entry in the mobile nav, header menu or footer.
- A broken-image game still gets flagged locally (the badge toggles still work).

Commit as one change for Part 1 (feature removal) and report the rewrite separately:

```
Remove the flags, submit-a-game, uptime, newsletter and share-by-email endpoints

The Turnstile half of api/subscribe.js moves to api/turnstile.js so chat
verification keeps working; everything else was unused or superseded.
```

Push to `main`. Only then run Part 2, force-push, and report the before/after
`size-pack` numbers plus the verified commit count and tree hash.
