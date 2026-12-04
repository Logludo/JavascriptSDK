import { LOGLUDO, LogLudoClient, SDK_VERSION, DEFAULT_API_URL, GAME_ID_PLACEHOLDER } from "./client";
import { minifyPath, formatCoord } from "./path";
import { detectDevMode, detectEnvironment, detectFramework } from "./environment";

const globalApi = LOGLUDO;

if (typeof globalThis !== "undefined") {
  const g = globalThis as Record<string, unknown>;
  g.LOGLUDO = globalApi;
  g.LogLudo = globalApi;
  g.LogLudoClient = LogLudoClient;
  g.LogLudoSDK = {
    LOGLUDO: globalApi,
    LogLudoClient,
    SDK_VERSION,
    DEFAULT_API_URL,
    minifyPath,
    formatCoord,
    detectDevMode,
    detectEnvironment,
    detectFramework,
  };

  // Auto-initialize in classic <script> mode when gameId has been pre-injected
  const hasInjectedGameId =
    typeof GAME_ID_PLACEHOLDER === "string" &&
    GAME_ID_PLACEHOLDER.length > 0 &&
    !GAME_ID_PLACEHOLDER.includes("INJECT_GAME_ID");

  if (hasInjectedGameId && !g.LOGLUDO_MANUAL_INIT && typeof document !== "undefined") {
    const startIfNeeded = () => {
      if (!globalApi.initialized) {
        globalApi.init();
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", startIfNeeded, { once: true });
    } else {
      startIfNeeded();
    }
  }
}

export { LOGLUDO, LogLudoClient, SDK_VERSION, DEFAULT_API_URL };
export default globalApi;

