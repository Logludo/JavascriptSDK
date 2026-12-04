/* @logludo/sdk v1.0.0 | Zero-Dependency JavaScript Game Analytics SDK | https://logludo.com */
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  DEFAULT_API_URL: () => DEFAULT_API_URL,
  LOGLUDO: () => LOGLUDO,
  LogLudoClient: () => LogLudoClient,
  SDK_VERSION: () => SDK_VERSION,
  default: () => index_default,
  detectDevMode: () => detectDevMode,
  detectEnvironment: () => detectEnvironment,
  detectFramework: () => detectFramework,
  formatCoord: () => formatCoord,
  minifyPath: () => minifyPath
});
module.exports = __toCommonJS(index_exports);

// src/capture.ts
function resolveTargetCanvas(explicit) {
  if (typeof explicit === "function") {
    try {
      const resolved = explicit();
      if (resolved && typeof resolved.toDataURL === "function") return resolved;
    } catch {
    }
  } else if (typeof explicit === "string") {
    if (typeof document === "undefined") return null;
    try {
      const el = document.querySelector(explicit);
      if (el && el.tagName === "CANVAS") return el;
    } catch {
    }
  } else if (explicit && typeof explicit.toDataURL === "function") {
    return explicit;
  }
  if (typeof document === "undefined") return null;
  const canvases = Array.from(document.querySelectorAll("canvas"));
  if (canvases.length === 0) return null;
  let best = null;
  let bestArea = -1;
  for (const canvas of canvases) {
    const rect = canvas.getBoundingClientRect();
    const area = (rect.width || canvas.width || 0) * (rect.height || canvas.height || 0);
    if (area > bestArea) {
      bestArea = area;
      best = canvas;
    }
  }
  return best || canvases[0];
}
function canvasSliceToBase64(source, sx, sy, sw, sh) {
  if (sx === 0 && sy === 0 && sw === source.width && sh === source.height) {
    const dataUrl2 = source.toDataURL("image/png");
    const idx2 = dataUrl2.indexOf(",");
    return idx2 !== -1 ? dataUrl2.slice(idx2 + 1) : dataUrl2;
  }
  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = sw;
  tileCanvas.height = sh;
  const ctx = tileCanvas.getContext("2d");
  if (!ctx) {
    const dataUrl2 = source.toDataURL("image/png");
    const idx2 = dataUrl2.indexOf(",");
    return idx2 !== -1 ? dataUrl2.slice(idx2 + 1) : dataUrl2;
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  const dataUrl = tileCanvas.toDataURL("image/png");
  const idx = dataUrl.indexOf(",");
  return idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
}
async function captureAndUploadCanvas(params) {
  const { canvas, apiUrl, gameId, gameVersion, sceneName } = params;
  const tileSize = Math.max(256, params.tileSize || 3e3);
  const width = canvas.width || 1;
  const height = canvas.height || 1;
  const cols = Math.max(1, Math.ceil(width / tileSize));
  const rows = Math.max(1, Math.ceil(height / tileSize));
  const captureUrl = `${apiUrl.replace(/\/+$/, "")}/capture`;
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const sx = tx * tileSize;
      const sy = ty * tileSize;
      const sw = Math.min(tileSize, width - sx);
      const sh = Math.min(tileSize, height - sy);
      const base64 = canvasSliceToBase64(canvas, sx, sy, sw, sh);
      const tilePayload = {
        game_id: gameId,
        game_version: gameVersion,
        room_name: sceneName,
        image_base64: base64,
        tile_x: tx,
        tile_y: ty
      };
      const res = await fetch(captureUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tilePayload)
      });
      if (!res.ok) {
        return false;
      }
    }
  }
  const manifestPayload = {
    game_id: gameId,
    game_version: gameVersion,
    room_name: sceneName,
    manifest: {
      width,
      height,
      tileSize,
      columns: cols,
      rows
    }
  };
  const manifestRes = await fetch(captureUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(manifestPayload)
  });
  return manifestRes.ok;
}

// src/environment.ts
function detectDevMode(explicitDebug, explicitBuildType) {
  if (explicitBuildType === "run") return true;
  if (explicitBuildType === "build") return false;
  if (typeof explicitDebug === "boolean") return explicitDebug;
  try {
    if (typeof globalThis !== "undefined") {
      const loc = globalThis.location;
      if (loc) {
        const host = (loc.hostname || "").toLowerCase();
        if (host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host === "0.0.0.0" || host.endsWith(".local") || loc.protocol === "file:") {
          return true;
        }
        if (typeof loc.search === "string" && /[?&]logludo_dev=(1|true)/i.test(loc.search)) {
          return true;
        }
        if (host.length > 0) {
          return false;
        }
      }
      const proc = globalThis.process;
      if (proc?.env?.NODE_ENV && proc.env.NODE_ENV !== "production") {
        return true;
      }
    }
  } catch {
  }
  return false;
}
function parseBrowserName(ua) {
  const lower = ua.toLowerCase();
  if (lower.includes("electron")) return "Electron";
  if (lower.includes("edg/") || lower.includes("edge/")) return "Edge";
  if (lower.includes("opr/") || lower.includes("opera")) return "Opera";
  if (lower.includes("chrome/") || lower.includes("crios/")) return "Chrome";
  if (lower.includes("firefox/") || lower.includes("fxios/")) return "Firefox";
  if (lower.includes("safari/")) {
    return /iphone|ipad|ipod|mobile/i.test(ua) ? "Mobile Safari" : "Safari";
  }
  if (lower.includes("msie") || lower.includes("trident/")) return "IE";
  return "Unknown";
}
function parseOsName(ua, platformHint) {
  const source = `${platformHint || ""} ${ua}`.toLowerCase();
  if (/iphone|ipad|ipod|ios/.test(source)) return "iOS";
  if (/android/.test(source)) return "Android";
  if (/cros/.test(source)) return "ChromeOS";
  if (/win/.test(source)) return "Windows";
  if (/mac|darwin/.test(source)) return "macOS";
  if (/linux|x11/.test(source)) return "Linux";
  return "Unknown";
}
function detectEnvironment() {
  const fallback = {
    platform: "Web",
    clientType: "Web",
    osInfo: "Unknown",
    deviceModel: "Unknown",
    domain: "",
    url: ""
  };
  if (typeof globalThis === "undefined") return fallback;
  const g = globalThis;
  const nav = g.navigator;
  const loc = g.location;
  const ua = nav?.userAgent || "";
  const uaPlatform = nav?.userAgentData?.platform || nav?.platform || "";
  const isElectron = ua.includes("Electron") || Boolean(g.process?.versions?.electron);
  const isTauri = Boolean(g.__TAURI__ || g.__TAURI_INTERNALS__);
  const isNwjs = Boolean(g.nw);
  const capacitor = g.Capacitor;
  const isCapacitorNative = Boolean(capacitor?.isNativePlatform && capacitor.isNativePlatform());
  const isCordova = Boolean(g.cordova);
  const osInfo = parseOsName(ua, uaPlatform);
  let deviceModel = ua ? parseBrowserName(ua) : "Node.js";
  let platform = "Web";
  let clientType = "Web";
  if (isElectron || isTauri || isNwjs) {
    platform = osInfo !== "Unknown" ? osInfo : "Desktop";
    clientType = "Desktop";
    if (isElectron) deviceModel = "Electron";
    else if (isTauri) deviceModel = "Tauri";
  } else if (isCapacitorNative || isCordova) {
    const capPlat = capacitor?.getPlatform?.();
    if (capPlat === "ios" || osInfo === "iOS") {
      platform = "iOS";
      clientType = "Mobile";
    } else if (capPlat === "android" || osInfo === "Android") {
      platform = "Android";
      clientType = "Mobile";
    } else {
      platform = osInfo;
      clientType = "Mobile";
    }
  } else if (!loc && typeof g.process !== "undefined") {
    platform = "Desktop";
    clientType = "Desktop";
    const nodeProc = g.process;
    if (nodeProc.platform === "darwin") fallback.osInfo = "macOS";
    else if (nodeProc.platform === "win32") fallback.osInfo = "Windows";
    else if (nodeProc.platform === "linux") fallback.osInfo = "Linux";
    return {
      ...fallback,
      platform: fallback.osInfo !== "Unknown" ? fallback.osInfo : "Desktop",
      clientType: "Desktop",
      deviceModel: "Node.js"
    };
  }
  let domain = "";
  let url = "";
  if (loc) {
    if (loc.hostname) domain = loc.hostname;
    if (loc.href && (loc.protocol === "http:" || loc.protocol === "https:")) {
      url = loc.href;
    }
  }
  return {
    platform,
    clientType,
    osInfo,
    deviceModel,
    domain,
    url
  };
}
function detectFramework(explicitFramework) {
  if (explicitFramework && explicitFramework.trim()) {
    return explicitFramework.trim();
  }
  if (typeof globalThis === "undefined") return "Vanilla";
  const g = globalThis;
  if (g.Phaser) return "Phaser";
  if (g.PIXI) return "PixiJS";
  if (g.THREE) return "Three.js";
  if (g.BABYLON) return "Babylon.js";
  if (g.kaplay || g.kaboom) return "KAPLAY";
  if (g.ex && typeof g.ex.Engine === "function") return "Excalibur";
  if (g.pc && typeof g.pc.Application === "function") return "PlayCanvas";
  return "Vanilla";
}

// src/path.ts
function formatCoord(val) {
  const t = Math.round(val * 10);
  if (t === 0) return "0";
  const neg = t < 0;
  const absT = Math.abs(t);
  const whole = Math.floor(absT / 10);
  const frac = absT % 10;
  const str = frac === 0 ? String(whole) : `${whole}.${frac}`;
  return neg ? `-${str}` : str;
}
function minifyPath(rawPath, ax = 0, ay = 0, curX, curY, maxPoints = 0) {
  if (!Array.isArray(rawPath)) return "";
  const rawLen = rawPath.length;
  const startIdx = maxPoints > 0 && rawLen > maxPoints ? rawLen - maxPoints : 0;
  const pxArr = [];
  const pyArr = [];
  let lastX = 0;
  let lastY = 0;
  for (let i = startIdx; i < rawLen; i++) {
    const p = rawPath[i];
    if (!Array.isArray(p) || p.length < 2) continue;
    const rawX = Number(p[0]);
    const rawY = Number(p[1]);
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) continue;
    const px = rawX - ax;
    const py = rawY - ay;
    if (pxArr.length === 0 || Math.abs(px - lastX) >= 0.75 || Math.abs(py - lastY) >= 0.75) {
      pxArr.push(px);
      pyArr.push(py);
      lastX = px;
      lastY = py;
    }
  }
  if (typeof curX === "number" && typeof curY === "number" && Number.isFinite(curX) && Number.isFinite(curY)) {
    if (pxArr.length === 0 || Math.abs(curX - lastX) >= 0.75 || Math.abs(curY - lastY) >= 0.75) {
      pxArr.push(curX);
      pyArr.push(curY);
    }
  }
  const n = pxArr.length;
  if (n < 2) return "";
  const keep = new Array(n).fill(false);
  keep[0] = true;
  keep[n - 1] = true;
  if (n > 2) {
    const stack = [[0, n - 1]];
    const epsSq = 2.25;
    while (stack.length > 0) {
      const seg = stack.pop();
      const i0 = seg[0];
      const i1 = seg[1];
      if (i1 - i0 <= 1) continue;
      const x0 = pxArr[i0];
      const y0 = pyArr[i0];
      const x1 = pxArr[i1];
      const y1 = pyArr[i1];
      const dx = x1 - x0;
      const dy = y1 - y0;
      const lenSq = dx * dx + dy * dy;
      let maxDSq = -1;
      let maxIdx = -1;
      for (let j = i0 + 1; j < i1; j++) {
        const qx = pxArr[j];
        const qy = pyArr[j];
        let dSq;
        if (lenSq <= 1e-4) {
          const ox = qx - x0;
          const oy = qy - y0;
          dSq = ox * ox + oy * oy;
        } else {
          let t = ((qx - x0) * dx + (qy - y0) * dy) / lenSq;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
          const ox = qx - (x0 + t * dx);
          const oy = qy - (y0 + t * dy);
          dSq = ox * ox + oy * oy;
        }
        if (dSq > maxDSq) {
          maxDSq = dSq;
          maxIdx = j;
        }
      }
      if (maxDSq > epsSq && maxIdx !== -1) {
        keep[maxIdx] = true;
        stack.push([i0, maxIdx]);
        stack.push([maxIdx, i1]);
      }
    }
  }
  const parts = [];
  for (let k = 0; k < n; k++) {
    if (keep[k]) {
      parts.push(`${formatCoord(pxArr[k])},${formatCoord(pyArr[k])}`);
    }
  }
  return parts.join(";");
}

// src/storage.ts
function createSafeStorage() {
  const memory = /* @__PURE__ */ new Map();
  let browserStorage = null;
  try {
    if (typeof globalThis !== "undefined" && "localStorage" in globalThis && globalThis.localStorage) {
      const testKey = "__logludo_storage_probe__";
      globalThis.localStorage.setItem(testKey, "1");
      globalThis.localStorage.removeItem(testKey);
      browserStorage = globalThis.localStorage;
    }
  } catch {
    browserStorage = null;
  }
  return {
    getItem(key) {
      if (browserStorage) {
        try {
          const val = browserStorage.getItem(key);
          if (val !== null) return val;
        } catch {
        }
      }
      return memory.has(key) ? memory.get(key) : null;
    },
    setItem(key, value) {
      memory.set(key, value);
      if (browserStorage) {
        try {
          browserStorage.setItem(key, value);
        } catch {
        }
      }
    },
    removeItem(key) {
      memory.delete(key);
      if (browserStorage) {
        try {
          browserStorage.removeItem(key);
        } catch {
        }
      }
    }
  };
}

// src/client.ts
var SDK_VERSION = "js-1.0.1";
var DEFAULT_API_URL = "https://api.logludo.com/v0";
var GAME_ID_PLACEHOLDER = "__LOGLUDO_INJECT_GAME_ID_HERE__";
var ALLOWED_CATEGORIES = /* @__PURE__ */ new Set([
  "session_start",
  "session_end",
  "error",
  "progression",
  "monetization",
  "gameplay",
  "design",
  "performance"
]);
function getTodayUtcDateStr(nowSec) {
  const d = new Date(nowSec * 1e3);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  return `${y}-${m}-${day}`;
}
function isGameIdValid(id) {
  if (typeof id !== "string") return false;
  const trimmed = id.trim();
  return trimmed.length > 0 && !trimmed.includes("INJECT_GAME_ID");
}
function clonePayload(src) {
  if (!src || typeof src !== "object") return {};
  const copy = { ...src };
  if (src.scenelytics && typeof src.scenelytics === "object") {
    copy.scenelytics = { ...src.scenelytics };
  }
  return copy;
}
function extractTargetCoords(target) {
  if (!target || typeof target === "string") return null;
  const obj = target;
  if (typeof obj.x === "number" && typeof obj.y === "number" && Number.isFinite(obj.x) && Number.isFinite(obj.y)) {
    return { x: obj.x, y: obj.y };
  }
  if (obj.position && typeof obj.position.x === "number" && typeof obj.position.y === "number" && Number.isFinite(obj.position.x) && Number.isFinite(obj.position.y)) {
    return { x: obj.position.x, y: obj.position.y };
  }
  return null;
}
var LogLudoClient = class {
  constructor(initialOptions) {
    this.initialized = false;
    this.sessionId = "";
    this.deviceId = "";
    this.bucket = 1;
    this.daysSinceInstall = 0;
    this.sessionCount = 0;
    this.activeMask = 0;
    this.firstOpenDate = 0;
    this.installTime = 0;
    this.isFirstSessionToday = false;
    this.isDev = false;
    this.framework = "Vanilla";
    this._completedFunnelSteps = [];
    this._completedFunnelDropoffs = [];
    this._eventBuffer = [];
    this._bufferRaws = [];
    this._inFlightBatchCount = 0;
    this._isFlushing = false;
    this._flushQueued = false;
    this._flushQueuedForce = false;
    this._offlineDirty = false;
    this._retryAfterTime = 0;
    this._retryBackoffMs = 0;
    this._recentEventHistory = [];
    this._dedupHistoryLimit = 32;
    this._dedupWarnedAt = -99999;
    this._frame = 0;
    this._spamTracker = /* @__PURE__ */ new Map();
    this._pathCallTracker = /* @__PURE__ */ new Map();
    this._rateWarnedAt = -99999;
    this._eventsThisSecond = 0;
    this._lastEventSecond = 0;
    this._lastFlushTime = 0;
    this._gameIdWarned = false;
    this._activeExperiments = [];
    this._experimentFlags = {};
    this._experimentsLoaded = false;
    this._experimentReadyCallbacks = [];
    this._experimentWarned = /* @__PURE__ */ new Set();
    this._expTimeoutHandle = null;
    this._trackedPaths = /* @__PURE__ */ new Map();
    this._targetKeyMap = /* @__PURE__ */ new WeakMap();
    this._targetKeySeq = 0;
    this._activeLinks = /* @__PURE__ */ new Map();
    this._linkSeq = 0;
    this._aggregates = /* @__PURE__ */ new Map();
    this._sessionStartTimeMs = Date.now();
    this._currentSceneName = "main";
    this._currentSceneExplicit = false;
    this._sceneEnterTimeMs = Date.now();
    this._scenePingSent = false;
    this._lastScenePingMs = 0;
    this._sessionEnded = false;
    this._networkWarnedAt = 0;
    this._fpsSamples = [];
    this._lastRafTime = 0;
    this._rafId = null;
    this._flushTimer = null;
    this._offlineSaveTimer = null;
    this._cleanupListeners = [];
    this._explicitFlushInterval = false;
    this._storage = createSafeStorage();
    const isBrowser = typeof window !== "undefined" && typeof document !== "undefined";
    this._options = {
      apiUrl: DEFAULT_API_URL,
      gameId: GAME_ID_PLACEHOLDER,
      gameVersion: "1.0.0",
      logLevel: "info",
      captureCrashes: true,
      autoPerformance: true,
      performanceDelayMs: 1e4,
      performanceIntervalMs: 0,
      captureHotkeysEnabled: true,
      captureRequireModifier: true,
      autoFlush: true,
      batchLimit: isBrowser ? 4 : 10,
      flushIntervalMs: 5e3,
      dedupWindowMs: 2e3,
      defaultExperimentPercentage: 50,
      autoFlushOnSceneChange: false,
      storagePrefix: "logludo",
      anchorX: 0,
      anchorY: 0
    };
    if (initialOptions) {
      this._applyOptions(initialOptions);
    }
  }
  _logRank(level) {
    switch (level) {
      case "silent":
        return 0;
      case "errors":
        return 1;
      case "info":
        return 2;
      case "verbose":
        return 3;
      default:
        return 2;
    }
  }
  _log(level, message, ...args) {
    if (!this.isDev && level !== "errors") return;
    if (this._logRank(this._options.logLevel) < this._logRank(level)) return;
    if (level === "errors") {
      console.error(message, ...args);
    } else {
      console.log(message, ...args);
    }
  }
  /**
   * Upload failures are expected in flaky networks, `file://` previews, and ad
   * blockers. They must never spam console.error every flush cycle: log at info
   * level (dev-only) and at most once per 15 seconds. Events stay buffered and are
   * retried with exponential backoff by `_markFlushFailed`.
   */
  _warnUploadFailure(message) {
    const now = Date.now();
    if (now - this._networkWarnedAt < 15e3) return;
    this._networkWarnedAt = now;
    this._log("info", message);
  }
  _storageKey(name) {
    const gid = isGameIdValid(this._options.gameId) ? this._options.gameId : "default";
    return `${this._options.storagePrefix}_${name}_${gid}`;
  }
  _applyOptions(options) {
    const gameId = options.gameId ?? options.game_ID;
    if (typeof gameId === "string" && gameId.trim()) {
      this._options.gameId = gameId.trim();
    }
    const apiUrl = options.apiUrl ?? options.api_url;
    if (typeof apiUrl === "string" && apiUrl.trim()) {
      this._options.apiUrl = apiUrl.trim().replace(/\/+$/, "");
    }
    const gameVersion = options.gameVersion ?? options.appVersion;
    if (typeof gameVersion === "string" && gameVersion.trim()) {
      this._options.gameVersion = gameVersion.trim();
    }
    const logLevel = options.logLevel ?? options.log_level;
    if (logLevel) {
      this._options.logLevel = logLevel;
    }
    if (typeof options.debug === "boolean") {
      this._options.explicitDebug = options.debug;
    }
    if (options.buildType) {
      this._options.explicitBuildType = options.buildType;
    }
    if (typeof options.framework === "string" && options.framework.trim()) {
      this._options.explicitFramework = options.framework.trim();
    }
    const captureCrashes = options.captureCrashes ?? options.capture_crashes;
    if (typeof captureCrashes === "boolean") {
      this._options.captureCrashes = captureCrashes;
    }
    if (typeof options.autoPerformance === "boolean") {
      this._options.autoPerformance = options.autoPerformance;
    }
    if (typeof options.performanceDelayMs === "number") {
      this._options.performanceDelayMs = Math.max(0, options.performanceDelayMs);
    }
    if (typeof options.performanceIntervalMs === "number") {
      this._options.performanceIntervalMs = Math.max(0, options.performanceIntervalMs);
    }
    if (typeof options.captureHotkeysEnabled === "boolean") {
      this._options.captureHotkeysEnabled = options.captureHotkeysEnabled;
    }
    if (typeof options.captureRequireModifier === "boolean") {
      this._options.captureRequireModifier = options.captureRequireModifier;
    }
    if (options.canvas !== void 0) {
      this._options.canvas = options.canvas;
    }
    if (typeof options.initialScene === "string" && options.initialScene.trim()) {
      this._currentSceneName = options.initialScene.trim();
      this._currentSceneExplicit = true;
    }
    if (typeof options.autoFlush === "boolean") {
      this._options.autoFlush = options.autoFlush;
    }
    if (typeof options.batchLimit === "number" && options.batchLimit > 0) {
      this._options.batchLimit = Math.floor(options.batchLimit);
    }
    if (typeof options.flushIntervalMs === "number" && options.flushIntervalMs >= 250) {
      this._options.flushIntervalMs = Math.floor(options.flushIntervalMs);
      this._explicitFlushInterval = true;
    }
    if (typeof options.dedupWindowMs === "number" && options.dedupWindowMs >= 0) {
      this._options.dedupWindowMs = Math.floor(options.dedupWindowMs);
    }
    if (typeof options.defaultExperimentPercentage === "number") {
      this._options.defaultExperimentPercentage = Math.max(0, Math.min(100, options.defaultExperimentPercentage));
    }
    if (typeof options.autoFlushOnSceneChange === "boolean") {
      this._options.autoFlushOnSceneChange = options.autoFlushOnSceneChange;
    }
    if (options.sessionStartPayload && typeof options.sessionStartPayload === "object") {
      this._options.sessionStartPayload = { ...options.sessionStartPayload };
    }
    if (typeof options.userId === "string" && options.userId.trim()) {
      this._options.userId = options.userId.trim();
    }
    if (typeof options.storagePrefix === "string" && options.storagePrefix.trim()) {
      this._options.storagePrefix = options.storagePrefix.trim();
    }
    if (typeof options.anchorX === "number" && Number.isFinite(options.anchorX)) {
      this._options.anchorX = options.anchorX;
    }
    if (typeof options.anchorY === "number" && Number.isFinite(options.anchorY)) {
      this._options.anchorY = options.anchorY;
    }
  }
  configure(options) {
    const wasConfigured = isGameIdValid(this._options.gameId);
    this._applyOptions(options);
    this.isDev = detectDevMode(this._options.explicitDebug, this._options.explicitBuildType);
    this.framework = detectFramework(this._options.explicitFramework);
    if (this.initialized && !wasConfigured && isGameIdValid(this._options.gameId)) {
      this._gameIdWarned = false;
      this._loadOrCreateDeviceData(Math.floor(Date.now() / 1e3));
      for (const envItem of this._eventBuffer) {
        if (!isGameIdValid(envItem.game_id)) {
          envItem.game_id = this._options.gameId;
        }
      }
      this.saveDeviceData();
      void this.fetchExperiments();
      if (this._eventBuffer.length > 0 && this._options.autoFlush) {
        void this.flush(false);
      }
    }
    return this;
  }
  init(options) {
    if (options) {
      this._applyOptions(options);
    }
    if (this.initialized) {
      return this;
    }
    this.initialized = true;
    this._sessionEnded = false;
    this.isDev = detectDevMode(this._options.explicitDebug, this._options.explicitBuildType);
    this.framework = detectFramework(this._options.explicitFramework);
    if (!this._explicitFlushInterval) {
      this._options.flushIntervalMs = this.isDev ? 2e3 : 5e3;
    }
    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1e3);
    this._sessionStartTimeMs = nowMs;
    this._sceneEnterTimeMs = nowMs;
    this._scenePingSent = false;
    this._lastScenePingMs = 0;
    this._lastFlushTime = nowMs;
    this._recentEventHistory = [];
    this._bufferRaws = [];
    this._spamTracker.clear();
    this._pathCallTracker.clear();
    this._retryAfterTime = 0;
    this._retryBackoffMs = 0;
    if (!options?.initialScene && typeof document !== "undefined" && document.title) {
      this._currentSceneName = document.title.trim() || "main";
      this._currentSceneExplicit = false;
    }
    const randSuffix = Math.floor(Math.random() * 1e6);
    this.sessionId = `sess_${nowSec}_${nowMs % 1e5}_${randSuffix}`;
    this._loadOfflineBuffer();
    this._loadOrCreateDeviceData(nowSec);
    if (!isGameIdValid(this._options.gameId) && !this._gameIdWarned) {
      this._gameIdWarned = true;
      this._log(
        "errors",
        ">> LOGLUDO WARNING: gameId is not configured. Pass { gameId: '...' } to LOGLUDO.init(). Telemetry uploads are paused until configured."
      );
    }
    this._loadCachedExperiments();
    void this.fetchExperiments();
    this._flushPendingCrashFromStorage();
    this._attachBrowserListeners();
    this._startTimers();
    this._ensureRafLoop();
    const envInfo = detectEnvironment();
    this.sendEvent("session_start", {
      app_version: this._options.gameVersion,
      sdk_version: SDK_VERSION,
      sdk_engine: "JavaScript",
      framework: this.framework,
      platform: envInfo.platform,
      client_type: envInfo.clientType,
      os_info: envInfo.osInfo,
      device_model: envInfo.deviceModel,
      ...envInfo.domain ? { domain: envInfo.domain } : {},
      ...envInfo.url ? { url: envInfo.url } : {},
      days_since_install: this.daysSinceInstall,
      test_bucket: this.bucket,
      session_count: this.sessionCount,
      active_mask: this.activeMask,
      first_open_date: this.firstOpenDate,
      is_first_session_today: this.isFirstSessionToday,
      scene_name: this._currentSceneName,
      ...this._options.sessionStartPayload || {}
    });
    return this;
  }
  _loadOfflineBuffer() {
    const raw = this._storage.getItem(this._storageKey("offline"));
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const sliced = parsed.length > 400 ? parsed.slice(parsed.length - 400) : parsed;
        this._eventBuffer = sliced.filter(
          (e) => Boolean(e && typeof e === "object" && typeof e.event_name === "string")
        );
        this._bufferRaws = new Array(this._eventBuffer.length).fill("");
        this._offlineDirty = this._eventBuffer.length > 0;
      }
    } catch {
    }
  }
  _loadOrCreateDeviceData(nowSec) {
    const todayStr = getTodayUtcDateStr(nowSec);
    let reset = false;
    this.installTime = nowSec;
    const raw = this._storage.getItem(this._storageKey("device"));
    if (raw) {
      try {
        const data = JSON.parse(raw);
        if (isGameIdValid(this._options.gameId) && data.game_id && isGameIdValid(data.game_id) && data.game_id !== this._options.gameId) {
          reset = true;
        } else {
          if (typeof data.bucket === "number") this.bucket = data.bucket;
          if (typeof data.device_id === "string") this.deviceId = data.device_id;
          if (typeof data.install_time === "number") this.installTime = data.install_time;
          if (typeof data.session_count === "number") this.sessionCount = data.session_count;
          if (typeof data.active_mask === "number") this.activeMask = data.active_mask;
          if (typeof data.first_open_date === "number") this.firstOpenDate = data.first_open_date;
          this._completedFunnelSteps = Array.isArray(data.completed_funnel_steps) ? data.completed_funnel_steps.map(String) : [];
          this._completedFunnelDropoffs = Array.isArray(data.completed_funnel_dropoffs) ? data.completed_funnel_dropoffs.map(String) : [];
          if (!Number.isFinite(this.firstOpenDate) || this.firstOpenDate < 1e9) {
            this.firstOpenDate = nowSec;
          }
          this.isFirstSessionToday = data.last_session_date !== todayStr;
        }
      } catch {
        reset = true;
      }
    } else {
      reset = true;
    }
    if (reset) {
      this.bucket = Math.floor(Math.random() * 10) + 1;
      this.firstOpenDate = nowSec;
      this.deviceId = this._generateDeviceId(nowSec);
      this.sessionCount = 0;
      this.activeMask = 0;
      this.installTime = nowSec;
      this.isFirstSessionToday = true;
      this._completedFunnelSteps = [];
      this._completedFunnelDropoffs = [];
    } else if (!this.deviceId) {
      this.deviceId = this._generateDeviceId(this.firstOpenDate || nowSec);
    }
    this.sessionCount += 1;
    this.daysSinceInstall = Math.max(0, Math.floor((nowSec - this.firstOpenDate) / 86400));
    if (this.daysSinceInstall <= 30) {
      this.activeMask = this.activeMask | 1 << this.daysSinceInstall;
    }
    this.saveDeviceData();
  }
  _generateDeviceId(seedSec) {
    const cryptoObj = typeof globalThis !== "undefined" ? globalThis.crypto : void 0;
    if (cryptoObj && typeof cryptoObj.randomUUID === "function") {
      return `dev_${seedSec}_${cryptoObj.randomUUID().slice(0, 12)}`;
    }
    const randA = Math.floor(1e5 + Math.random() * 9e5);
    const randB = Math.floor(Math.random() * 1e6);
    return `dev_${seedSec}_${randA}_${randB}`;
  }
  saveDeviceData() {
    const todayStr = getTodayUtcDateStr(Math.floor(Date.now() / 1e3));
    const deviceData = {
      game_id: this._options.gameId,
      bucket: this.bucket,
      device_id: this.deviceId,
      install_time: this.installTime,
      session_count: this.sessionCount,
      active_mask: this.activeMask,
      first_open_date: this.firstOpenDate,
      last_session_date: todayStr,
      completed_funnel_steps: this._completedFunnelSteps,
      completed_funnel_dropoffs: this._completedFunnelDropoffs
    };
    this._storage.setItem(this._storageKey("device"), JSON.stringify(deviceData));
  }
  saveOffline() {
    if (!this._offlineDirty) return;
    this._storage.setItem(this._storageKey("offline"), JSON.stringify(this._eventBuffer));
    this._offlineDirty = false;
  }
  _loadCachedExperiments() {
    const raw = this._storage.getItem(this._storageKey("experiments"));
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        if (Array.isArray(parsed.experiments)) {
          this._activeExperiments = parsed.experiments.map(String);
        }
        if (parsed.flags && typeof parsed.flags === "object") {
          this._experimentFlags = { ...parsed.flags };
        }
        this._experimentsLoaded = true;
      }
    } catch {
    }
  }
  _flushPendingCrashFromStorage() {
    const raw = this._storage.getItem(this._storageKey("crash"));
    if (!raw) return;
    try {
      const crashData = JSON.parse(raw);
      this.sendEvent("error", crashData);
    } catch {
    }
    this._storage.removeItem(this._storageKey("crash"));
  }
  _attachBrowserListeners() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    this._detachListeners();
    const onError = (event) => {
      if (!this._options.captureCrashes) return;
      const errObj = event.error instanceof Error ? event.error : void 0;
      const msg = event.message || errObj?.message || "Uncaught error";
      const stack = errObj?.stack || (event.filename ? `at ${event.filename}:${event.lineno || 0}:${event.colno || 0}` : "");
      this.handleException({ message: msg, stack }, { action: "fatal_crash", severity: "fatal_crash" });
    };
    const onRejection = (event) => {
      if (!this._options.captureCrashes) return;
      const reason = event.reason;
      const msg = reason instanceof Error ? reason.message : typeof reason === "string" ? reason : JSON.stringify(reason || "Unhandled promise rejection");
      const stack = reason instanceof Error ? reason.stack || "" : "";
      this.handleException(
        { message: msg, stack },
        { action: "unhandled_exception", severity: "unhandled_exception" }
      );
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        this.saveOffline();
        void this.flush(false, true);
      }
    };
    const onPageHide = () => {
      this._endSession("page_hide");
    };
    const onBeforeUnload = () => {
      this._endSession("normal_quit");
    };
    const onPageShow = (event) => {
      if (event.persisted && this._sessionEnded) {
        this._sessionEnded = false;
        this._sessionStartTimeMs = Date.now();
        this._sceneEnterTimeMs = Date.now();
      }
    };
    const onKeyDown = (event) => {
      if (!this.isDev || !this._options.captureHotkeysEnabled) return;
      if (event.key !== "F9") return;
      const modOk = !this._options.captureRequireModifier || (event.ctrlKey || event.metaKey) && event.shiftKey;
      if (!modOk) return;
      event.preventDefault();
      void this.captureScene();
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("keydown", onKeyDown);
    this._cleanupListeners.push(() => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("keydown", onKeyDown);
    });
  }
  _detachListeners() {
    for (const fn of this._cleanupListeners) {
      try {
        fn();
      } catch {
      }
    }
    this._cleanupListeners = [];
  }
  _startTimers() {
    this._stopTimers();
    if (typeof setInterval === "undefined") return;
    if (this._options.autoFlush) {
      this._flushTimer = setInterval(() => {
        if (Date.now() - this._lastFlushTime >= this._options.flushIntervalMs) {
          if (this._eventBuffer.length > 0 && !this._isFlushing) {
            void this.flush(false);
          }
        }
      }, Math.min(2e3, this._options.flushIntervalMs));
      if (typeof this._flushTimer?.unref === "function") {
        this._flushTimer.unref();
      }
    }
    this._offlineSaveTimer = setInterval(() => {
      this.saveOffline();
    }, 5e3);
    if (typeof this._offlineSaveTimer?.unref === "function") {
      this._offlineSaveTimer.unref();
    }
  }
  _stopTimers() {
    if (this._flushTimer !== null) {
      clearInterval(this._flushTimer);
      this._flushTimer = null;
    }
    if (this._offlineSaveTimer !== null) {
      clearInterval(this._offlineSaveTimer);
      this._offlineSaveTimer = null;
    }
    if (this._expTimeoutHandle !== null) {
      clearTimeout(this._expTimeoutHandle);
      this._expTimeoutHandle = null;
    }
  }
  _ensureRafLoop() {
    if (this._rafId !== null) return;
    if (typeof globalThis === "undefined" || typeof globalThis.requestAnimationFrame !== "function") return;
    if (!this._options.autoPerformance && this._trackedPaths.size === 0) return;
    this._lastRafTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now) => {
      if (!this.initialized) {
        this._rafId = null;
        return;
      }
      this._frame += 1;
      if (this._options.autoPerformance) {
        const dt = now - this._lastRafTime;
        this._lastRafTime = now;
        if (dt > 0 && dt < 1e3) {
          const fps = Math.min(240, 1e3 / dt);
          this._fpsSamples.push(fps);
          if (this._fpsSamples.length > 300) {
            this._fpsSamples.shift();
          }
        }
        const nowMs = Date.now();
        const sceneElapsedMs = nowMs - this._sceneEnterTimeMs;
        if (!this._scenePingSent && sceneElapsedMs >= this._options.performanceDelayMs) {
          this._emitPerformancePing(nowMs);
          this._scenePingSent = true;
          this._lastScenePingMs = nowMs;
        } else if (this._scenePingSent && this._options.performanceIntervalMs > 0 && nowMs - this._lastScenePingMs >= this._options.performanceIntervalMs) {
          this._emitPerformancePing(nowMs);
          this._lastScenePingMs = nowMs;
        }
      }
      if (this._trackedPaths.size > 0) {
        for (const tracker of this._trackedPaths.values()) {
          const coords = extractTargetCoords(tracker.target);
          if (!coords) continue;
          const rx = Math.round(coords.x * 100) / 100;
          const ry = Math.round(coords.y * 100) / 100;
          if (tracker.lastX === void 0 || tracker.lastY === void 0 || Math.abs(rx - tracker.lastX) >= 0.75 || Math.abs(ry - tracker.lastY) >= 0.75) {
            tracker.lastX = rx;
            tracker.lastY = ry;
            tracker.path.push([rx, ry]);
            if (tracker.path.length >= tracker.maxLen * 2) {
              tracker.path.splice(0, tracker.path.length - tracker.maxLen);
            }
          }
        }
      }
      if (this._options.autoPerformance || this._trackedPaths.size > 0) {
        this._rafId = globalThis.requestAnimationFrame(tick);
      } else {
        this._rafId = null;
      }
    };
    this._rafId = globalThis.requestAnimationFrame(tick);
  }
  _emitPerformancePing(nowMs) {
    const samples = this._fpsSamples;
    let avgFps = 60;
    let minFps = 60;
    let maxFps = 60;
    if (samples.length > 0) {
      let sum = 0;
      minFps = Infinity;
      maxFps = -Infinity;
      for (const s of samples) {
        sum += s;
        if (s < minFps) minFps = s;
        if (s > maxFps) maxFps = s;
      }
      avgFps = Math.round(sum / samples.length * 10) / 10;
      minFps = Math.round(minFps);
      maxFps = Math.round(maxFps);
      this._fpsSamples = [];
    }
    const perfPayload = {
      action: "ping",
      average_fps: avgFps,
      min_fps: minFps,
      max_fps: maxFps,
      current_scene: this._currentSceneName,
      scene_name: this._currentSceneName
    };
    const perfObj = typeof performance !== "undefined" ? performance : void 0;
    if (perfObj?.memory?.usedJSHeapSize) {
      perfPayload.memory_mb = Math.round(perfObj.memory.usedJSHeapSize / (1024 * 1024) * 10) / 10;
    }
    this._lastFlushTime = Math.min(this._lastFlushTime, nowMs);
    this.sendEvent("performance", perfPayload);
  }
  enterScene(sceneName) {
    if (!this.initialized) this.init();
    const clean = typeof sceneName === "string" ? sceneName.trim() : "";
    if (!clean) return this;
    if (clean === this._currentSceneName) {
      this._currentSceneExplicit = true;
      return this;
    }
    const nowMs = Date.now();
    const previousScene = this._currentSceneName;
    const elapsedSec = Math.max(0, Math.round((nowMs - this._sceneEnterTimeMs) / 100) / 10);
    if (this._currentSceneExplicit && previousScene && elapsedSec >= 0.2) {
      this.sendEvent("gameplay", {
        action: "scene_exit",
        room_name: previousScene,
        scene_name: previousScene,
        next_scene: clean,
        duration_seconds: elapsedSec,
        is_session_exit: false
      });
    }
    this._currentSceneName = clean;
    this._currentSceneExplicit = true;
    this._sceneEnterTimeMs = nowMs;
    this._scenePingSent = false;
    this._lastScenePingMs = 0;
    this._activeLinks.clear();
    this.sendEvent("gameplay", {
      action: "scene_enter",
      room_name: clean,
      scene_name: clean,
      previous_scene: previousScene || ""
    });
    if (this._options.autoFlushOnSceneChange) {
      void this.flush(false);
    }
    return this;
  }
  enter_scene(sceneName) {
    return this.enterScene(sceneName);
  }
  setScene(sceneName) {
    return this.enterScene(sceneName);
  }
  set_scene(sceneName) {
    return this.enterScene(sceneName);
  }
  identify(userId, traits) {
    if (!this.initialized) this.init();
    if (typeof userId === "string" && userId.trim()) {
      this._options.userId = userId.trim();
    }
    if (traits && typeof traits === "object") {
      this._userTraits = { ...this._userTraits || {}, ...traits };
    }
    return this;
  }
  // --- EXPERIMENTS & FEATURE FLAGS ---
  isExperimentsReady() {
    if (!this.initialized) this.init();
    return this._experimentsLoaded;
  }
  is_experiments_ready() {
    return this.isExperimentsReady();
  }
  _hashExperimentBucket(name) {
    const devId = this.deviceId || String(this.firstOpenDate);
    const seed = `${devId}:${name}`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = hash * 31 + seed.charCodeAt(i) | 0;
    }
    return Math.abs(hash) % 100;
  }
  _flushExperimentCallbacks() {
    if (this._expTimeoutHandle !== null) {
      clearTimeout(this._expTimeoutHandle);
      this._expTimeoutHandle = null;
    }
    if (this._experimentReadyCallbacks.length === 0) return;
    const cbs = this._experimentReadyCallbacks;
    this._experimentReadyCallbacks = [];
    for (const cb of cbs) {
      try {
        cb();
      } catch (err) {
        this._log("errors", ">> LOGLUDO ERROR in whenExperimentsReady callback:", err);
      }
    }
  }
  whenExperimentsReady(callback, timeoutMs = 500) {
    if (typeof callback !== "function") return;
    if (!this.initialized) this.init();
    if (this._experimentsLoaded) {
      callback();
      return;
    }
    this._experimentReadyCallbacks.push(callback);
    if (timeoutMs > 0 && this._expTimeoutHandle === null) {
      this._expTimeoutHandle = setTimeout(() => {
        this._flushExperimentCallbacks();
      }, Math.max(50, timeoutMs));
    }
  }
  when_experiments_ready(callback, timeoutMs = 500) {
    this.whenExperimentsReady(callback, timeoutMs);
  }
  experiment(name, defaultOrPct, fallbackPct) {
    if (!this.initialized) this.init();
    if (Object.prototype.hasOwnProperty.call(this._experimentFlags, name)) {
      return Boolean(this._experimentFlags[name]);
    }
    if (this._activeExperiments.includes(name)) {
      return true;
    }
    const explicitDefault = typeof defaultOrPct === "boolean" ? defaultOrPct : false;
    let pctToUse;
    if (typeof fallbackPct === "number" && Number.isFinite(fallbackPct)) {
      pctToUse = Math.max(0, Math.min(100, fallbackPct));
    } else if (typeof defaultOrPct === "number" && Number.isFinite(defaultOrPct)) {
      pctToUse = Math.max(0, Math.min(100, defaultOrPct));
    } else if (defaultOrPct === void 0) {
      pctToUse = Math.max(0, Math.min(100, this._options.defaultExperimentPercentage));
    }
    if (!this._experimentsLoaded && pctToUse !== void 0) {
      const bucketVal = this._hashExperimentBucket(name);
      const assigned = pctToUse >= 100 ? true : pctToUse <= 0 ? false : bucketVal < pctToUse;
      this._experimentFlags[name] = assigned;
      if (assigned && !this._activeExperiments.includes(name)) {
        this._activeExperiments.push(name);
      }
      if (this.isDev && !this._experimentWarned.has(name)) {
        this._experimentWarned.add(name);
        this._log(
          "info",
          `>> LOGLUDO: experiment("${name}") assigned locally at ${pctToUse}% default (${assigned ? "experiment/true" : "control/false"}) while awaiting server flags.`
        );
      }
      return assigned;
    }
    if (!this._experimentsLoaded && this.isDev && !this._experimentWarned.has(name)) {
      this._experimentWarned.add(name);
      this._log(
        "info",
        `>> LOGLUDO WARNING: experiment("${name}") called before server experiments loaded; returning default (${explicitDefault}).`
      );
    }
    return explicitDefault;
  }
  async fetchExperiments() {
    if (!isGameIdValid(this._options.gameId)) {
      this._experimentsLoaded = true;
      this._flushExperimentCallbacks();
      return;
    }
    const devId = this.deviceId || String(this.firstOpenDate);
    const url = `${this._options.apiUrl}/experiments?game_id=${encodeURIComponent(
      this._options.gameId
    )}&bucket=${encodeURIComponent(String(this.bucket))}&device_id=${encodeURIComponent(devId)}`;
    try {
      if (typeof fetch !== "function") {
        this._experimentsLoaded = true;
        this._flushExperimentCallbacks();
        return;
      }
      const res = await fetch(url, { method: "GET" });
      if (res.ok) {
        const text = await res.text();
        const data = JSON.parse(text);
        if (data && data.success) {
          if (Array.isArray(data.experiments)) {
            this._activeExperiments = data.experiments.map(String);
          }
          if (data.flags && typeof data.flags === "object") {
            this._experimentFlags = { ...data.flags };
          }
          this._retroactivelyTagBufferedExperiments();
          this._storage.setItem(this._storageKey("experiments"), text);
          this._log("info", `>> LOGLUDO: Experiments loaded (${this._activeExperiments.length} active)`);
        }
      }
    } catch (err) {
      this._log("info", ">> LOGLUDO: Failed to fetch experiments:", err);
    } finally {
      this._experimentsLoaded = true;
      this._flushExperimentCallbacks();
    }
  }
  _retroactivelyTagBufferedExperiments() {
    const hasExps = this._activeExperiments.length > 0;
    const hasFlags = Object.keys(this._experimentFlags).length > 0;
    if (!hasExps && !hasFlags) return;
    for (const item of this._eventBuffer) {
      if (!item.payload) continue;
      if (hasExps && !("experiments" in item.payload)) {
        item.payload.experiments = [...this._activeExperiments];
      }
      if (hasFlags && !("experiment_flags" in item.payload)) {
        item.payload.experiment_flags = { ...this._experimentFlags };
      }
    }
  }
  _attachExperimentContext(payload) {
    if (this._activeExperiments.length > 0 && !("experiments" in payload)) {
      payload.experiments = [...this._activeExperiments];
    }
    if (Object.keys(this._experimentFlags).length > 0 && !("experiment_flags" in payload)) {
      payload.experiment_flags = { ...this._experimentFlags };
    }
  }
  // --- SPATIAL PATH TRACKING & LINKING ---
  _resolveTrackKey(target) {
    if (typeof target === "string") return `s:${target}`;
    if (target && typeof target === "object") {
      if ("id" in target && target.id !== void 0 && target.id !== null) {
        return `id:${String(target.id)}`;
      }
      let existing = this._targetKeyMap.get(target);
      if (!existing) {
        this._targetKeySeq += 1;
        existing = `obj_${this._targetKeySeq}`;
        this._targetKeyMap.set(target, existing);
      }
      return existing;
    }
    return "default";
  }
  trackPath(target, maxLength = 60) {
    if (!this.initialized) this.init();
    if (!target) return this;
    const key = this._resolveTrackKey(target);
    if (this._trackedPaths.has(key)) {
      const existing = this._trackedPaths.get(key);
      existing.maxLen = Math.max(2, maxLength);
      existing.target = target;
      const pt = this._pathCallTracker.get(key);
      if (pt) {
        const df = this._frame - pt.lastFrame;
        if (df >= 1 && df <= 2) pt.consec += 1;
        else if (df > 2) pt.consec = 1;
        pt.lastFrame = this._frame;
        if (pt.consec >= 4 && Date.now() - pt.warnedAt >= 1e4) {
          pt.warnedAt = Date.now();
          this._log(
            "errors",
            ">> LOGLUDO WARNING: LOGLUDO.trackPath() is being called every frame (likely in update()). Call it once in create/init instead."
          );
        }
      } else {
        this._pathCallTracker.set(key, { lastFrame: this._frame, consec: 1, warnedAt: -99999 });
      }
      return this;
    }
    this._trackedPaths.set(key, {
      key,
      target,
      path: [],
      maxLen: Math.max(2, maxLength)
    });
    this._ensureRafLoop();
    return this;
  }
  track_path(target, maxLength = 60) {
    return this.trackPath(target, maxLength);
  }
  samplePath(target, x, y) {
    if (!this.initialized) this.init();
    if (!Number.isFinite(x) || !Number.isFinite(y)) return this;
    const key = this._resolveTrackKey(target);
    let tracker = this._trackedPaths.get(key);
    if (!tracker) {
      tracker = { key, target, path: [], maxLen: 60 };
      this._trackedPaths.set(key, tracker);
    }
    const rx = Math.round(x * 100) / 100;
    const ry = Math.round(y * 100) / 100;
    if (tracker.lastX === void 0 || tracker.lastY === void 0 || Math.abs(rx - tracker.lastX) >= 0.75 || Math.abs(ry - tracker.lastY) >= 0.75) {
      tracker.lastX = rx;
      tracker.lastY = ry;
      tracker.path.push([rx, ry]);
      if (tracker.path.length >= tracker.maxLen * 2) {
        tracker.path.splice(0, tracker.path.length - tracker.maxLen);
      }
    }
    return this;
  }
  sample_path(target, x, y) {
    return this.samplePath(target, x, y);
  }
  stopTrackingPath(target) {
    const key = this._resolveTrackKey(target);
    this._trackedPaths.delete(key);
    this._pathCallTracker.delete(key);
    return this;
  }
  stop_tracking_path(target) {
    return this.stopTrackingPath(target);
  }
  startLink(scope = "default") {
    this._linkSeq += 1;
    const key = String(scope || "default");
    const prefix = key === "default" ? "l" : key;
    const linkId = `${prefix}_${this._linkSeq}`;
    this._activeLinks.set(key, linkId);
    return linkId;
  }
  start_link(scope = "default") {
    return this.startLink(scope);
  }
  getLink(scope = "default") {
    return this._activeLinks.get(String(scope || "default"));
  }
  get_link(scope = "default") {
    return this.getLink(scope);
  }
  clearLink(scope = "default") {
    this._activeLinks.delete(String(scope || "default"));
  }
  clear_link(scope = "default") {
    this.clearLink(scope);
  }
  // --- IN-MEMORY AGGREGATORS ---
  _formatAggregate(agg) {
    if (agg.type === "sum") return agg.value ?? 0;
    if (agg.type === "average") return agg.count && agg.count > 0 ? (agg.sum ?? 0) / agg.count : 0;
    if (agg.type === "frequency") {
      const arr = [];
      for (const [item, count] of (agg.map || /* @__PURE__ */ new Map()).entries()) {
        arr.push({ item, count });
      }
      arr.sort((a, b) => b.count - a.count);
      return arr.slice(0, 10);
    }
    return void 0;
  }
  aggregateAdd(name, value, type = "sum") {
    let agg = this._aggregates.get(name);
    if (!agg) {
      agg = { type };
      if (type === "sum") agg.value = 0;
      else if (type === "average") {
        agg.sum = 0;
        agg.count = 0;
      } else if (type === "frequency") {
        agg.map = /* @__PURE__ */ new Map();
      }
      this._aggregates.set(name, agg);
    }
    if (agg.type === "sum") {
      const num = Number(value);
      if (Number.isFinite(num)) agg.value = (agg.value ?? 0) + num;
    } else if (agg.type === "average") {
      const num = Number(value);
      if (Number.isFinite(num)) {
        agg.sum = (agg.sum ?? 0) + num;
        agg.count = (agg.count ?? 0) + 1;
      }
    } else if (agg.type === "frequency") {
      const key = String(value);
      agg.map = agg.map || /* @__PURE__ */ new Map();
      agg.map.set(key, (agg.map.get(key) ?? 0) + 1);
    }
    return this;
  }
  aggregate_add(name, value, type = "sum") {
    return this.aggregateAdd(name, value, type);
  }
  aggregatePop(name) {
    const agg = this._aggregates.get(name);
    if (!agg) return void 0;
    const formatted = this._formatAggregate(agg);
    this._aggregates.delete(name);
    return formatted;
  }
  aggregate_pop(name) {
    return this.aggregatePop(name);
  }
  aggregateGetAll(pop = false) {
    const out = {};
    for (const [k, agg] of this._aggregates.entries()) {
      const formatted = this._formatAggregate(agg);
      if (formatted !== void 0) out[k] = formatted;
    }
    if (pop) {
      this._aggregates.clear();
    }
    return out;
  }
  aggregate_get_all(pop = false) {
    return this.aggregateGetAll(pop);
  }
  // --- PROGRESSION FUNNELS ---
  funnelStep(stepId, payload = {}) {
    if (!this.initialized) this.init();
    if (!stepId || typeof stepId !== "string") return false;
    const stepKey = stepId.trim().toLowerCase();
    if (!stepKey) return false;
    if (this._completedFunnelSteps.includes(stepKey)) {
      return false;
    }
    const prior = [...this._completedFunnelSteps];
    this._completedFunnelSteps.push(stepKey);
    this.saveDeviceData();
    const cloned = clonePayload(payload);
    cloned.action = "funnel_step";
    cloned.step_id = stepId;
    cloned.step_name = stepId;
    cloned.funnel_once = true;
    if (!("prior_steps" in cloned)) {
      cloned.prior_steps = prior;
    }
    return this.sendEvent("progression", cloned);
  }
  funnel_step(stepId, payload = {}) {
    return this.funnelStep(stepId, payload);
  }
  funnelDropoff(stepId, reason = "abandoned", payload = {}) {
    if (!this.initialized) this.init();
    if (!stepId || typeof stepId !== "string") return false;
    const stepKey = stepId.trim().toLowerCase();
    if (!stepKey) return false;
    if (this._completedFunnelSteps.includes(stepKey) || this._completedFunnelDropoffs.includes(stepKey)) {
      return false;
    }
    this._completedFunnelDropoffs.push(stepKey);
    this.saveDeviceData();
    const cloned = clonePayload(payload);
    cloned.action = "dropoff";
    cloned.step_id = stepId;
    cloned.step_name = stepId;
    cloned.dropoff_reason = reason;
    cloned.funnel_once = true;
    return this.sendEvent("progression", cloned);
  }
  funnel_dropoff(stepId, reason = "abandoned", payload = {}) {
    return this.funnelDropoff(stepId, reason, payload);
  }
  // --- EVENT SENDING & SAFEGUARDS ---
  _purgeUnflushedSpam(name, actionStr) {
    const locked = this._isFlushing ? this._inFlightBatchCount : 0;
    for (let i = this._eventBuffer.length - 1; i >= locked; i--) {
      const ev = this._eventBuffer[i];
      if (ev.event_name === name) {
        const evAct = typeof ev.payload?.action === "string" ? ev.payload.action : "";
        if (evAct === actionStr) {
          this._eventBuffer.splice(i, 1);
          if (i < this._bufferRaws.length) {
            this._bufferRaws.splice(i, 1);
          }
          this._offlineDirty = true;
        }
      }
    }
  }
  _checkStepSpam(name, actionStr, isExempt) {
    if (isExempt) return false;
    const nowMs = Date.now();
    if (this._spamTracker.size > 64) {
      for (const [k, rec2] of this._spamTracker.entries()) {
        if (nowMs - rec2.winStart > 1e4 && nowMs >= rec2.blockedUntil) {
          this._spamTracker.delete(k);
        }
      }
    }
    const sig = `${name}|${actionStr}`;
    let rec = this._spamTracker.get(sig);
    if (rec) {
      if (this._frame > 0) {
        const df = this._frame - rec.lastFrame;
        if (df >= 1 && df <= 2) rec.consecFrames += 1;
        else if (df > 2) rec.consecFrames = 1;
        rec.lastFrame = this._frame;
      }
      if (nowMs - rec.winStart >= 1e3) {
        rec.winStart = nowMs;
        rec.winCount = 1;
      } else {
        rec.winCount += 1;
      }
    } else {
      rec = {
        lastFrame: this._frame,
        consecFrames: 1,
        winStart: nowMs,
        winCount: 1,
        warnedAt: -99999,
        blockedUntil: 0
      };
      this._spamTracker.set(sig, rec);
    }
    const isLoopSpam = rec.consecFrames >= 4 || rec.winCount > 12 && (this._frame === 0 || rec.consecFrames >= 3) || nowMs < rec.blockedUntil;
    if (isLoopSpam) {
      rec.blockedUntil = nowMs + 2e3;
      this._purgeUnflushedSpam(name, actionStr);
      if (nowMs - rec.warnedAt >= 1e4) {
        rec.warnedAt = nowMs;
        const label = actionStr ? `${name} / ${actionStr}` : name;
        this._log(
          "errors",
          `>> LOGLUDO WARNING: Event '${label}' is being called repeatedly in a loop (likely inside update/requestAnimationFrame). Blocked to prevent spam. Move it out of the loop or use LOGLUDO.aggregateAdd().`
        );
      }
      return true;
    }
    return false;
  }
  sendEvent(name, payload = {}) {
    if (!this.initialized) this.init();
    if (!ALLOWED_CATEGORIES.has(name)) {
      this._log(
        "errors",
        `>> LOGLUDO WARNING: Unknown event category "${name}". Allowed categories: session_start, session_end, error, progression, monetization, gameplay, design, performance.`
      );
    }
    const p = clonePayload(payload);
    const actionStr = typeof p.action === "string" ? p.action : "";
    const isFunnel = Boolean(p.funnel_once);
    const isLifecycle = name === "session_start" || name === "session_end";
    const isCritical = isLifecycle || name === "error" || name === "monetization" || isFunnel;
    if (this._checkStepSpam(name, actionStr, isLifecycle || isFunnel)) {
      return false;
    }
    const nowMs = Date.now();
    const curSec = Math.floor(nowMs / 1e3);
    if (curSec !== this._lastEventSecond) {
      this._lastEventSecond = curSec;
      this._eventsThisSecond = 0;
    }
    this._eventsThisSecond += 1;
    if (this._eventsThisSecond > 20 && !isCritical) {
      if (nowMs - this._rateWarnedAt >= 5e3) {
        this._rateWarnedAt = nowMs;
        this._log(
          "errors",
          `>> LOGLUDO WARNING: Event rate limit (>20/sec) exceeded while logging '${name}'. Dropping excess events.`
        );
      }
      return false;
    }
    if (this._eventBuffer.length >= (isCritical ? 400 : 150)) {
      return false;
    }
    const rawScene = p.scenelytics;
    const trackToExtract = p.track_id ?? p.trackId ?? rawScene?.track_id ?? rawScene?.trackId;
    const hasSpatialCoords = "x" in p || "y" in p || "endX" in p || "endY" in p || trackToExtract !== void 0;
    if (hasSpatialCoords && !p.scenelytics) {
      p.scenelytics = {};
    }
    const ax = this._options.anchorX;
    const ay = this._options.anchorY;
    if (p.scenelytics && typeof p.scenelytics === "object") {
      const scene = p.scenelytics;
      for (const k of ["x", "y", "endX", "endY"]) {
        if (k in p) {
          scene[k] = p[k];
          delete p[k];
        }
      }
      if ("link_id" in p || "linkId" in p) {
        scene.link_id = p.link_id ?? p.linkId;
        delete p.link_id;
        delete p.linkId;
      } else if ("linkId" in scene && !("link_id" in scene)) {
        scene.link_id = scene.linkId;
      }
      delete scene.linkId;
      if ("link_scope" in p || "linkScope" in p) {
        if (!("link_scope" in scene)) scene.link_scope = p.link_scope ?? p.linkScope;
        delete p.link_scope;
        delete p.linkScope;
      } else if ("linkScope" in scene && !("link_scope" in scene)) {
        scene.link_scope = scene.linkScope;
      }
      delete scene.linkScope;
      if (typeof scene.link_scope === "string") {
        const resolved = this.getLink(scene.link_scope);
        if (resolved && !scene.link_id) {
          scene.link_id = resolved;
        }
        delete scene.link_scope;
      }
      if ("link_id" in scene) {
        if (!scene.link_id) {
          delete scene.link_id;
        } else {
          scene.link_id = String(scene.link_id);
        }
      }
      if (trackToExtract !== void 0) {
        const coords = extractTargetCoords(trackToExtract);
        if (coords) {
          if (scene.x === void 0) scene.x = coords.x;
          if (scene.y === void 0) scene.y = coords.y;
        } else {
          const tKey = this._resolveTrackKey(trackToExtract);
          const tr = this._trackedPaths.get(tKey);
          if (tr && tr.path.length > 0) {
            const last = tr.path[tr.path.length - 1];
            if (scene.x === void 0) scene.x = last[0];
            if (scene.y === void 0) scene.y = last[1];
          }
        }
        delete p.track_id;
        delete p.trackId;
        delete scene.track_id;
        delete scene.trackId;
      }
      for (const k of ["x", "y", "endX", "endY"]) {
        if (typeof scene[k] === "number" && Number.isFinite(scene[k])) {
          const offset = k === "x" || k === "endX" ? ax : ay;
          scene[k] = Math.round((scene[k] - offset) * 100) / 100;
        }
      }
      if (!("room_name" in p) && !("scene_name" in p)) {
        p.room_name = this._currentSceneName;
        p.scene_name = this._currentSceneName;
      } else if (!("room_name" in p) && typeof p.scene_name === "string") {
        p.room_name = p.scene_name;
      }
    }
    p.build_type = this.isDev ? "run" : "build";
    if (!("sdk_version" in p)) p.sdk_version = SDK_VERSION;
    if (!("sdk_engine" in p)) p.sdk_engine = "JavaScript";
    if (this._options.userId && !("user_id" in p)) {
      p.user_id = this._options.userId;
      if (this._userTraits) {
        Object.assign(p, this._userTraits);
      }
    }
    const envInfo = detectEnvironment();
    if (envInfo.domain && !("domain" in p)) p.domain = envInfo.domain;
    if (envInfo.url && !("url" in p)) p.url = envInfo.url;
    this._attachExperimentContext(p);
    const dedupStr = JSON.stringify(p);
    const checkStart = Math.max(0, Math.min(this._eventBuffer.length, this._bufferRaws.length) - 20);
    for (let i = Math.min(this._eventBuffer.length, this._bufferRaws.length) - 1; i >= checkStart; i--) {
      if (this._bufferRaws[i] === dedupStr && this._eventBuffer[i].event_name === name) {
        return false;
      }
    }
    const dedupKey = `${name}|${dedupStr}`;
    for (let i = this._recentEventHistory.length - 1; i >= 0; i--) {
      const entry = this._recentEventHistory[i];
      if (nowMs - entry.time >= this._options.dedupWindowMs) {
        this._recentEventHistory.splice(i, 1);
      } else if (entry.key === dedupKey) {
        entry.time = nowMs;
        if (this.isDev && nowMs - this._dedupWarnedAt >= 2e3) {
          this._dedupWarnedAt = nowMs;
          this._log(
            "info",
            `>> LOGLUDO: Suppressed duplicate event '${name}' within ${this._options.dedupWindowMs}ms dedup window.`
          );
        }
        return false;
      }
    }
    this._recentEventHistory.push({ key: dedupKey, time: nowMs });
    if (this._recentEventHistory.length > this._dedupHistoryLimit) {
      this._recentEventHistory.shift();
    }
    if (p.scenelytics && typeof p.scenelytics === "object" && trackToExtract !== void 0) {
      const scene = p.scenelytics;
      const tKey = this._resolveTrackKey(trackToExtract);
      const tracker = this._trackedPaths.get(tKey);
      if (tracker) {
        const curX = typeof scene.x === "number" ? scene.x : void 0;
        const curY = typeof scene.y === "number" ? scene.y : void 0;
        const minified = minifyPath(tracker.path, ax, ay, curX, curY, tracker.maxLen);
        if (minified) {
          scene.recent_path = minified;
        }
      }
    }
    this._eventBuffer.push({
      game_id: this._options.gameId,
      game_version: this._options.gameVersion,
      session_id: this.sessionId,
      event_name: name,
      payload: p
    });
    this._bufferRaws.push(dedupStr);
    this._offlineDirty = true;
    const isBrowser = typeof window !== "undefined";
    const flushNow = this._options.autoFlush && (this.isDev || isBrowser && isCritical || this._eventBuffer.length >= this._options.batchLimit);
    if (flushNow && !this._isFlushing && nowMs >= this._retryAfterTime) {
      void this.flush(false);
    }
    return true;
  }
  send_event(name, payload = {}) {
    return this.sendEvent(name, payload);
  }
  async flush(force = false, useKeepalive = false) {
    if (!this.initialized) this.init();
    if (!isGameIdValid(this._options.gameId)) {
      if (!this._gameIdWarned) {
        this._gameIdWarned = true;
        this._log("errors", ">> LOGLUDO WARNING: Skipping flush because gameId is not configured.");
      }
      return false;
    }
    if (this._eventBuffer.length === 0) return true;
    if (this._isFlushing) {
      this._flushQueued = true;
      if (force) this._flushQueuedForce = true;
      return false;
    }
    const nowMs = Date.now();
    if (!force && nowMs < this._retryAfterTime) {
      return false;
    }
    this._flushQueued = false;
    this._flushQueuedForce = false;
    this._lastFlushTime = nowMs;
    const count = Math.min(this._eventBuffer.length, 50);
    const batch = this._eventBuffer.slice(0, count);
    this._inFlightBatchCount = count;
    this._isFlushing = true;
    const json = JSON.stringify(batch);
    this._log("verbose", ">> LOGLUDO PACKET OUTBOUND:", json);
    try {
      if (typeof fetch !== "function") {
        this._isFlushing = false;
        this._inFlightBatchCount = 0;
        return false;
      }
      const res = await fetch(this._options.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: json,
        keepalive: useKeepalive
      });
      if (res.ok) {
        this._log("info", `>> LOGLUDO: Batch Accepted! (${res.status})`);
        this._clearPending(count);
        return true;
      }
      this._warnUploadFailure(
        `>> LOGLUDO: Telemetry upload returned ${res.status} ${res.statusText}. Events stay buffered and will retry automatically.`
      );
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        this._warnUploadFailure(
          `>> LOGLUDO: Permanent 4xx response (${res.status}). Discarding the rejected batch to prevent a retry storm.`
        );
        this._clearPending(count);
        return false;
      }
      this._markFlushFailed();
      return false;
    } catch (err) {
      if (useKeepalive && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
        try {
          const ok = navigator.sendBeacon(
            this._options.apiUrl,
            new Blob([json], { type: "application/json" })
          );
          if (ok) {
            this._clearPending(count);
            return true;
          }
        } catch {
        }
      }
      this._warnUploadFailure(
        `>> LOGLUDO: Telemetry upload failed (${err instanceof Error ? err.message : String(err)}). Events stay buffered and will retry automatically.`
      );
      this._markFlushFailed();
      return false;
    }
  }
  flushEvents(force = false) {
    return this.flush(force);
  }
  flush_events(force = false) {
    return this.flush(force);
  }
  _markFlushFailed() {
    this._isFlushing = false;
    this._inFlightBatchCount = 0;
    this._retryBackoffMs = this._retryBackoffMs <= 0 ? 2e3 : Math.min(this._retryBackoffMs * 2, 3e4);
    this._retryAfterTime = Date.now() + this._retryBackoffMs;
    this.saveOffline();
  }
  _clearPending(count) {
    const delCount = Math.min(count, this._eventBuffer.length);
    if (delCount > 0) {
      this._eventBuffer.splice(0, delCount);
      this._bufferRaws.splice(0, Math.min(delCount, this._bufferRaws.length));
      this._offlineDirty = true;
    }
    this._inFlightBatchCount = 0;
    this._isFlushing = false;
    this._retryAfterTime = 0;
    this._retryBackoffMs = 0;
    this.saveOffline();
    if (this._flushQueued || this._eventBuffer.length >= this._options.batchLimit) {
      const useForce = this._flushQueuedForce;
      this._flushQueued = false;
      this._flushQueuedForce = false;
      void this.flush(useForce);
    }
  }
  // --- CRASH HANDLING & SESSION END ---
  handleException(err, extra = {}) {
    if (!this.initialized) this.init();
    const errorObj = err instanceof Error ? err : err;
    const message = errorObj && typeof errorObj.message === "string" && errorObj.message || (typeof err === "string" ? err : "Unhandled exception");
    const stack = errorObj && typeof errorObj.stack === "string" && errorObj.stack || "";
    const envInfo = detectEnvironment();
    const sceneName = extra.currentScene || this._currentSceneName;
    const crashPayload = {
      action: extra.action || "fatal_crash",
      severity: extra.severity || "fatal_crash",
      message,
      error_message: message,
      stack_trace: stack,
      current_scene: sceneName,
      room_name: sceneName,
      device_model: envInfo.deviceModel,
      os_info: envInfo.osInfo
    };
    if (this._options.captureCrashes) {
      this._storage.setItem(this._storageKey("crash"), JSON.stringify(crashPayload));
    }
    this.sendEvent("error", crashPayload);
    if (this._options.autoFlush) {
      void this.flush(true, true);
    }
  }
  handle_exception(err, extra) {
    this.handleException(err, extra);
  }
  _endSession(exitState) {
    if (!this.initialized || this._sessionEnded) return;
    this._sessionEnded = true;
    const nowMs = Date.now();
    const sceneElapsedSec = Math.max(0, Math.round((nowMs - this._sceneEnterTimeMs) / 100) / 10);
    if (this._currentSceneName && this._currentSceneExplicit) {
      this.sendEvent("gameplay", {
        action: "scene_exit",
        room_name: this._currentSceneName,
        scene_name: this._currentSceneName,
        next_scene: "",
        duration_seconds: sceneElapsedSec,
        is_session_exit: true,
        exit_state: exitState
      });
    }
    const payload = {
      duration_seconds: Math.max(0, Math.round((nowMs - this._sessionStartTimeMs) / 1e3)),
      exit_state: exitState,
      last_scene: this._currentSceneName || "main"
    };
    const aggs = this.aggregateGetAll(true);
    for (const [k, v] of Object.entries(aggs)) {
      payload[k] = v;
    }
    this.sendEvent("session_end", payload);
    this.saveOffline();
    if (isGameIdValid(this._options.gameId) && this._eventBuffer.length > 0 && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const batch = this._eventBuffer.slice(0, 50);
      const sent = navigator.sendBeacon(
        this._options.apiUrl,
        new Blob([JSON.stringify(batch)], { type: "application/json" })
      );
      if (sent) {
        this._eventBuffer.splice(0, batch.length);
        this._bufferRaws.splice(0, Math.min(batch.length, this._bufferRaws.length));
        this._offlineDirty = true;
        this.saveOffline();
        return;
      }
    }
    void this.flush(true, true);
  }
  // --- SCENELYTICS CANVAS CAPTURE ---
  async captureScene(sceneNameOrOptions, maybeOptions) {
    if (!this.initialized) this.init();
    if (!isGameIdValid(this._options.gameId)) {
      this._log("errors", ">> LOGLUDO: Cannot capture scene before gameId is configured.");
      return false;
    }
    const opts = typeof sceneNameOrOptions === "string" ? { ...maybeOptions || {}, sceneName: sceneNameOrOptions } : sceneNameOrOptions || maybeOptions || {};
    const sceneName = (opts.sceneName || this._currentSceneName || "main").trim();
    const canvas = resolveTargetCanvas(opts.canvas ?? this._options.canvas);
    if (!canvas) {
      this._log("errors", ">> LOGLUDO: No <canvas> element found for SceneLytics capture.");
      return false;
    }
    const doCapture = async () => {
      try {
        const ok = await captureAndUploadCanvas({
          canvas,
          apiUrl: this._options.apiUrl,
          gameId: this._options.gameId,
          gameVersion: this._options.gameVersion,
          sceneName,
          tileSize: opts.tileSize
        });
        if (ok) {
          this._log("info", `>> LOGLUDO: SceneLytics capture uploaded for '${sceneName}'.`);
        }
        return ok;
      } catch (err) {
        this._log("errors", ">> LOGLUDO ERROR (Capture):", err);
        return false;
      }
    };
    if (opts.waitForRender !== false && typeof globalThis.requestAnimationFrame === "function") {
      return new Promise((resolve) => {
        globalThis.requestAnimationFrame(() => {
          void doCapture().then(resolve);
        });
      });
    }
    return doCapture();
  }
  capture_room(sceneNameOrOptions, maybeOptions) {
    return this.captureScene(sceneNameOrOptions, maybeOptions);
  }
  // --- FRAMEWORK ADAPTERS (PHASER 3+) ---
  /**
   * Zero-dependency adapter for Phaser 3 (`Phaser.Game`).
   * Automatically attaches canvas capture, version metadata, and Phaser scene transitions.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  attachPhaser(phaserGame, options = {}) {
    if (!phaserGame || typeof phaserGame !== "object") {
      return () => {
      };
    }
    this.framework = "Phaser";
    this._options.explicitFramework = "Phaser";
    const cfgVersion = options.gameVersion || phaserGame.config?.gameVersion || void 0;
    if (!this.initialized) {
      this.init({
        ...cfgVersion ? { gameVersion: String(cfgVersion) } : {},
        framework: "Phaser",
        ...phaserGame.canvas ? { canvas: phaserGame.canvas } : {}
      });
    } else if (phaserGame.canvas && !this._options.canvas) {
      this._options.canvas = phaserGame.canvas;
    }
    const trackScenes = options.trackScenes !== false;
    const hookedKeys = /* @__PURE__ */ new Set();
    const unsubs = [];
    const hookScene = (scene) => {
      if (!scene || !scene.sys || !scene.sys.settings) return;
      const key = String(scene.sys.settings.key || "main");
      if (!trackScenes || hookedKeys.has(key)) return;
      hookedKeys.add(key);
      const sysEvents = scene.sys.events;
      if (sysEvents && typeof sysEvents.on === "function") {
        const onStart = () => {
          this.enterScene(key);
        };
        const onWake = () => {
          this.enterScene(key);
        };
        sysEvents.on("start", onStart);
        sysEvents.on("wake", onWake);
        unsubs.push(() => {
          if (typeof sysEvents.off === "function") {
            sysEvents.off("start", onStart);
            sysEvents.off("wake", onWake);
          }
        });
      }
      if (options.autoStartInitialScene !== false && scene.sys.isActive?.()) {
        this.enterScene(key);
      }
    };
    const sceneMgr = phaserGame.scene;
    if (sceneMgr && Array.isArray(sceneMgr.scenes)) {
      for (const s of sceneMgr.scenes) {
        hookScene(s);
      }
    }
    const gameEvents = phaserGame.events;
    if (gameEvents && typeof gameEvents.on === "function") {
      const onStep = () => {
        if (sceneMgr && Array.isArray(sceneMgr.scenes)) {
          for (const s of sceneMgr.scenes) {
            hookScene(s);
          }
        }
      };
      const onReady = () => {
        if (phaserGame.canvas) {
          this._options.canvas = phaserGame.canvas;
        }
        onStep();
      };
      const onDestroy = () => {
        cleanup();
      };
      gameEvents.on("ready", onReady);
      gameEvents.on("step", onStep);
      gameEvents.once?.("destroy", onDestroy);
      unsubs.push(() => {
        if (typeof gameEvents.off === "function") {
          gameEvents.off("ready", onReady);
          gameEvents.off("step", onStep);
          gameEvents.off("destroy", onDestroy);
        }
      });
    }
    const cleanup = () => {
      for (const fn of unsubs) {
        try {
          fn();
        } catch {
        }
      }
    };
    return cleanup;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  attach_phaser(phaserGame, options = {}) {
    return this.attachPhaser(phaserGame, options);
  }
  getQueuedEventCount() {
    return this._eventBuffer.length;
  }
  /** Current periodic flush cadence in milliseconds. */
  getFlushIntervalMs() {
    return this._options.flushIntervalMs;
  }
  destroy() {
    if (this.initialized) {
      this._endSession("normal_quit");
    }
    this._stopTimers();
    this._detachListeners();
    if (this._rafId !== null && typeof globalThis !== "undefined" && typeof globalThis.cancelAnimationFrame === "function") {
      globalThis.cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this.initialized = false;
  }
};
var LOGLUDO = new LogLudoClient();

// src/index.ts
var index_default = LOGLUDO;
