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
