export type LogLevel = "silent" | "errors" | "info" | "verbose";
export type EventCategory = "session_start" | "session_end" | "error" | "progression" | "monetization" | "gameplay" | "design" | "performance";
export type AggregateType = "sum" | "average" | "frequency";
export interface ScenelyticsPayload {
    x?: number;
    y?: number;
    endX?: number;
    endY?: number;
    direction?: number;
    angle?: number;
    color?: string;
    shape?: string;
    type?: string;
    pointType?: string;
    track_id?: TrackTarget;
    trackId?: TrackTarget;
    link_id?: string;
    linkId?: string;
    link_scope?: string;
    linkScope?: string;
    recent_path?: string;
    [key: string]: unknown;
}
export interface EventPayload {
    action?: string;
    room_name?: string;
    scene_name?: string;
    x?: number;
    y?: number;
    endX?: number;
    endY?: number;
    track_id?: TrackTarget;
    trackId?: TrackTarget;
    link_id?: string;
    linkId?: string;
    link_scope?: string;
    linkScope?: string;
    scenelytics?: ScenelyticsPayload;
    [key: string]: unknown;
}
export interface SpatialObjectLike {
    x?: number;
    y?: number;
    position?: {
        x?: number;
        y?: number;
    };
    id?: string | number;
    name?: string;
}
export type TrackTarget = string | SpatialObjectLike;
export interface LogLudoOptions {
    /** Your LogLudo Project Identifier (Game ID). */
    gameId?: string;
    /** Alias for `gameId`. */
    game_ID?: string;
    /** Ingestion API base URL. Defaults to `"https://api.logludo.com/v0"`. */
    apiUrl?: string;
    /** Alias for `apiUrl`. */
    api_url?: string;
    /** Your game's release version string (e.g. `"1.2.0"`). Defaults to `"1.0.0"`. */
    gameVersion?: string;
    /** Alias for `gameVersion`. */
    appVersion?: string;
    /** Optional explicit framework name (e.g. `"Phaser"`, `"PixiJS"`, `"Three.js"`). */
    framework?: string;
    /** Override dev/debug build detection (`true` -> `"run"`, `false` -> `"build"`). */
    debug?: boolean;
    /** Explicitly set `"run"` (dev) or `"build"` (release). */
    buildType?: "run" | "build";
    /** Console logging verbosity. Defaults to `"info"` in dev, `"errors"` in prod. */
    logLevel?: LogLevel;
    /** Alias for `logLevel`. */
    log_level?: LogLevel;
    /** Automatically attach global `error` and `unhandledrejection` handlers. Defaults to `true`. */
    captureCrashes?: boolean;
    /** Alias for `captureCrashes`. */
    capture_crashes?: boolean;
    /** Automatically sample FPS via `requestAnimationFrame` and emit `performance` pings. Defaults to `true`. */
    autoPerformance?: boolean;
    /** Delay in ms after entering a scene before sending a performance ping. Defaults to `10000`. */
    performanceDelayMs?: number;
    /** Optional repeating performance ping interval in ms (`0` = once per scene). Defaults to `0`. */
    performanceIntervalMs?: number;
    /** Enable SceneLytics dev capture hotkeys (`Ctrl+Shift+F9`). Defaults to `true`. */
    captureHotkeysEnabled?: boolean;
    /** Require `Ctrl+Shift` modifier with `F9` for SceneLytics capture. Defaults to `true`. */
    captureRequireModifier?: boolean;
    /** Optional canvas element, CSS selector, or resolver function used by `captureScene()`. */
    canvas?: HTMLCanvasElement | string | (() => HTMLCanvasElement | null);
    /** Initial scene/level name emitted on boot. */
    initialScene?: string;
    /** Automatically flush buffered events on interval, critical events, and unload. Defaults to `true`. */
    autoFlush?: boolean;
    /** Event buffer threshold before auto-flushing. Defaults to `4` in browser, `10` otherwise. */
    batchLimit?: number;
    /** Periodic flush interval in ms. Defaults to `2000` in dev, `5000` in production web. */
    flushIntervalMs?: number;
    /** Canonical duplicate suppression window in ms. Defaults to `2000`. */
    dedupWindowMs?: number;
    /** Local fallback percentage (0-100) for `experiment()` before server flags load. Defaults to `50`. */
    defaultExperimentPercentage?: number;
    /** Flush queued events automatically whenever `enterScene()` changes scenes. Defaults to `false`. */
    autoFlushOnSceneChange?: boolean;
    /** Optional extra fields merged into the automatic `session_start` event. */
    sessionStartPayload?: Record<string, unknown>;
    /** Optional authenticated/explicit player identifier. */
    userId?: string;
    /** Custom key prefix for localStorage persistence. Defaults to `"logludo"`. */
    storagePrefix?: string;
    /** Custom spatial origin anchor X offset. Defaults to `0`. */
    anchorX?: number;
    /** Custom spatial origin anchor Y offset. Defaults to `0`. */
    anchorY?: number;
}
export interface CaptureSceneOptions {
    sceneName?: string;
    canvas?: HTMLCanvasElement | string;
    tileSize?: number;
    waitForRender?: boolean;
}
export interface PhaserAttachOptions {
    gameVersion?: string;
    trackScenes?: boolean;
    autoStartInitialScene?: boolean;
}
export interface TelemetryEnvelope {
    game_id: string;
    game_version: string;
    session_id: string;
    event_name: string;
    payload: Record<string, unknown>;
}
export interface ExperimentsResponse {
    success: boolean;
    game_id?: string;
    experiments: string[];
    flags: Record<string, boolean>;
    error?: string;
}
export interface AggregateFrequencyItem {
    item: string;
    count: number;
}
export type AggregateValue = number | AggregateFrequencyItem[];
