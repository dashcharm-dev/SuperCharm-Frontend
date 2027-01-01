export interface BridgeBackendDescriptor {
  id: string;
  name: string;
  kind: string;
  capabilities: Record<string, unknown>;
}

export interface BridgeBackendAdapter {
  descriptor: BridgeBackendDescriptor;
  health(): Promise<{ statusCode: number; body: string }>;
  synthesize(request: unknown): Promise<{ wav: Buffer }>;
}

export interface BridgeConfig {
  host: string;
  port: number;
  exe: string;
  cacheDir?: string;
  engines?: Partial<Record<"classic" | "diffsinger", string>>;
  singers?: Array<Pick<BridgeBackendAdapter, 'synthesize'> & {
    summary: { id: number; name: string; kind: 'classic' | 'diffsinger' };
  }>;
  backends?: Map<string, BridgeBackendAdapter> | Record<string, BridgeBackendAdapter>;
}

export function resolveBackendConfig(overrides?: Partial<BridgeConfig> & { classicUrl?: string; diffsingerUrl?: string }): BridgeConfig;
export function createBackendRegistry(config?: BridgeConfig): Map<string, BridgeBackendAdapter>;
export function handleBridge(
  req: unknown,
  res: unknown,
  config?: BridgeConfig,
): Promise<boolean>;
