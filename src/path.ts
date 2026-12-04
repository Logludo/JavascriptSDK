/**
 * Formats a coordinate rounded to 1 decimal place without trailing `.0`.
 */
export function formatCoord(val: number): string {
  const t = Math.round(val * 10);
  if (t === 0) return "0";
  const neg = t < 0;
  const absT = Math.abs(t);
  const whole = Math.floor(absT / 10);
  const frac = absT % 10;
  const str = frac === 0 ? String(whole) : `${whole}.${frac}`;
  return neg ? `-${str}` : str;
}

/**
 * Offsets coordinates by anchor `(ax, ay)`, deduplicates stationary points (<0.75px),
 * simplifies collinear segments using iterative Ramer-Douglas-Peucker (1.5px tolerance),
 * and encodes into `"x0,y0;x1,y1;..."` compact format compatible with LogLudo SceneLytics.
 */
export function minifyPath(
  rawPath: ReadonlyArray<readonly [number, number]>,
  ax = 0,
  ay = 0,
  curX?: number,
  curY?: number,
  maxPoints = 0
): string {
  if (!Array.isArray(rawPath)) return "";

  const rawLen = rawPath.length;
  const startIdx = maxPoints > 0 && rawLen > maxPoints ? rawLen - maxPoints : 0;

  const pxArr: number[] = [];
  const pyArr: number[] = [];
  let lastX = 0;
  let lastY = 0;

  // 1. Offset by anchor and deduplicate stationary points (< 0.75px movement)
  for (let i = startIdx; i < rawLen; i++) {
    const p = rawPath[i];
    if (!Array.isArray(p) || p.length < 2) continue;
    const rawX = Number(p[0]);
    const rawY = Number(p[1]);
    if (!Number.isFinite(rawX) || !Number.isFinite(rawY)) continue;
    const px = rawX - ax;
    const py = rawY - ay;
    if (
      pxArr.length === 0 ||
      Math.abs(px - lastX) >= 0.75 ||
      Math.abs(py - lastY) >= 0.75
    ) {
      pxArr.push(px);
      pyArr.push(py);
      lastX = px;
      lastY = py;
    }
  }

  // Ensure final event coordinate is included if it moved since the last sampled step
  if (
    typeof curX === "number" &&
    typeof curY === "number" &&
    Number.isFinite(curX) &&
    Number.isFinite(curY)
  ) {
    if (
      pxArr.length === 0 ||
      Math.abs(curX - lastX) >= 0.75 ||
      Math.abs(curY - lastY) >= 0.75
    ) {
      pxArr.push(curX);
      pyArr.push(curY);
    }
  }

  const n = pxArr.length;
  if (n < 2) return "";

  // 2. Simplify collinear/near-straight segments via iterative Ramer-Douglas-Peucker (1.5px tolerance)
  const keep = new Array<boolean>(n).fill(false);
  keep[0] = true;
  keep[n - 1] = true;

  if (n > 2) {
    const stack: Array<[number, number]> = [[0, n - 1]];
    const epsSq = 2.25; // 1.5^2

    while (stack.length > 0) {
      const seg = stack.pop()!;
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
        let dSq: number;
        if (lenSq <= 0.0001) {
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

  // 3. Encode compact coordinate string "x0,y0;x1,y1;..."
  const parts: string[] = [];
  for (let k = 0; k < n; k++) {
    if (keep[k]) {
      parts.push(`${formatCoord(pxArr[k])},${formatCoord(pyArr[k])}`);
    }
  }
  return parts.join(";");
}

