/**
 * Shared TypeScript types for KAILASA Live
 * Used by both backend and frontend
 */

// ============================================================================
// Enums
// ============================================================================

export enum UserRole {
  ADMIN = 'ADMIN',
  OPERATOR = 'OPERATOR',
}

export enum ConnectionStatus {
  PENDING = 'PENDING',
  CONNECTED = 'CONNECTED',
  DISCONNECTED = 'DISCONNECTED',
  ERROR = 'ERROR',
}

export enum ApplicationStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ERROR = 'ERROR',
}

export enum StreamType {
  INGEST = 'INGEST',
  PUBLISH = 'PUBLISH',
}

export enum StreamStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum RouteType {
  ABR = 'ABR',
  TRANSMUX = 'TRANSMUX',
}

export enum RouteMode {
  PULL = 'PULL',
  PUSH = 'PUSH',
}

export enum SyncStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  ROLLED_BACK = 'ROLLED_BACK',
}

export enum EntityType {
  SERVER = 'SERVER',
  APPLICATION = 'APPLICATION',
  STREAM = 'STREAM',
  ROUTE = 'ROUTE',
  INGEST_CONFIG = 'INGEST_CONFIG',
  CREDENTIALS = 'CREDENTIALS',
  USER = 'USER',
  GLOBAL_SETTINGS = 'GLOBAL_SETTINGS',
  INTERFACE = 'INTERFACE',
  PULL_RULE = 'PULL_RULE',
  REPUBLISH_RULE = 'REPUBLISH_RULE',
  DVR_RULE = 'DVR_RULE',
}

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
}

// ============================================================================
// Base Types
// ============================================================================

export interface BaseEntity {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// User Types
// ============================================================================

export interface User extends BaseEntity {
  username: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface UserCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// ============================================================================
// Server Types
// ============================================================================

export interface Server extends BaseEntity {
  name: string;
  hostname: string;
  port: number;
  connectionStatus: ConnectionStatus;
  lastHealthCheck: string | null;
  healthCheckError: string | null;
}

export interface ServerCreateInput {
  name: string;
  hostname: string;
  port: number;
  username: string;
  password: string;
}

export interface ServerUpdateInput {
  name?: string;
  hostname?: string;
  port?: number;
  username?: string;
  password?: string;
}

export interface ServerCredentials {
  username: string;
  password: string;
}

export interface ServerHealthStatus {
  serverId: string;
  status: ConnectionStatus;
  lastCheck: string;
  error: string | null;
  nimbleVersion?: string;
  uptime?: number;
}

// ============================================================================
// Application Types
// ============================================================================

export interface Application extends BaseEntity {
  serverId: string;
  name: string;
  description: string | null;
  status: ApplicationStatus;
}

export interface ApplicationCreateInput {
  serverId: string;
  name: string;
  description?: string;
}

export interface ApplicationUpdateInput {
  name?: string;
  description?: string;
  status?: ApplicationStatus;
}

export interface ApplicationWithServer extends Application {
  server: Server;
}

// ============================================================================
// Stream Types
// ============================================================================

export interface Stream extends BaseEntity {
  applicationId: string;
  name: string;
  type: StreamType;
  status: StreamStatus;
}

export interface StreamCreateInput {
  applicationId: string;
  name: string;
  type: StreamType;
}

export interface StreamUpdateInput {
  name?: string;
  status?: StreamStatus;
}

export interface StreamWithDetails extends Stream {
  application: Application;
  ingestConfiguration?: IngestConfiguration;
  publishingCredentials?: PublishingCredentialsSafe;
  routes: Route[];
}

// ============================================================================
// Route Types
// ============================================================================

export interface Route extends BaseEntity {
  streamId: string;
  name: string;
  type: RouteType;
  sourceStream: string | null;
  outputFormat: string | null;
  bitrateKbps: number | null;
  resolution: string | null;
}

export interface RouteCreateInput {
  streamId: string;
  name: string;
  type: RouteType;
  sourceStream?: string;
  outputFormat?: string;
  bitrateKbps?: number;
  resolution?: string;
}

export interface RouteUpdateInput {
  name?: string;
  sourceStream?: string;
  outputFormat?: string;
  bitrateKbps?: number;
  resolution?: string;
}

// ============================================================================
// IngestConfiguration Types
// ============================================================================

export interface IngestConfiguration {
  id: string;
  streamId: string;
  protocol: string;
  port: number | null;
  mountPoint: string | null;
  requireAuth: boolean;
  allowedIpAddresses: string | null;
}

export interface IngestConfigurationCreateInput {
  streamId: string;
  protocol: string;
  port?: number;
  mountPoint?: string;
  requireAuth?: boolean;
  allowedIpAddresses?: string;
}

export interface IngestConfigurationUpdateInput {
  protocol?: string;
  port?: number;
  mountPoint?: string;
  requireAuth?: boolean;
  allowedIpAddresses?: string;
}

// ============================================================================
// PublishingCredentials Types
// ============================================================================

export interface PublishingCredentials extends BaseEntity {
  streamId: string;
  username: string;
  password: string;
}

export interface PublishingCredentialsSafe extends BaseEntity {
  streamId: string;
  username: string;
  // password is excluded for security
}

export interface PublishingCredentialsCreateInput {
  streamId: string;
  username: string;
  password: string;
}

export interface PublishingCredentialsUpdateInput {
  username?: string;
  password?: string;
}

// ============================================================================
// AuditLog Types
// ============================================================================

export interface AuditLog {
  id: string;
  userId: string;
  entityType: EntityType;
  entityId: string;
  action: AuditAction;
  changesBefore: Record<string, unknown> | null;
  changesAfter: Record<string, unknown> | null;
  ipAddress: string | null;
  userAgent: string | null;
  timestamp: string;
}

export interface AuditLogWithUser extends AuditLog {
  user: User;
}

export interface AuditLogQuery {
  entityType?: EntityType;
  entityId?: string;
  userId?: string;
  action?: AuditAction;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
}

export interface ApiError {
  message: string;
  code?: string;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================================================
// Monitoring Types
// ============================================================================

export interface MonitoringStats {
  totalServers: number;
  connectedServers: number;
  disconnectedServers: number;
  totalApplications: number;
  totalStreams: number;
  activeStreams: number;
  totalRoutes: number;
}

export interface StreamMetrics {
  streamId: string;
  streamName: string;
  status: StreamStatus;
  bitrate?: number;
  viewers?: number;
  uptime?: number;
  lastUpdate: string;
}

// ============================================================================
// Validation Types
// ============================================================================

export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

// ============================================================================
// Nimble Streamer Integration Types
// ============================================================================

export * from './nimble';
