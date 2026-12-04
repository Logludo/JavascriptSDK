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
