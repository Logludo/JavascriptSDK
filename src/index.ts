import { LOGLUDO, LogLudoClient, SDK_VERSION, DEFAULT_API_URL } from "./client";
import { minifyPath, formatCoord } from "./path";
import { detectDevMode, detectEnvironment, detectFramework } from "./environment";

export {
  LOGLUDO,
  LogLudoClient,
  SDK_VERSION,
  DEFAULT_API_URL,
  minifyPath,
  formatCoord,
  detectDevMode,
  detectEnvironment,
  detectFramework,
};

export type {
  AggregateFrequencyItem,
  AggregateType,
  AggregateValue,
  CaptureSceneOptions,
  EventCategory,
  EventPayload,
  ExperimentsResponse,
  LogLevel,
  LogLudoOptions,
  PhaserAttachOptions,
  ScenelyticsPayload,
  SpatialObjectLike,
  TelemetryEnvelope,
  TrackTarget,
} from "./types";

export default LOGLUDO;

