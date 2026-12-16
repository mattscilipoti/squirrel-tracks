// Bundled into ../vendor/yjs.js by `npm run vendor`. Re-run it after bumping yjs,
// y-indexeddb, y-webrtc, qrcode-generator or local-first-repo-sync in package.json and commit the output.
import * as Y from "yjs";
import { IndexeddbPersistence } from "y-indexeddb";
import { WebrtcProvider } from "y-webrtc";
import qrcode from "qrcode-generator";
import * as repoSync from "local-first-repo-sync";

// repoSync is the sync and recovery package; it never imports Yjs itself, the app passes this Y in.
export { Y, IndexeddbPersistence, WebrtcProvider, qrcode, repoSync };
