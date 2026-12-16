// The app's use of local-first-repo-sync: a real DataStore on each of two devices, synced through the
// package's in-memory GitHub. The package has its own tests for the protocol; these check the wiring
// the app depends on (app id, the origin that marks merges from the repository, the store's remote
// change notice, the link and the recovery record).
const assert = require("node:assert/strict");
const { test } = require("node:test");
const Y = require("yjs");
const DataStore = require("./store.js");
const { RepoSync, buildRecoveryRecord } = require("local-first-repo-sync");
const { FakeGitHub, TOKEN, REPO } = require("local-first-repo-sync/testing");

const APP_ID = "squirrel-tracks"; // the same value as APP_ID in app-grid.js

function memoryStorage() {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, String(value)),
    removeItem: (key) => map.delete(key),
    keys: () => [...map.keys()],
  };
}

function device(github, name) {
  const doc = new Y.Doc();
  const store = new DataStore(Y, doc, { idFactory: () => `${name}-${Math.random()}` });
  const storage = memoryStorage();
  const sync = new RepoSync({
    appId: APP_ID,
    Y,
    doc,
    storage,
    fetch: github.fetch,
    backgroundSync: false,
  });
  return { store, storage, sync };
}

test("two devices sync a day through the repository, and the store reports it as remote", async () => {
  const github = new FakeGitHub({ project: APP_ID });
  const first = device(github, "a");
  const second = device(github, "b");

  const id = first.store.createTask("Email");
  first.store.addTaskToDay("2026-10-15", id);
  first.store.setCell("2026-10-15", id, 36, true);
  await first.sync.connect({ repo: REPO, token: TOKEN });
  await first.sync.sync();

  // The second device opens the link from the first, then enters its own token.
  assert.equal(
    second.sync.joinFromLink(first.sync.syncLink("https://example.test/app/")),
    true,
  );
  const origins = [];
  second.store.onRemoteChange((origin) => origins.push(origin));
  await second.sync.connect({ repo: REPO, token: TOKEN });

  assert.ok(origins.length > 0, "the merge reaches the store as a remote change");
  assert.deepEqual(new Set(origins), new Set(["repo-sync"]));
  assert.deepEqual(
    second.store.liveTasks().map((task) => task.name),
    ["Email"],
  );
  const day = second.store.readDay("2026-10-15");
  assert.deepEqual(day.tasks, ["Email"]);
  assert.equal(day.gridData[0][36], true);
  assert.equal(second.sync.status().code, "ok");
  assert.equal(second.sync.status().state, "ok");
});

test("a merge from the repository is not published back, a local edit is", async () => {
  const github = new FakeGitHub({ project: APP_ID });
  const first = device(github, "a");
  const second = device(github, "b");
  await first.sync.connect({ repo: REPO, token: TOKEN });
  second.sync.joinFromLink(first.sync.syncLink("https://example.test/"));
  await second.sync.connect({ repo: REPO, token: TOKEN });

  first.store.createTask("Writing");
  await first.sync.sync();
  await second.sync.sync();
  assert.equal(second.sync.hasUnpublishedChanges, false, "a merge is not an edit");

  second.store.createTask("Reading");
  assert.equal(second.sync.hasUnpublishedChanges, true);
});

test("storage keys and the recovery record are named for this app", async () => {
  const github = new FakeGitHub({ project: APP_ID });
  const first = device(github, "a");
  await first.sync.connect({ repo: REPO, token: TOKEN });
  // The counters entry belongs to the package; the app only owns these two.
  const keys = first.storage.keys();
  assert.ok(keys.includes(`${APP_ID}:device-id`));
  assert.ok(keys.includes(`${APP_ID}:sync-connection`));
  assert.ok(keys.every((key) => key.startsWith(`${APP_ID}:`)));
  const record = buildRecoveryRecord(first.sync.settings, { appId: APP_ID });
  assert.equal(record.app, APP_ID);
  assert.equal(
    first.sync.settings.project,
    APP_ID,
    "the project folder is squirrel-tracks/",
  );
  assert.equal(
    github.folder(`${APP_ID}/devices`).size,
    1,
    "one file, in squirrel-tracks/devices/",
  );
});

test("an old v1 sync link (#github=...) is not a sync link", () => {
  const { sync } = device(new FakeGitHub({ project: APP_ID }), "a");
  assert.equal(sync.joinFromLink("#github=" + "A".repeat(22)), false);
  assert.equal(sync.status().code, "not-set-up");
});

test("a record for another connection is refused on a set-up device, and replaces it when told to", async () => {
  const github = new FakeGitHub({ project: APP_ID });
  const first = device(github, "a");
  await first.sync.connect({ repo: REPO, token: TOKEN });
  const before = first.sync.settings;
  const other = buildRecoveryRecord(
    { repo: "me/elsewhere", project: APP_ID, secret: "B".repeat(22) },
    { appId: APP_ID },
  );
  assert.throws(
    () => first.sync.joinFromRecord(other),
    (error) => error.code === "record-replaces-connection",
  );
  assert.equal(first.sync.settings.repo, before.repo, "the connection is untouched");
  assert.equal(first.sync.settings.secret, before.secret);
  first.sync.joinFromRecord(other, { replaceConnection: true });
  assert.equal(first.sync.settings.repo, "me/elsewhere");
});
