import type { AggregateType, AggregateValue, CaptureSceneOptions, EventCategory, EventPayload, LogLudoOptions, PhaserAttachOptions, TrackTarget } from "./types";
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
