// UI Redesign: TypeScript types for new entities

export interface GlobalSettings {
  id: string;
  server_id: string;
  push_login?: string;
  push_password?: string;
  protocols: string[];
  chunk_duration: number;
  chunk_count: number;
  dash_template: string;
  dvb_subtitles: boolean;
  low_latency_hls: boolean;
  hls_part_duration?: number;
  applied_server_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Interface {
  id: string;
  server_id: string;
  name: string;
  description?: string;
  type: 'NETWORK' | 'MANAGEMENT' | 'STORAGE';
  ip_address: string;
  port: number;
  protocol: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface PullRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_url: string;
  protocols: string[];
  priority: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface RepublishRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_stream: string;
  destination_url: string;
  protocol: 'RTMP' | 'RTSP' | 'SRT' | 'HLS' | 'MPEG-DASH';
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface DVRRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  stream_name: string;
  storage_path: string;
  retention_hours: number;
  segment_duration: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

// Server context type
export interface Server {
  id: string;
  name: string;
  hostname: string;
  port: number;
  connection_status: 'PENDING' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR';
  last_health_check?: string;
  created_at: string;
  updated_at: string;
}

// Application type (existing, for reference)
export interface Application {
  id: string;
  server_id: string;
  name: string;
  description?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'ERROR';
  created_at: string;
  updated_at: string;
}
