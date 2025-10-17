/**
 * Nimble Streamer Integration Types
 */

export interface NimbleSyncResult {
  success: boolean;
  message: string;
  data?: {
    version: number;
    rollbackAvailable: boolean;
  };
  error?: string;
}

export interface NimbleSyncLog {
  id: string;
  serverId: string;
  action: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'SUCCESS' | 'FAILED' | 'ROLLED_BACK';
  details?: any;
  error?: string;
  startedAt: string;
  completedAt?: string;
}

export interface NimbleBackupVersion {
  version: number;
  reason: string;
  createdAt: string;
}

export interface NimbleConfig {
  id: string;
  serverId: string;
  rulesConf: any;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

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

export interface NimbleConnectivityStatus {
  ssh: boolean;
  http: boolean;
  overall: boolean;
}

export interface NimbleComprehensiveStats {
  status: NimbleServerStatus;
  connections: NimbleConnectionStats[];
  totalStreams: number;
}
