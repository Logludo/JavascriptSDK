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
