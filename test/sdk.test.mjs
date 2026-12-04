import test from "node:test";
import assert from "node:assert/strict";
import { LogLudoClient, minifyPath } from "../dist/index.mjs";

function withMockFetch(fn) {
  return async () => {
    const requests = [];
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (url, init) => {
      requests.push({ url: String(url), method: init?.method || "GET", body: init?.body });
      if (String(url).includes("/experiments")) {
        return new Response(JSON.stringify({ success: true, experiments: ["new_ui"], flags: { new_ui: true } }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ status: "batch_queued" }), {
        status: 202,
        headers: { "Content-Type": "application/json" },
      });
    };
    try {
      await fn(requests);
    } finally {
      globalThis.fetch = originalFetch;
    }
  };
}

function makeStoragePolyfill() {
  const store = new Map();
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    _dump: store,
  };
}

test("minifyPath simplifies collinear points and encodes compact format", () => {
  const straight = [
    [100, 100],
    [110, 100],
    [120, 100],
    [130, 100],
    [140, 100],
  ];
  assert.equal(minifyPath(straight, 0, 0), "100,100;140,100");

  const bent = [
    [0, 0],
    [50, 0],
    [50, 50],
  ];
  assert.equal(minifyPath(bent, 10, 10), "-10,-10;40,-10;40,40");
});

test("init emits session_start and flushes batch via fetch", async () => {
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url, method: init?.method, body: init?.body });
    if (String(url).includes("/experiments")) {
      return new Response(JSON.stringify({ success: true, experiments: ["new_ui"], flags: { new_ui: true } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ status: "batch_queued" }), {
      status: 202,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const sdk = new LogLudoClient({
      gameId: "game_test_123",
      gameVersion: "2.1.0",
      autoFlush: false,
      autoPerformance: false,
      captureCrashes: false,
    });
    sdk.init();
    assert.equal(sdk.initialized, true);
    assert.equal(sdk.sessionCount, 1);
    assert.equal(sdk.getQueuedEventCount(), 1);

    const flushed = await sdk.flush(true);
    assert.equal(flushed, true);
    assert.equal(sdk.getQueuedEventCount(), 0);

    const postReq = requests.find((r) => r.method === "POST");
    assert.ok(postReq);
    const events = JSON.parse(postReq.body);
    assert.equal(events.length, 1);
    assert.equal(events[0].event_name, "session_start");
    assert.equal(events[0].game_id, "game_test_123");
    assert.equal(events[0].game_version, "2.1.0");
    assert.equal(events[0].payload.sdk_engine, "JavaScript");
    assert.equal(events[0].payload.app_version, "2.1.0");
    assert.equal(events[0].payload.session_count, 1);

    sdk.destroy();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("sendEvent deduplicates identical payloads", withMockFetch(async () => {
  const sdk = new LogLudoClient({
    gameId: "game_dedup_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
    dedupWindowMs: 5000,
  });
  sdk.init();

  const callerPayload = {
    action: "player_death",
    x: 120,
    y: 240,
    scenelytics: { color: "red" },
  };

  sdk.samplePath("player", 100, 240);
  sdk.samplePath("player", 110, 240);

  const firstOk = sdk.sendEvent("progression", { ...callerPayload, track_id: "player" });
  assert.equal(firstOk, true);
  // Caller object should not have been mutated
  assert.equal(callerPayload.x, 120);
  assert.equal(callerPayload.scenelytics.x, undefined);

  // Move path slightly and fire identical logical event within dedup window -> should be suppressed
  sdk.samplePath("player", 115, 240);
  const dupOk = sdk.sendEvent("progression", { ...callerPayload, track_id: "player" });
  assert.equal(dupOk, false);

  sdk.destroy();
}));

test("funnelStep deduplicates per device and tracks prior_steps", withMockFetch(async () => {
  const originalLs = globalThis.localStorage;
  globalThis.localStorage = makeStoragePolyfill();

  try {
    const sdk = new LogLudoClient({
      gameId: "game_funnel_test",
      autoFlush: false,
      autoPerformance: false,
      captureCrashes: false,
    });
    sdk.init();

    assert.equal(sdk.funnelStep("tutorial_start"), true);
    assert.equal(sdk.funnelStep("tutorial_start"), false); // duplicate
    assert.equal(sdk.funnelStep("TUTORIAL_START"), false); // case-insensitive duplicate
    assert.equal(sdk.funnelStep("tutorial_complete"), true);
    assert.equal(sdk.funnelDropoff("tutorial_complete", "quit"), false); // already completed
    assert.equal(sdk.funnelDropoff("boss_1", "died"), true);
    assert.equal(sdk.funnelDropoff("boss_1", "died"), false);

    sdk.destroy();
  } finally {
    globalThis.localStorage = originalLs;
  }
}));

test("aggregators accumulate sum, average, and top-10 frequency", withMockFetch(async () => {
  const sdk = new LogLudoClient({
    gameId: "game_agg_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
  });
  sdk.init();

  sdk.aggregateAdd("coins", 5, "sum");
  sdk.aggregateAdd("coins", 10, "sum");
  sdk.aggregateAdd("latency", 20, "average");
  sdk.aggregateAdd("latency", 40, "average");
  sdk.aggregateAdd("weapons", "sword", "frequency");
  sdk.aggregateAdd("weapons", "bow", "frequency");
  sdk.aggregateAdd("weapons", "sword", "frequency");

  assert.equal(sdk.aggregatePop("coins"), 15);
  assert.equal(sdk.aggregatePop("coins"), undefined);

  const all = sdk.aggregateGetAll(true);
  assert.equal(all.latency, 30);
  assert.deepEqual(all.weapons, [
    { item: "sword", count: 2 },
    { item: "bow", count: 1 },
  ]);
  assert.deepEqual(sdk.aggregateGetAll(false), {});

  sdk.destroy();
}));

test("attachPhaser hooks scene transitions and canvas cleanly", withMockFetch(async () => {
  const sdk = new LogLudoClient({
    gameId: "game_phaser_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
  });
  sdk.init();

  const makeEmitter = () => {
    const handlers = new Map();
    return {
      on(ev, fn) {
        if (!handlers.has(ev)) handlers.set(ev, []);
        handlers.get(ev).push(fn);
      },
      once(ev, fn) {
        this.on(ev, fn);
      },
      off(ev, fn) {
        const list = handlers.get(ev) || [];
        handlers.set(ev, list.filter((f) => f !== fn));
      },
      emit(ev) {
        for (const fn of handlers.get(ev) || []) fn();
      },
    };
  };

  const scene1Events = makeEmitter();
  const scene2Events = makeEmitter();
  const gameEvents = makeEmitter();

  const mockPhaserGame = {
    canvas: { width: 800, height: 600, toDataURL: () => "data:image/png;base64,AA==" },
    config: { gameVersion: "3.0.1" },
    events: gameEvents,
    scene: {
      scenes: [
        { sys: { settings: { key: "BootScene" }, events: scene1Events, isActive: () => true } },
        { sys: { settings: { key: "Level1Scene" }, events: scene2Events, isActive: () => false } },
      ],
    },
  };

  const detach = sdk.attachPhaser(mockPhaserGame);
  assert.equal(sdk.framework, "Phaser");

  scene2Events.emit("start");
  assert.equal(sdk.getLink("any"), undefined);

  detach();
  sdk.destroy();
}));

test("experiments evaluate deterministically and retroactively tag buffered events", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    if (String(url).includes("/experiments")) {
      return new Response(
        JSON.stringify({
          success: true,
          experiments: ["boss_hp_buff"],
          flags: { boss_hp_buff: true, fast_spawn: false },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    return new Response(JSON.stringify({ status: "batch_queued" }), { status: 202 });
  };

  try {
    const sdk = new LogLudoClient({
      gameId: "game_exp_test",
      autoFlush: false,
      autoPerformance: false,
      captureCrashes: false,
    });
    sdk.init();

    // Wait for async fetchExperiments from init()
    await new Promise((resolve) => sdk.whenExperimentsReady(resolve, 1000));
    assert.equal(sdk.isExperimentsReady(), true);
    assert.equal(sdk.experiment("boss_hp_buff", false), true);
    assert.equal(sdk.experiment("fast_spawn", true), false);

    sdk.destroy();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("standalone logludo.esm.js and logludo.iife.js bundles work as drop-ins", async () => {
  const esmMod = await import("../dist/logludo.esm.js");
  assert.ok(esmMod.LOGLUDO);
  assert.equal(typeof esmMod.LOGLUDO.sendEvent, "function");

  const fs = await import("node:fs");
  const vm = await import("node:vm");
  const iifeCode = fs.readFileSync(new URL("../dist/logludo.iife.js", import.meta.url), "utf8");
  const sandbox = {
    globalThis: {},
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    WeakMap,
    Promise,
    Error,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(iifeCode, sandbox);
  assert.ok(sandbox.LOGLUDO);
  assert.equal(typeof sandbox.LOGLUDO.sendEvent, "function");
  assert.equal(typeof sandbox.LOGLUDO.attachPhaser, "function");
});

test("enterScene emits a scene_exit with a duration and is idempotent", async () => {
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ status: "batch_queued" }), { status: 202 });
  };

  try {
    const sdk = new LogLudoClient({
      gameId: "game_scene_test",
      autoFlush: false,
      autoPerformance: false,
      captureCrashes: false,
      initialScene: "menu",
    });
    sdk.init();

    // Scenes shorter than 0.2s are intentionally not emitted as scene_exit.
    await new Promise((resolve) => setTimeout(resolve, 220));

    sdk.enterScene("level_1");
    assert.equal(sdk.getQueuedEventCount(), 3); // session_start + scene_exit + scene_enter

    // Re-entering the same scene must not emit another transition
    sdk.enterScene("level_1");
    assert.equal(sdk.getQueuedEventCount(), 3);

    await sdk.flush(true);

    const events = requests[0].body;
    const exitEvent = events.find((e) => e.payload.action === "scene_exit");
    assert.ok(exitEvent);
    assert.equal(exitEvent.event_name, "gameplay");
    assert.equal(exitEvent.payload.room_name, "menu");
    assert.equal(exitEvent.payload.next_scene, "level_1");
    assert.equal(exitEvent.payload.is_session_exit, false);
    assert.equal(typeof exitEvent.payload.duration_seconds, "number");

    const enterEvent = events.find((e) => e.payload.action === "scene_enter");
    assert.ok(enterEvent);
    assert.equal(enterEvent.event_name, "gameplay");
    assert.equal(enterEvent.payload.room_name, "level_1");
    assert.equal(enterEvent.payload.scene_name, "level_1");
    assert.equal(enterEvent.payload.previous_scene, "menu");

    sdk.destroy();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("identify attaches user_id and traits to subsequent events", withMockFetch(async () => {
  const sdk = new LogLudoClient({
    gameId: "game_identify_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
  });
  sdk.init();
  sdk.identify("player_42", { plan: "pro", country_code: "PT" });
  sdk.sendEvent("gameplay", { action: "level_start" });

  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ status: "batch_queued" }), { status: 202 });
  };
  try {
    await sdk.flush(true);
  } finally {
    globalThis.fetch = originalFetch;
  }

  const levelStart = requests[0].body.find((e) => e.payload.action === "level_start");
  assert.ok(levelStart);
  assert.equal(levelStart.payload.user_id, "player_42");
  assert.equal(levelStart.payload.plan, "pro");
  assert.equal(levelStart.payload.country_code, "PT");

  sdk.destroy();
}));

test("loop spam guard blocks runaway events and purges the unflushed buffer", withMockFetch(async () => {
  const sdk = new LogLudoClient({
    gameId: "game_spam_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
  });
  sdk.init();

  let accepted = 0;
  let blocked = 0;
  // Distinct payloads so canonical deduplication never masks the spam guard.
  for (let i = 0; i < 30; i++) {
    if (sdk.sendEvent("gameplay", { action: "tick", frame: i })) accepted += 1;
    else blocked += 1;
  }

  assert.equal(accepted, 12);
  assert.equal(blocked, 18);
  // Only session_start should survive the purged buffer.
  assert.equal(sdk.getQueuedEventCount(), 1);

  sdk.destroy();
}));

test("captureScene uploads PNG tiles plus a manifest to /capture", async () => {
  const requests = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    requests.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ status: "ok" }), { status: 200 });
  };

  try {
    const sdk = new LogLudoClient({
      gameId: "game_capture_test",
      gameVersion: "3.2.1",
      apiUrl: "https://api.logludo.com/v0",
      autoFlush: false,
      autoPerformance: false,
      captureCrashes: false,
    });
    sdk.init();
    sdk.configure({
      canvas: { width: 640, height: 480, toDataURL: () => "data:image/png;base64,QUJD" },
    });

    const ok = await sdk.captureScene({ sceneName: "level_1", tileSize: 3000 });
    assert.equal(ok, true);

    const tileCall = requests.find((r) => r.body.image_base64);
    assert.ok(tileCall);
    assert.equal(tileCall.url, "https://api.logludo.com/v0/capture");
    assert.equal(tileCall.body.image_base64, "QUJD");
    assert.equal(tileCall.body.game_id, "game_capture_test");
    assert.equal(tileCall.body.room_name, "level_1");

    const manifestCall = requests.find((r) => r.body.manifest);
    assert.ok(manifestCall);
    assert.deepEqual(manifestCall.body.manifest, {
      width: 640,
      height: 480,
      tileSize: 3000,
      columns: 1,
      rows: 1,
    });

    sdk.destroy();
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("explicit flushIntervalMs survives init() auto-tuning", () => {
  const custom = new LogLudoClient({
    gameId: "game_flush_interval_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
    flushIntervalMs: 1500,
  });
  custom.init();
  assert.equal(custom.getFlushIntervalMs(), 1500);
  custom.destroy();

  const autoTuned = new LogLudoClient({
    gameId: "game_flush_interval_auto_test",
    autoFlush: false,
    autoPerformance: false,
    captureCrashes: false,
  });
  autoTuned.init();
  // No explicit interval -> dev (2000) or production (5000) default.
  assert.ok([2000, 5000].includes(autoTuned.getFlushIntervalMs()));
  autoTuned.destroy();
});

test("IIFE build auto-initializes when a Game ID is pre-injected", async () => {
  const fs = await import("node:fs");
  const vm = await import("node:vm");

  const rawIife = fs.readFileSync(new URL("../dist/logludo.iife.js", import.meta.url), "utf8");
  const injected = rawIife.replace(/__LOGLUDO_INJECT_GAME_ID_HERE__/g, "game_auto_init_777");
  assert.notEqual(injected, rawIife, "IIFE bundle should contain the injectable placeholder");

  const noop = () => {};
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    addEventListener: noop,
    removeEventListener: noop,
    Math,
    Date,
    JSON,
    Number,
    String,
    Boolean,
    Array,
    Object,
    Map,
    Set,
    WeakMap,
    Promise,
    Error,
    Blob,
    URL,
    TextEncoder,
    document: {
      readyState: "complete",
      title: "Arcade Demo",
      addEventListener: noop,
      removeEventListener: noop,
      visibilityState: "visible",
      querySelector: () => null,
      querySelectorAll: () => [],
      createElement: () => ({ getContext: () => null }),
    },
    navigator: { userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/120" },
    location: {
      hostname: "arcade.example.com",
      protocol: "https:",
      href: "https://arcade.example.com/play",
      search: "",
    },
  };
  sandbox.window = sandbox;

  vm.runInNewContext(injected, sandbox);

  assert.ok(sandbox.LOGLUDO, "window.LOGLUDO should be exposed");
  assert.equal(sandbox.LOGLUDO.initialized, true, "auto-init should run on script evaluation");
  assert.equal(sandbox.LOGLUDO.framework, "Vanilla");
  assert.ok(sandbox.LOGLUDO.getQueuedEventCount() >= 1, "session_start should be buffered");
  assert.equal(sandbox.LogLudo, sandbox.LOGLUDO, "window.LogLudo alias should be present");
  sandbox.LOGLUDO.destroy();
});

