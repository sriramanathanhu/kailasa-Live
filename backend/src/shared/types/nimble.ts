// Nimble Streamer Integration Types

// Nimble Rules.conf Structure
export interface NimbleRulesConfig {
  Routes?: NimbleRoute[];
  RTMP?: NimbleRTMPConfig;
}

export interface NimbleRoute {
  host: string;
  path: string;
  origin: string;
  protocols: string[];
  auth?: NimbleAuth;
}

export interface NimbleRTMPConfig {
  interfaces: string[];
  login?: string;
  password?: string;
  duration?: number;
  chunk_count?: number;
  protocols: string[];
  apps: NimbleApp[];
}

export interface NimbleApp {
  app_name: string;
  protocols?: string[];
  abr_settings?: NimbleABRSetting[];
  ingest?: NimbleIngest[];
  routes?: NimbleAppRoute[];
}

export interface NimbleABRSetting {
  abr_app: string;
  abr_stream: string;
  streams: NimbleABRStream[];
}

export interface NimbleABRStream {
  app: string;
  stream: string;
}

export interface NimbleIngest {
  url: string;
  stream_name?: string;
}

export interface NimbleAppRoute {
  mode: 'pull' | 'push';
  url: string;
  stream?: string;
}

export interface NimbleAuth {
  login?: string;
  password?: string;
}

// Nimble HTTP API Response Types
export interface NimbleServerStatus {
  ok: boolean;
  connections: number;
  bytes_in: number;
  bytes_out: number;
  uptime: number;
  cpu_usage?: number;
  memory_usage?: number;
}

export interface NimbleConnectionStats {
  client_id: string;
  app: string;
  stream: string;
  client_ip: string;
  protocol: string;
  bytes_in: number;
  bytes_out: number;
  duration: number;
  connected_at: string;
}

export interface NimbleStreamStats {
  app: string;
  stream: string;
  publishers: number;
  subscribers: number;
  bytes_in: number;
  bytes_out: number;
  bitrate_in: number;
  bitrate_out: number;
  uptime: number;
}

export interface NimbleLiveStream {
  app: string;
  stream: string;
  protocols: string[];
  bandwidth: number;
  viewers: number;
  duration: number;
}

export interface NimbleSession {
  session_id: string;
  ip: string;
  app: string;
  stream: string;
  protocol: string;
  started_at: number;
  bytes_sent: number;
}

// Configuration Sync Types
export interface ConfigSyncResult {
  success: boolean;
  version: number;
  message: string;
  error?: string;
  rollbackAvailable: boolean;
}

export interface ConfigValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// SSH Operation Types
export interface SSHConnectionConfig {
  host: string;
  port: number;
  username: string;
  privateKey: string;
}

export interface SSHOperationResult {
  success: boolean;
  output?: string;
  error?: string;
}
