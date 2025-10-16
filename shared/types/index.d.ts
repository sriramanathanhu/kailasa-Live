/**
 * Shared TypeScript types for KAILASA Live
 * Used by both backend and frontend
 */
export declare enum UserRole {
    ADMIN = "ADMIN",
    OPERATOR = "OPERATOR"
}
export declare enum ConnectionStatus {
    PENDING = "PENDING",
    CONNECTED = "CONNECTED",
    DISCONNECTED = "DISCONNECTED",
    ERROR = "ERROR"
}
export declare enum StreamType {
    INGEST = "INGEST",
    PUBLISH = "PUBLISH"
}
export declare enum StreamStatus {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE"
}
export declare enum RouteType {
    ABR = "ABR",
    TRANSMUX = "TRANSMUX"
}
export declare enum EntityType {
    SERVER = "SERVER",
    APPLICATION = "APPLICATION",
    STREAM = "STREAM",
    ROUTE = "ROUTE",
    INGEST_CONFIG = "INGEST_CONFIG",
    CREDENTIALS = "CREDENTIALS",
    USER = "USER"
}
export declare enum AuditAction {
    CREATE = "CREATE",
    UPDATE = "UPDATE",
    DELETE = "DELETE",
    LOGIN = "LOGIN",
    LOGOUT = "LOGOUT"
}
export interface BaseEntity {
    id: string;
    createdAt: string;
    updatedAt: string;
}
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
export interface Application extends BaseEntity {
    serverId: string;
    name: string;
    description: string | null;
}
export interface ApplicationCreateInput {
    serverId: string;
    name: string;
    description?: string;
}
export interface ApplicationUpdateInput {
    name?: string;
    description?: string;
}
export interface ApplicationWithServer extends Application {
    server: Server;
}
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
export interface PublishingCredentials extends BaseEntity {
    streamId: string;
    username: string;
    password: string;
}
export interface PublishingCredentialsSafe extends BaseEntity {
    streamId: string;
    username: string;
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
export interface ValidationError {
    field: string;
    message: string;
}
export interface ValidationResult {
    valid: boolean;
    errors: ValidationError[];
}
//# sourceMappingURL=index.d.ts.map