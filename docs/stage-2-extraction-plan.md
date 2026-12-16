> **Superseded** by the package's own `docs/extraction-plan.md` (owner, 2026-12-15). The swap is done in this repo; keep this file only for facts about the old code.

# Stage 2: extract the sync core into `local-first-repo-sync`

Written for: the Claude session (or person) working in
[mattscilipoti/local-first-repo-sync](https://github.com/mattscilipoti/local-first-repo-sync),
which can read this repo but not the other way round. Squirrel Tracks does not know the package
exists until the last step.

Source of truth for the code: this repo at commit **`3301357`** (`main`, 2026-12-14). Clone it
read-only next to the package: `gh repo clone mattscilipoti/squirrel-tracks`. Work from that
commit, not from a moving `main`, and say so in your commit messages.

Background: `docs/local-first-sync-handoff.md` explains the design. **Read §1–§4, §8 and §17.**
Where this file differs from §15–§17, this file wins, because the code moved on (see "What changed
since the handoff").

## Goal

Move the generic sync code out of Squirrel Tracks into an installable package, **with no behaviour
change**. Same bytes on the wire, same keys, same folder, same settings. Squirrel Tracks then
consumes the package and deletes its local copies. Publish as `0.x`, labelled experimental.

Out of scope for Stage 2 (do not start them, even if tempting):

- Format v2, HKDF, AES-GCM additional data, a changed key scheme. That is Stage 3.
- New features from handoff §12 or §16.
- A second transport, WebRTC live pairing, a skill or prompts.
- Any UI. The sync dialog stays in the app.

## What changed since the handoff

The handoff was written before the work below landed. Treat the code as correct and the handoff as
stale on these points:

1. **The folder is a `project`, not an `appId` option.** Files live at `<project>/devices/<16-hex>.bin`.
   `GitHubSync.PROJECT = "squirrel-tracks"`, `DIR = "devices"`, with `dirFor`, `projectFromDir` and
   `validProject`. A project of `""` means the legacy root `devices/`.
2. **Changing the project of a synced device is a migration, not a new dataset.** The key stays.
   `settings.legacyDir` makes the device keep reading the old folder read-only (`pullLegacy()`),
   republish into the new one, and clear `legacyDir` on a 404. `hasDeviceFiles` checks both folders.
   Handoff §15's "one key per (repo, folder)" **contradicts this**: today the key is per repo. Do not
   settle that in Stage 2. Carry the current behaviour and leave the decision to Stage 3.
3. **Recovery exists** (Stage 1, done and tested in real browsers): `recovery.js` (record, challenge,
   reminder, `.ettbackup` wrapper), `joinFromRecord`, `ownFileProblem`/`replaceOwnFile`, the `skipped`
   map, the newer-version-byte refusal (`needs-update`), and `scripts/devices.cjs recover`.
4. The Rails, iOS and Supabase code is gone. Nothing outside `web-frontend/`, `scripts/` and docs matters.

## What moves

| From this repo                                          | Lines | Into the package                                                     |
| ------------------------------------------------------- | ----: | -------------------------------------------------------------------- |
| `web-frontend/js/github-sync.js`                        |   784 | `RepoSync` core plus `GitHubTransport`                               |
| `web-frontend/js/recovery.js`                           |   223 | recovery record, challenge, reminder, backup wrapper                 |
| `scripts/devices.cjs`                                   |   438 | the `devices` CLI, as a package `bin`                                |
| `scripts/fake-github.cjs`                               |   131 | `local-first-repo-sync/testing`, still the single GitHub double      |
| `github-sync.test.cjs`, `recovery.test.cjs`, `devices.test.cjs` | 738 + 148 + 428 | the package's test suite                              |
| `web-frontend/vendor-src/entry.js`, `npm run vendor`    |       | stays in the app; the package is added to it                         |

Stays in the app: `store.js`, `app-grid.js`, `index.html`, `remote-changes.js`, `sync.js` (live
pairing, switched off), `app-grid.test.cjs`, `store.test.cjs`.

## Facts about the current code that you must preserve

- **File format v1:** `[0x01][12-byte IV][AES-GCM ciphertext]`. Key: PBKDF2-SHA-256, 200000
  iterations, salt `squirrel-tracks-github-sync-v1`, 256-bit AES-GCM, secret used as UTF-8. The path
  is not part of the key. A file whose version byte is above 1 is never read or overwritten.
- **Legacy names that existing devices already use:** localStorage `ettGithubSync` (settings:
  `repo, project, legacyDir, secret, token, deviceId`) and `ettGithubDeviceId`; the salt above; the
  project `squirrel-tracks`; the sync link `#github=<repo>&secret=<secret>[&project=<folder>]`; the
  recovery record `local-first-recovery/1` with a full `folder` path; the `ETTBACKUP1` wrapper. These
  become **options with these exact values as defaults for the legacy app**, never renamed. A rename
  makes every existing device look unconfigured. The same applies to the IndexedDB name, which belongs to
  the app and is not in the package.
- **Injected dependencies today:** `Y`, `doc`, `storage`, `fetch`, `now`, `subtle`, `randomBytes`,
  `autoSchedule`. Keep them. `start()` reads `globalThis.document.hidden` and the file ends with a
  `module.exports` guard. Both must go: inject the visibility and online hooks and the scheduler.
- **User-facing strings inside the class** (for example "Advanced → Sync with GitHub → Copy link")
  belong to the app. Make them injectable, or return error kinds the app turns into text. Error kinds
  and the `status()` shape are what the app's UI keys off, so keep those stable.
- **`recovery.js` calls the `GitHubSync` global** to validate repository names, and `devices.cjs` sets
  it by hand. Replace that with an import.
- The behaviours the 163 tests pin down are the contract. Read the test names; they are the list.

## Steps, in order

1. **Pin and copy.** Copy the files above from `3301357` into the package unchanged, in CommonJS, with
   their tests. Get the suite green as is, on Node 20 and 22. Commit. No edits yet, so any later
   failure is yours.
2. **Golden v1 fixture** (handoff §17 gap 11). Generate files with today's code using a fixed secret,
   a deterministic IV (`randomBytes` injected) and a fixed Yjs state. Commit them with a test that
   decrypts them and one that re-encrypts to identical bytes. Every later step must keep this green.
3. **Namespacing options** with the legacy values as defaults (see above). Add tests that a second
   app id gets different storage keys, salt and folder, and that the default build reads the golden
   files.
4. **Core and transport split** (handoff §17 "Core and transport"). `GitHubTransport` gets `verify`,
   `list`, `read`, `write`, `remove`, optional `history`/`readAt`, and normalised errors. The roughly
   dozen GitHub call sites in `github-sync.js` move behind it. Keep `FakeGitHub` at the `fetch` level so
   the existing tests still exercise the real HTTP paths. Add a small transport contract test.
5. **Build:** ESM and CJS from one source with an `exports` map, no browser globals, types optional.
   `testing` is a separate export. Node 20 cannot `require()` ESM, hence both.
6. **CI and release:** `node --test` on push (Node 20 and 22); lint and format; Dependabot. A tag
   triggers publish with npm provenance. Trusted publishing needs npm >= 11.5.1 and Node >= 22.14 in
   the publish job only. Version `0.x`, README says experimental. Check the npm name is free first:
   `npm view local-first-repo-sync` returned 404 on 2026-12-14, so it is.
7. **Decide the public names before the first publish**, because they are API: `RepoSync`,
   `GitHubTransport`, `own-file-unreadable`, "recovery record". Handoff §13 has an open TODO about
   naming conventions (read "Call Things What They Are" first). Ask the owner; do not guess.
8. **Hand back.** Tag `0.1.0`. A separate session in Squirrel Tracks then does the consumer swap
   (below). Do not push to `squirrel-tracks` from the package session.

## The consumer swap (a Squirrel Tracks session, after the first publish)

The app has no bundler beyond `npm run vendor`, which builds `web-frontend/vendor/yjs.js` from
`vendor-src/entry.js`, and its scripts are classic `<script>` tags that share globals. So the package
enters through the vendored bundle: the entry file imports it and the module script in `index.html`
hands `GitHubSync`/`Recovery` (or their renamed equivalents) to `app-grid.js`. The decision to make
there: keep the globals through a thin shim, or change `app-grid.js` to take them from
`app-store-ready`. Pick the smaller change.

Known snags:

- `app-grid.test.cjs` runs the browser scripts in a `vm` context and expects those globals. It needs
  the package loaded the same way, or the tests need a small loader.
- `THIRD_PARTY_NOTICES.md` must be updated, since the bundle's package set changes.
- CI rebuilds `vendor/yjs.js` and fails on any difference; commit the rebuilt bundle.
- Delete the moved files and tests. `npm test` drops to the app's own tests; the package carries the
  rest.
- `scripts/devices.cjs` is replaced by the package `bin`. Keep `npm run devices` working.

## Done when

- The package's suite is green on Node 20 and 22, **including the golden v1 fixture**, and CI is
  green on the package repo.
- `0.x` is on npm with provenance.
- In Squirrel Tracks: tests, lint, format and the vendor check are green, and the local copies are
  gone.
- **The owner re-runs the real two-browser sync** (a device pairing through the link, plus Test 1 and
  Test 2 from Stage 1) against the package build, on a dev repo, before the swap merges. Passing tests
  are not enough for a crypto-adjacent change; the fake cannot show empty-repo, history or rate-limit
  behaviour.

## Open decisions for the owner

1. Public names (step 7).
2. Whether the key scheme is per repo (as now) or per (repo, folder) (handoff §15). Decide at the start
   of Stage 3. Stage 2 keeps per repo.
3. Whether the opt-in integration test against a real throwaway repo (handoff §17 gap 10) is built in
   Stage 2 or before Stage 3. It must exist before any wire-format change.
