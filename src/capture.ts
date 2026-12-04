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

export function resolveTargetCanvas(
  explicit?: HTMLCanvasElement | string | (() => HTMLCanvasElement | null)
): HTMLCanvasElement | null {
  if (typeof explicit === "function") {
    try {
      const resolved = explicit();
      if (resolved && typeof resolved.toDataURL === "function") return resolved;
    } catch {
      // Ignore
    }
  } else if (typeof explicit === "string") {
    if (typeof document === "undefined") return null;
    try {
      const el = document.querySelector(explicit);
      if (el && el.tagName === "CANVAS") return el as HTMLCanvasElement;
    } catch {
      // Ignore invalid selector
    }
  } else if (explicit && typeof (explicit as HTMLCanvasElement).toDataURL === "function") {
    return explicit;
  }

  if (typeof document === "undefined") return null;

  const canvases = Array.from(document.querySelectorAll("canvas"));
  if (canvases.length === 0) return null;

  // Prefer the largest visible canvas
  let best: HTMLCanvasElement | null = null;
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

function canvasSliceToBase64(
  source: HTMLCanvasElement,
  sx: number,
  sy: number,
  sw: number,
  sh: number
): string {
  if (sx === 0 && sy === 0 && sw === source.width && sh === source.height) {
    const dataUrl = source.toDataURL("image/png");
    const idx = dataUrl.indexOf(",");
    return idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
  }

  const tileCanvas = document.createElement("canvas");
  tileCanvas.width = sw;
  tileCanvas.height = sh;
  const ctx = tileCanvas.getContext("2d");
  if (!ctx) {
    const dataUrl = source.toDataURL("image/png");
    const idx = dataUrl.indexOf(",");
    return idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, sw, sh);
  const dataUrl = tileCanvas.toDataURL("image/png");
  const idx = dataUrl.indexOf(",");
  return idx !== -1 ? dataUrl.slice(idx + 1) : dataUrl;
}

export async function captureAndUploadCanvas(params: {
  canvas: HTMLCanvasElement;
  apiUrl: string;
  gameId: string;
  gameVersion: string;
  sceneName: string;
  tileSize?: number;
}): Promise<boolean> {
  const { canvas, apiUrl, gameId, gameVersion, sceneName } = params;
  const tileSize = Math.max(256, params.tileSize || 3000);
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
      const tilePayload: CapturePayload = {
        game_id: gameId,
        game_version: gameVersion,
        room_name: sceneName,
        image_base64: base64,
        tile_x: tx,
        tile_y: ty,
      };

      const res = await fetch(captureUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tilePayload),
      });
      if (!res.ok) {
        return false;
      }
    }
  }

  const manifestPayload: CapturePayload = {
    game_id: gameId,
    game_version: gameVersion,
    room_name: sceneName,
    manifest: {
      width,
      height,
      tileSize,
      columns: cols,
      rows,
    },
  };

  const manifestRes = await fetch(captureUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(manifestPayload),
  });

  return manifestRes.ok;
}

