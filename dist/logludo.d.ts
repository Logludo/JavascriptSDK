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

/**
 * Formats a coordinate rounded to 1 decimal place without trailing `.0`.
 */
export declare function formatCoord(val: number): string;
/**
 * Offsets coordinates by anchor `(ax, ay)`, deduplicates stationary points (<0.75px),
 * simplifies collinear segments using iterative Ramer-Douglas-Peucker (1.5px tolerance),
 * and encodes into `"x0,y0;x1,y1;..."` compact format compatible with LogLudo SceneLytics.
 */
export declare function minifyPath(rawPath: ReadonlyArray<readonly [number, number]>, ax?: number, ay?: number, curX?: number, curY?: number, maxPoints?: number): string;

export interface KeyValueStore {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/**
 * Creates a resilient storage adapter backed by `window.localStorage` when available,
 * transparently falling back to an isolated in-memory Map in Node/SSR/sandboxed environments.
 */
export declare function createSafeStorage(): KeyValueStore;

export interface EnvironmentInfo {
    platform: string;
    clientType: string;
    osInfo: string;
    deviceModel: string;
    domain: string;
    url: string;
}
export declare function detectDevMode(explicitDebug?: boolean, explicitBuildType?: "run" | "build"): boolean;
export declare function detectEnvironment(): EnvironmentInfo;
export declare function detectFramework(explicitFramework?: string): string;

export interface CapturePayload {
    game_id: string;
    game_version: string;
    room_name: string;
    image_base64?: string;
    tile_x?: number;
    tile_y?: number;
    manifest?: {
        width: number;
        height: number;
        tileSize: number;
        columns: number;
        rows: number;
    };
}
export declare function resolveTargetCanvas(explicit?: HTMLCanvasElement | string | (() => HTMLCanvasElement | null)): HTMLCanvasElement | null;
export declare function captureAndUploadCanvas(params: {
    canvas: HTMLCanvasElement;
    apiUrl: string;
    gameId: string;
    gameVersion: string;
    sceneName: string;
    tileSize?: number;
}): Promise<boolean>;

export declare const SDK_VERSION = "js-1.0.1";
export declare const DEFAULT_API_URL = "https://api.logludo.com/v0";
export declare const GAME_ID_PLACEHOLDER = "__LOGLUDO_INJECT_GAME_ID_HERE__";
export declare class LogLudoClient {
    initialized: boolean;
    sessionId: string;
    deviceId: string;
    bucket: number;
    daysSinceInstall: number;
    sessionCount: number;
    activeMask: number;
    firstOpenDate: number;
    installTime: number;
    isFirstSessionToday: boolean;
    isDev: boolean;
    framework: string;
    private _options;
    private _storage;
    private _completedFunnelSteps;
    private _completedFunnelDropoffs;
    private _eventBuffer;
    private _bufferRaws;
    private _inFlightBatchCount;
    private _isFlushing;
    private _flushQueued;
    private _flushQueuedForce;
    private _offlineDirty;
    private _retryAfterTime;
    private _retryBackoffMs;
    private _recentEventHistory;
    private _dedupHistoryLimit;
    private _dedupWarnedAt;
    private _frame;
    private _spamTracker;
    private _pathCallTracker;
    private _rateWarnedAt;
    private _eventsThisSecond;
    private _lastEventSecond;
    private _lastFlushTime;
    private _gameIdWarned;
    private _activeExperiments;
    private _experimentFlags;
    private _experimentsLoaded;
    private _experimentReadyCallbacks;
    private _experimentWarned;
    private _expTimeoutHandle;
    private _trackedPaths;
    private _targetKeyMap;
    private _targetKeySeq;
    private _activeLinks;
    private _linkSeq;
    private _aggregates;
    private _sessionStartTimeMs;
    private _currentSceneName;
    private _currentSceneExplicit;
    private _sceneEnterTimeMs;
    private _scenePingSent;
    private _lastScenePingMs;
    private _sessionEnded;
    private _networkWarnedAt;
    private _fpsSamples;
    private _lastRafTime;
    private _rafId;
    private _flushTimer;
    private _offlineSaveTimer;
    private _cleanupListeners;
    private _userTraits;
    private _explicitFlushInterval;
    constructor(initialOptions?: LogLudoOptions);
    private _logRank;
    private _log;
    /**
     * Upload failures are expected in flaky networks, `file://` previews, and ad
     * blockers. They must never spam console.error every flush cycle: log at info
     * level (dev-only) and at most once per 15 seconds. Events stay buffered and are
     * retried with exponential backoff by `_markFlushFailed`.
     */
    private _warnUploadFailure;
    private _storageKey;
    private _applyOptions;
    configure(options: LogLudoOptions): this;
    init(options?: LogLudoOptions): this;
    private _loadOfflineBuffer;
    private _loadOrCreateDeviceData;
    private _generateDeviceId;
    saveDeviceData(): void;
    saveOffline(): void;
    private _loadCachedExperiments;
    private _flushPendingCrashFromStorage;
    private _attachBrowserListeners;
    private _detachListeners;
    private _startTimers;
    private _stopTimers;
    private _ensureRafLoop;
    private _emitPerformancePing;
    enterScene(sceneName: string): this;
    enter_scene(sceneName: string): this;
    setScene(sceneName: string): this;
    set_scene(sceneName: string): this;
    identify(userId: string, traits?: Record<string, unknown>): this;
    isExperimentsReady(): boolean;
    is_experiments_ready(): boolean;
    private _hashExperimentBucket;
    private _flushExperimentCallbacks;
    whenExperimentsReady(callback: () => void, timeoutMs?: number): void;
    when_experiments_ready(callback: () => void, timeoutMs?: number): void;
    experiment(name: string, defaultOrPct?: boolean | number, fallbackPct?: number): boolean;
    fetchExperiments(): Promise<void>;
    private _retroactivelyTagBufferedExperiments;
    private _attachExperimentContext;
    private _resolveTrackKey;
    trackPath(target: TrackTarget, maxLength?: number): this;
    track_path(target: TrackTarget, maxLength?: number): this;
    samplePath(target: TrackTarget, x: number, y: number): this;
    sample_path(target: TrackTarget, x: number, y: number): this;
    stopTrackingPath(target: TrackTarget): this;
    stop_tracking_path(target: TrackTarget): this;
    startLink(scope?: string): string;
    start_link(scope?: string): string;
    getLink(scope?: string): string | undefined;
    get_link(scope?: string): string | undefined;
    clearLink(scope?: string): void;
    clear_link(scope?: string): void;
    private _formatAggregate;
    aggregateAdd(name: string, value: number | string, type?: AggregateType): this;
    aggregate_add(name: string, value: number | string, type?: AggregateType): this;
    aggregatePop(name: string): AggregateValue | undefined;
    aggregate_pop(name: string): AggregateValue | undefined;
    aggregateGetAll(pop?: boolean): Record<string, AggregateValue>;
    aggregate_get_all(pop?: boolean): Record<string, AggregateValue>;
    funnelStep(stepId: string, payload?: EventPayload): boolean;
    funnel_step(stepId: string, payload?: EventPayload): boolean;
    funnelDropoff(stepId: string, reason?: string, payload?: EventPayload): boolean;
    funnel_dropoff(stepId: string, reason?: string, payload?: EventPayload): boolean;
    private _purgeUnflushedSpam;
    private _checkStepSpam;
    sendEvent(name: EventCategory | (string & {}), payload?: EventPayload): boolean;
    send_event(name: EventCategory | (string & {}), payload?: EventPayload): boolean;
    flush(force?: boolean, useKeepalive?: boolean): Promise<boolean>;
    flushEvents(force?: boolean): Promise<boolean>;
    flush_events(force?: boolean): Promise<boolean>;
    private _markFlushFailed;
    private _clearPending;
    handleException(err: {
        message?: string;
        stack?: string;
    } | Error | unknown, extra?: {
        action?: string;
        severity?: string;
        currentScene?: string;
    }): void;
    handle_exception(err: {
        message?: string;
        stack?: string;
    } | Error | unknown, extra?: {
        action?: string;
        severity?: string;
        currentScene?: string;
    }): void;
    private _endSession;
    captureScene(sceneNameOrOptions?: string | CaptureSceneOptions, maybeOptions?: CaptureSceneOptions): Promise<boolean>;
    capture_room(sceneNameOrOptions?: string | CaptureSceneOptions, maybeOptions?: CaptureSceneOptions): Promise<boolean>;
    /**
     * Zero-dependency adapter for Phaser 3 (`Phaser.Game`).
     * Automatically attaches canvas capture, version metadata, and Phaser scene transitions.
     */
    attachPhaser(phaserGame: any, options?: PhaserAttachOptions): () => void;
    attach_phaser(phaserGame: any, options?: PhaserAttachOptions): () => void;
    getQueuedEventCount(): number;
    /** Current periodic flush cadence in milliseconds. */
    getFlushIntervalMs(): number;
    destroy(): void;
}
export declare const LOGLUDO: LogLudoClient;


export default LOGLUDO;
