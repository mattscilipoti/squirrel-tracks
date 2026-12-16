# Notes for the local-first-repo-sync repository

Written for: the owner, to copy into issues in `local-first-repo-sync`. Squirrel Tracks does not patch the
package; these came out of testing the swap by hand (2026-12-16) against package commit `6d0d4cc`.

Neither item is urgent, and neither loses data. Both are about what a mistyped or altered sync link leaves
behind.

## 1. A device with the wrong key publishes its own file at once

**What happens.** A new device opens a sync link whose `secret` is wrong (one character changed) and enters a
good token. On its first round it has no file of its own, so it marks itself changed and publishes. The file is
encrypted with the wrong key. The repository now holds a file that no other device can read, and every device
that has the right key reports it ("Another device's data could not be read ... saved under a different key").
It does not go away by itself, because each device only writes its own file and the owner of that file is a
closed window. Cleaning up needed the CLI (`delete --unreadable`).

**What the package could already know.** On that first round, every other device's file failed the key check
(SPEC §4) and none was readable. A device that has read no file at all and has at least one wrong-key file has
good reason to doubt its own key.

**Suggestion.** Hold back the first publish in that case, and report a status that says the key is unconfirmed
(the existing `key-mismatch` wording fits: "Don't replace anything yet. Open the sync link from a device that
already syncs, or restore from a recovery record"). Publish once a file reads, or once the user confirms. SPEC R5
to R7 guard a device that created its own secret; this is the same risk for a device that joined with a secret.

**How to reproduce.**

1. Two devices syncing in a test repository.
2. A third: `joinFromLink` with a link whose `secret` has one character changed, then `connect` with a token.
3. After one round, the repository holds a third file that the first two report as wrong-key.

## 2. The `other-device-key` message can point at the wrong device

**What happens.** In the same case, the wrong-key device reads its own file fine (it wrote it with its own key)
and sees the others fail. `status()` concludes "the other device has a different key" and returns
`other-device-key`, whose message says: "On that device, open the sync link from this device." The mistake was on
this device.

**Why.** From one device's point of view the two cases look the same: its file reads, the others do not. The
package cannot tell which side is wrong.

**Suggestion (any one of).**

- Neutral wording: "This device and another device use different keys; one of them has the wrong one. If you
  just opened a link on this device, check that link."
- Fix item 1, which removes the common cause (the device would not have published).
- Leave the code, and let an app offer "restore from a recovery record" for this code too. Squirrel Tracks does
  not do that today, because it would show restore on a healthy device whenever a different device is broken.

## Already settled (for the record)

Fixed in `6d0d4cc`: the CLI keeps v1 files; rollback counters are kept per repository and project;
`joinFromRecord` refuses to replace a connection unless `replaceConnection` is passed. Not planned: a reader for
v1 files. "Existing data publishes only on a first sync" was raised and withdrawn: tested, it is not a problem.
