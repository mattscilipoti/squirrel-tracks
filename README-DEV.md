# Squirrel Tracks - Development

The app is `web-frontend/`: plain HTML/CSS/JS with no build step and no server of its own. Data
lives in the browser and can sync through a private GitHub repository. See
[ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together and [CLAUDE.md](CLAUDE.md) for the
command list.

## Setup

The devcontainer installs everything (Ruby only for the static server, Node for tests and tools).
Without it you need Node 22.12 or newer, plus Ruby with Bundler for `npm start`, or any static file
server pointed at `web-frontend/`.

```bash
npm ci
npm start        # serve web-frontend/ on http://localhost:5000
npm test         # node --test on the browser scripts and the CLI tools
npm run lint
npm run format:check
```

**Verify**:

- Open http://localhost:5000. A local run shows an orange **DEV** badge.
- All buttons work.
- Data persists across reloads (DevTools → Application → IndexedDB → squirrel-tracks).

Data is per browser and per address; clearing site data removes it, so use Back up.

## Behavior notes

When following today, the app switches to the new local day at startup, on the minute refresh,
or when returning to the tab. Past or future selections stay pinned across minute updates and
reloads, with an amber field and a "Not today" warning. Today returns to the current day and
re-enables rollover. The reminder is independent of the selected date.

The grid covers midnight to midnight in 96 quarter-hour slots. The current time is centered in
the scrollable area beside the sticky task names. Manual horizontal scrolling pauses centering
for two minutes and shows a countdown with a resume button. The time indicator keeps updating
during the pause. Day edges clamp to the available scroll range.

The header summarizes filled bubbles rather than an editable work window. First Activity is the
earliest filled slot's start; Last Activity is the latest filled slot's end (shown as `24:00`
for the final slot). Session Span includes gaps between those boundaries. Tracked Time sums
task bubbles directly without overlap compensation. Empty activity summaries show `--`. Current
Slot follows the local clock from slot 1 at midnight to slot 96 at 23:45, independently of
activity. Current Slot and the current-time line are hidden when viewing another date. The saved
start time reflects First Activity, and CSV metadata includes all four activity summaries.

Tasks are reusable across days. Each task has a UUID, and a day links to the tasks it shows.
Names are checked case-insensitively after trimming. If two devices create the same name while
apart, merging joins them into one task (the lowest UUID survives). Renaming updates the task by
ID, so every day shows the new name.

## Tests

`npm test` runs `web-frontend/js/*.test.cjs` and `scripts/*.test.cjs` on Node's built-in runner.
`yjs` (from `npm ci`) serves as a real in-memory store. Tests supply explicit dates and times, so
they need no browser or mocked clock. `app-grid.test.cjs` runs the browser scripts in a `vm`
context with hand-built DOM fakes; the sync tests run against the package's `FakeGitHub` (`local-first-repo-sync/testing`).

## Deploying to GitHub Pages

`.github/workflows/pages.yml` deploys `web-frontend/` on every push to `main` that touches it (or
by hand from the Actions tab). It first rewrites `js/version.js` with the deployed commit, which
the page footer shows as `Build abc1234 (2026-10-19 14:03 UTC)` and links to that commit. Local
runs show `dev build`. Test files (`*.test.cjs`) are removed before publishing.

One-time setup: in the GitHub repo, **Settings → Pages → Build and deployment → Source: GitHub
Actions**.
