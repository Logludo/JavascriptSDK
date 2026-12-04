# LogLudo JavaScript SDK (`@logludo/sdk`)

<p align="center">
  <b>Zero-dependency telemetry for HTML5, Canvas, WebGL, and JavaScript web game frameworks.</b><br />
  Vanilla JS · Phaser 3 · PixiJS · Three.js · Babylon.js · KAPLAY (Kaboom) · Excalibur · PlayCanvas · TypeScript · Electron · Capacitor
</p>

- **Zero dependencies**, no `postinstall` scripts, works in every modern browser.
- **Session lifecycle** (`session_start` / `session_end`), device cohorts, and retention masks entirely on-device.
- **Automatic crash capture** for `window.onerror` and `unhandledrejection`, replayed on the next boot.
- **SceneLytics™ spatial telemetry**: movement trails, spatial events, and full-canvas room captures.
- **Progression funnels**, A/B experiment flags, and in-memory aggregators.
- **Batching, deduplication, offline queue, exponential backoff, and loop-spam protection** out of the box.

---

## Installation

### Option 1 — npm / ES Modules (Vite, Webpack, Rollup, Phaser, TypeScript)

```bash
npm install @logludo/sdk
```

```js
import LOGLUDO from "@logludo/sdk";

LOGLUDO.init({
  gameId: "YOUR_GAME_ID_HERE",
  gameVersion: "1.0.0",
});
```

### Option 2 — Classic `<script>` tag (CDN, drop-in, `file://`)

```html
<script src="https://cdn.jsdelivr.net/npm/@logludo/sdk/dist/logludo.iife.js"></script>
<script>
  // window.LOGLUDO is available immediately (also aliased as window.LogLudo).
  LOGLUDO.init({
    gameId: "YOUR_GAME_ID_HERE",
    gameVersion: "1.0.0",
  });
</script>
```

> **Automatic init:** when the SDK file has a pre-injected Game ID (this is what the
> LogLudo Autolytics integration pull request does), the IIFE build initializes itself on
> `DOMContentLoaded`. Set `window.LOGLUDO_MANUAL_INIT = true` **before** the script tag if
> you would rather call `LOGLUDO.init()` yourself.

### Option 3 — Direct file drop-in (no bundler, no network)

Copy `dist/logludo.esm.js` (ESM) or `dist/logludo.iife.js` (classic script) into your project:

```js
import LOGLUDO from "./lib/logludo.js"; // ESM build
```

```html
<script src="./logludo.js"></script> <!-- IIFE build -->
```

---

## Framework integrations

### Phaser 3

```js
import Phaser from "phaser";
import LOGLUDO from "@logludo/sdk";

const game = new Phaser.Game({
  /* ... */
  callbacks: {
    postBoot: (game) => LOGLUDO.attachPhaser(game),
  },
});
```

`attachPhaser(game)` automatically:

- registers `game.canvas` so `captureScene()` works without extra config,
- hooks every `Phaser.Scene` `start` / `wake` event into `LOGLUDO.enterScene(sceneKey)`,
- reports `framework: "Phaser"` and the Phaser `gameVersion` when available.

It returns a cleanup function that detaches every listener.

### PixiJS

```js
import { Application } from "pixi.js";
import LOGLUDO from "@logludo/sdk";

const app = new Application();
await app.init({ width: 1280, height: 720 });
document.body.appendChild(app.canvas);

LOGLUDO.init({ gameId: "YOUR_GAME_ID_HERE", canvas: app.canvas, framework: "PixiJS" });
LOGLUDO.enterScene("menu");
```

### Three.js

```js
import * as THREE from "three";
import LOGLUDO from "@logludo/sdk";

const renderer = new THREE.WebGLRenderer();
LOGLUDO.init({ gameId: "YOUR_GAME_ID_HERE", canvas: renderer.domElement, framework: "Three.js" });
```

### KAPLAY / Kaboom

```js
import kaplay from "kaplay";
import LOGLUDO from "@logludo/sdk";

LOGLUDO.init({ gameId: "YOUR_GAME_ID_HERE", framework: "KAPLAY" });
const k = kaplay();

k.scene("level-1", () => {
  LOGLUDO.enterScene("level-1");
  // ...
});
```

### Vanilla HTML5 Canvas / `requestAnimationFrame`

```js
LOGLUDO.init({ gameId: "YOUR_GAME_ID_HERE" });

function loop() {
  // High-frequency counters belong in aggregators, never in sendEvent().
  LOGLUDO.aggregateAdd("frames_rendered", 1, "sum");
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
```

---

## What is captured automatically

| Event | Trigger | Key fields |
| :--- | :--- | :--- |
| `session_start` | `init()` | `app_version`, `sdk_version`, `framework`, `platform`, `client_type`, `os_info`, `device_model`, `domain`, `url`, `days_since_install`, `session_count`, `active_mask`, `test_bucket`, `is_first_session_today` |
| `session_end` | `pagehide` / `beforeunload` / `destroy()` | `duration_seconds`, `exit_state`, `last_scene`, plus every popped aggregate |
| `gameplay` (`scene_exit`) | `enterScene()` or session end (≥ 0.2 s in scene) | `room_name`, `scene_name`, `next_scene`, `duration_seconds`, `is_session_exit` |
| `gameplay` (`scene_enter`) | `enterScene()` | `room_name`, `scene_name`, `previous_scene` |
| `performance` (`ping`) | 10 s after a scene starts (configurable) | `average_fps`, `min_fps`, `max_fps`, `current_scene`, `memory_mb` when available |
| `error` (`fatal_crash` / `unhandled_exception`) | Uncaught errors & rejections | `severity`, `message`, `stack_trace`, `current_scene` (persisted and replayed on next boot) |

---

## Core API

```js
LOGLUDO.init({ gameId, gameVersion?, framework?, canvas?, ... });
LOGLUDO.sendEvent("gameplay", { action: "jump", height: 220 });
LOGLUDO.enterScene("level_2");
LOGLUDO.funnelStep("tutorial_complete");
LOGLUDO.funnelDropoff("level_1_complete", "quit");
LOGLUDO.aggregateAdd("coins", 25, "sum");
LOGLUDO.experiment("new_shop_ui", false);
LOGLUDO.trackPath(player, 60);
LOGLUDO.captureScene("level_1");
await LOGLUDO.flush(true);
```

Allowed event categories: `session_start`, `session_end`, `error`, `progression`,
`monetization`, `gameplay`, `design`, `performance`.

> Every `snake_case` API has a `camelCase` alias (and vice versa), so
> `sendEvent` / `send_event`, `enterScene` / `enter_scene`, `trackPath` / `track_path`,
> `funnelStep` / `funnel_step`, `aggregateAdd` / `aggregate_add` all work identically.

### `init(options)`

| Option | Default | Description |
| :--- | :--- | :--- |
| `gameId` (`game_ID`) | — | **Required.** Your LogLudo project identifier. |
| `gameVersion` (`appVersion`) | `"1.0.0"` | Release version string. |
| `apiUrl` (`api_url`) | `https://api.logludo.com/v0` | Ingestion base URL. |
| `framework` | auto-detected | Explicit framework label. |
| `canvas` | largest `<canvas>` | Element, CSS selector, or resolver used by `captureScene()`. |
| `logLevel` (`log_level`) | `"info"` in dev, `"errors"` in prod | `silent` \| `errors` \| `info` \| `verbose`. |
| `debug` / `buildType` | auto-detected | Force `"run"` (dev) or `"build"` (release) tagging. |
| `captureCrashes` (`capture_crashes`) | `true` | Attach global error / rejection handlers. |
| `autoPerformance` | `true` | Sample FPS via `requestAnimationFrame`. |
| `performanceDelayMs` | `10000` | Delay before the first scene performance ping. |
| `performanceIntervalMs` | `0` | Repeat the ping every N ms (`0` = once per scene). |
| `captureHotkeysEnabled` | `true` | `Ctrl/Cmd + Shift + F9` SceneLytics capture in dev builds. |
| `autoFlush` | `true` | Flush on interval, on critical events, and on unload. |
| `batchLimit` | `4` (browser) / `10` (Node) | Buffer size before an automatic flush. |
| `flushIntervalMs` | `2000` dev / `5000` prod | Periodic flush cadence. |
| `dedupWindowMs` | `2000` | Suppress identical event + payload pairs. |
| `autoFlushOnSceneChange` | `false` | Flush when `enterScene()` switches scenes. |
| `defaultExperimentPercentage` | `50` | Local bucketing % before server flags load. |
| `sessionStartPayload` | — | Extra fields merged into `session_start`. |
| `userId` | — | Explicit player identifier (see `identify()`). |
| `storagePrefix` | `"logludo"` | `localStorage` key prefix. |
| `anchorX` / `anchorY` | `0` | Spatial origin offset for reported coordinates. |

### SceneLytics™ spatial telemetry

```js
// Once, at player spawn — never inside update()/requestAnimationFrame().
LOGLUDO.trackPath(player, 60);

// Or sample primitive coordinates from your own loop.
LOGLUDO.samplePath("player", playerX, playerY);

// Link a cause to a spatial outcome.
LOGLUDO.startLink("shot");
LOGLUDO.sendEvent("gameplay", {
  action: "boss_hit",
  link_id: LOGLUDO.getLink("shot"),
  x: boss.x,
  y: boss.y,
  direction: 180,
});

// Upload the rendered canvas as SceneLytics tiles.
await LOGLUDO.captureScene("level_1");
```

**Capture scope:** a scene capture reads the pixels of one canvas at its backing-store
resolution (`canvas.width` × `canvas.height`), because SceneLytics coordinates are
reported in that same space. The browser cannot read anything the game never paints, so
a scrolling camera only uploads the visible viewport. If you want a whole-level image,
render the full level into an offscreen canvas and hand that canvas to the capture:

```js
const fullLevel = document.createElement("canvas");
fullLevel.width = world.width;
fullLevel.height = world.height;
renderWholeWorld(fullLevel.getContext("2d")); // your own renderer
await LOGLUDO.captureScene({ sceneName: "level_1", canvas: fullLevel });
```

Anything larger than the tile size (~3000 px) is sliced into tiles automatically, so
full-level captures of any size are supported.

### Funnels, experiments, aggregators

```js
LOGLUDO.funnelStep("run_start");
LOGLUDO.whenExperimentsReady(() => {
  if (LOGLUDO.experiment("double_coins", false)) enableDoubleCoins();
});

LOGLUDO.aggregateAdd("damage_taken", 35, "sum");
LOGLUDO.aggregateAdd("frame_time_ms", 16.4, "average");
LOGLUDO.aggregateAdd("weapon_used", "bow", "frequency");
```

### Built-in safeguards

- **Loop-spam guard** — events fired 4+ consecutive frames (or > 12/s) are blocked and purged with a dev warning; use `aggregateAdd()` inside loops instead.
- **Rate limiting** — 20 events/sec for non-critical categories. Critical events (`session_start`, `session_end`, `error`, `monetization`, and funnel steps) bypass the cap.
- **Canonical deduplication** — identical event + payload pairs inside `dedupWindowMs` (or the last 20 buffered events) are dropped before volatile path breadcrumbs are attached.
- **Non-mutating payloads** — the object you pass to `sendEvent()` is cloned and never modified.
- **Offline persistence & backoff** — unsent events persist to `localStorage` (max 400), flush failures back off exponentially from 2 s to 30 s, and permanent 4xx errors (except `429`) are discarded instead of retried forever.
- **`pagehide` reliability** — session end uses `navigator.sendBeacon()` when available so the final batch survives a tab close.

---

## Build & test

```bash
npm install        # installs the local build toolchain (typescript + esbuild)
npm run build      # typecheck + emit ESM, CJS, IIFE and .d.ts into dist/
npm run typecheck  # typecheck only
npm run build && git diff --exit-code -- dist   # alias: npm run ci:check-dist
npm test           # node:test suite against dist/
```

Artifacts produced in `dist/`:

| File | Purpose |
| :--- | :--- |
| `index.mjs` / `index.cjs` | Bundler and Node entry points. |
| `logludo.esm.js` | Single-file ESM drop-in (used by Autolytics for ESM projects). |
| `logludo.iife.js` | Minified classic `<script>` build exposing `window.LOGLUDO`. |
| `logludo.d.ts` | Standalone single-file TypeScript declarations. |

> The `dist/` folder is committed to this repository so CDN consumers, Autolytics, and
> one-click dashboard SDK updates never require a build step. Re-run `npm run build` and
> commit the result before tagging a release.

## Releasing

Publishing is automated by GitHub Actions (`.github/workflows/publish.yml`) using **npm
Trusted Publishing (OIDC)** — there is no long-lived npm token in this repository.

### How it triggers

| Trigger | Behaviour |
| :--- | :--- |
| Push to `main` | Publishes **only if** `package.json`'s `version` is not on the registry yet. Otherwise it exits green with "already published". |
| Push a `v*` tag | Same, but the tag must match `package.json` (e.g. `v1.0.1` ↔ `1.0.1`) or the job fails. |
| Manual dispatch | Actions tab → *Publish @logludo/sdk* → *Run workflow*. |

Every run typechecks, rebuilds, **fails if the committed `dist/` is stale**, runs the test
suite, and then publishes with a provenance attestation.

### Release checklist

```bash
# 1. Bump the three version markers (keep them in sync!)
#    - SDKs/JavascriptSDK/package.json        -> "version"
#    - SDKs/JavascriptSDK/src/client.ts       -> SDK_VERSION ("js-x.y.z")
#    - dashboard/src/lib/sdk/javascriptSdkFiles.ts -> JS_SDK_VERSION
# 2. Rebuild and commit the artifacts
npm run build
git add -A && git commit -m "release: v1.0.1"
git push                      # publishes automatically
# (optional) git tag v1.0.1 && git push --tags
```

The workflow also pings the Autolytics Cloudflare deploy hook
(`.github/workflows/refresh-autolytics.yml`) whenever `dist/`, `src/`, or `scripts/`
change, so the bundled SDK used by automated integration pull requests is refreshed.

> **Note — version bumps are permanent.** npm does not allow republishing an existing
> version, and unpublishing is only possible for 72 hours. The workflow's version guard
> turns that failure mode into a green no-op instead of a red build.

## License

See [LICENSE](./LICENSE).


