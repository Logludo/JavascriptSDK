export interface EnvironmentInfo {
  platform: string;
  clientType: string;
  osInfo: string;
  deviceModel: string;
  domain: string;
  url: string;
}

export function detectDevMode(explicitDebug?: boolean, explicitBuildType?: "run" | "build"): boolean {
  if (explicitBuildType === "run") return true;
  if (explicitBuildType === "build") return false;
  if (typeof explicitDebug === "boolean") return explicitDebug;

  try {
    if (typeof globalThis !== "undefined") {
      const loc = (globalThis as { location?: Location }).location;
      if (loc) {
        const host = (loc.hostname || "").toLowerCase();
        if (
          host === "localhost" ||
          host === "127.0.0.1" ||
          host === "[::1]" ||
          host === "0.0.0.0" ||
          host.endsWith(".local") ||
          loc.protocol === "file:"
        ) {
          return true;
        }
        if (typeof loc.search === "string" && /[?&]logludo_dev=(1|true)/i.test(loc.search)) {
          return true;
        }
        if (host.length > 0) {
          return false;
        }
      }

      const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
      if (proc?.env?.NODE_ENV && proc.env.NODE_ENV !== "production") {
        return true;
      }
    }
  } catch {
    // Default to production mode on unknown environments
  }

  return false;
}

function parseBrowserName(ua: string): string {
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

function parseOsName(ua: string, platformHint?: string): string {
  const source = `${platformHint || ""} ${ua}`.toLowerCase();
  if (/iphone|ipad|ipod|ios/.test(source)) return "iOS";
  if (/android/.test(source)) return "Android";
  if (/cros/.test(source)) return "ChromeOS";
  if (/win/.test(source)) return "Windows";
  if (/mac|darwin/.test(source)) return "macOS";
  if (/linux|x11/.test(source)) return "Linux";
  return "Unknown";
}

export function detectEnvironment(): EnvironmentInfo {
  const fallback: EnvironmentInfo = {
    platform: "Web",
    clientType: "Web",
    osInfo: "Unknown",
    deviceModel: "Unknown",
    domain: "",
    url: "",
  };

  if (typeof globalThis === "undefined") return fallback;

  const g = globalThis as Record<string, unknown>;
  const nav = g.navigator as (Navigator & { userAgentData?: { platform?: string; mobile?: boolean } }) | undefined;
  const loc = g.location as Location | undefined;
  const ua = nav?.userAgent || "";
  const uaPlatform = nav?.userAgentData?.platform || nav?.platform || "";

  const isElectron =
    ua.includes("Electron") ||
    Boolean((g.process as { versions?: { electron?: string } } | undefined)?.versions?.electron);
  const isTauri = Boolean(g.__TAURI__ || g.__TAURI_INTERNALS__);
  const isNwjs = Boolean(g.nw);
  const capacitor = g.Capacitor as { isNativePlatform?: () => boolean; getPlatform?: () => string } | undefined;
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
    const nodeProc = g.process as { platform?: string };
    if (nodeProc.platform === "darwin") fallback.osInfo = "macOS";
    else if (nodeProc.platform === "win32") fallback.osInfo = "Windows";
    else if (nodeProc.platform === "linux") fallback.osInfo = "Linux";
    return {
      ...fallback,
      platform: fallback.osInfo !== "Unknown" ? fallback.osInfo : "Desktop",
      clientType: "Desktop",
      deviceModel: "Node.js",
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
    url,
  };
}

export function detectFramework(explicitFramework?: string): string {
  if (explicitFramework && explicitFramework.trim()) {
    return explicitFramework.trim();
  }
  if (typeof globalThis === "undefined") return "Vanilla";
  const g = globalThis as Record<string, unknown>;
  if (g.Phaser) return "Phaser";
  if (g.PIXI) return "PixiJS";
  if (g.THREE) return "Three.js";
  if (g.BABYLON) return "Babylon.js";
  if (g.kaplay || g.kaboom) return "KAPLAY";
  if (g.ex && typeof (g.ex as Record<string, unknown>).Engine === "function") return "Excalibur";
  if (g.pc && typeof (g.pc as Record<string, unknown>).Application === "function") return "PlayCanvas";
  return "Vanilla";
}

