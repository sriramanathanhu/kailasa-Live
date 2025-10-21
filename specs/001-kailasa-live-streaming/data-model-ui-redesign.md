# Data Model: Frontend Navigation Schema Redesign

**Feature**: WMSPanel-Style Hierarchical Navigation with Dynamic Forms
**Date**: 2025-10-18
**Purpose**: Define entity schemas, relationships, and state transitions for the UI redesign

## Overview

This document defines the data model for the frontend navigation redesign, including new backend entities (GlobalSettings, Interface, PullRule, RepublishRule, DVRRule) and frontend-specific types (ServerContext, FormSchema, FormField) required for dynamic form generation.

---

## Entity Relationship Diagram

```
Server (existing)
  ├─→ GlobalSettings (1:1)
  ├─→ Application (1:N) (existing, extended)
  ├─→ Interface (1:N)
  ├─→ PullRule (1:N)
  ├─→ RepublishRule (1:N)
  └─→ DVRRule (1:N)

Application (existing)
  ├─→ PullRule (1:N)
  ├─→ RepublishRule (1:N)
  └─→ DVRRule (1:N)

Frontend Context
  └─→ ServerContext (singleton state)
      └─→ affects all queries

FormSchema (frontend type)
  └─→ FormField[] (array of field definitions)
```

---

## Backend Entities (Database Models)

### 1. GlobalSettings

**Purpose**: System-wide live streaming configuration defaults for a Nimble server

**Table**: `global_settings`

```prisma
model GlobalSettings {
  id                String   @id @default(uuid())
  server_id         String   @unique
  server            Server   @relation(fields: [server_id], references: [id], onDelete: Cascade)

  // Authentication
  push_login        String?
  push_password     String?  // Encrypted with AES-256

  // Protocols
  protocols         String[] @default([]) // ["HLS", "DASH", "RTMP", etc.]

  // Chunking configuration
  chunk_duration    Int      @default(4) // seconds
  chunk_count       Int      @default(3) // number of chunks

  // DASH configuration
  dash_template     String   @default("time-based") // "time-based" | "number-based"

  // Subtitle configuration
  dvb_subtitles     Boolean  @default(false)

  // Low-latency HLS
  low_latency_hls   Boolean  @default(false)
  hls_part_duration Int?     // milliseconds, null if low_latency_hls = false

  // Multi-server application
  applied_server_ids String[] @default([]) // Other server IDs where these settings apply

  // Metadata
  created_at        DateTime @default(now())
  updated_at        DateTime @updatedAt

  @@index([server_id])
}
```

**Validation Rules**:
- `server_id`: Required, must reference existing Server
- `protocols`: Non-empty array, valid values: "HLS", "HLS (fMP4, CMAF)", "WebRTC (WHEP)", "RTMP", "RTSP", "MPEG-2 TS", "Icecast", "DASH", "SLDP Low Latency"
- `chunk_duration`: 1-60 seconds
- `chunk_count`: 1-20 chunks
- `dash_template`: "time-based" | "number-based"
- `hls_part_duration`: 200-1000 ms (if low_latency_hls = true), null otherwise
- `push_password`: Encrypted before storage, never returned in plaintext

**State Transitions**:
- `creating` → `saving` → `saved` (on initial creation)
- `saved` → `editing` → `updating` → `updated` (on modification)
- `updated` → `syncing` (when applying to Nimble server)
- `syncing` → `synced` | `error`

---

### 2. Interface

**Purpose**: Network interface configuration for accepting incoming streams (RTMP, RTSP, Icecast)

**Table**: `interfaces`

```prisma
model Interface {
  id          String   @id @default(uuid())
  server_id   String
  server      Server   @relation(fields: [server_id], references: [id], onDelete: Cascade)

  // Protocol configuration
  protocol    String   // "RTMP" | "RTSP" | "Icecast"
  ip_address  String   @default("0.0.0.0") // "Any" or specific IP
  port        Int

  // Status
  enabled     Boolean  @default(true)

  // Metadata
  created_at  DateTime @default(now())
  updated_at  DateTime @updatedAt

  @@unique([server_id, protocol, port]) // Unique per server
  @@index([server_id])
}
```

**Validation Rules**:
- `server_id`: Required, must reference existing Server
- `protocol`: Required, must be "RTMP" | "RTSP" | "Icecast"
- `ip_address`: Valid IPv4 address or "0.0.0.0" (any)
- `port`: 1-65535, unique per (server_id, protocol) combination
- `enabled`: Boolean, default true

**State Transitions**:
- `creating` → `saving` → `saved` → `enabled`
- `enabled` ↔ `disabled` (toggle)
- `enabled` → `deleting` → `deleted`

---

### 3. PullRule

**Purpose**: Configuration for pulling live streams from external sources into Nimble applications

**Table**: `pull_rules`

```prisma
model PullRule {
  id                  String      @id @default(uuid())
  server_id           String
  server              Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  application_id      String
  application         Application @relation(fields: [application_id], references: [id], onDelete: Cascade)

  // Source configuration
  protocol            String      // "RTMP" | "RTSP" | "Icecast"
  source_url          String
  fallback_urls       String[]    @default([])

  // Output configuration
  output_stream_name  String
  idle_timeout        Int         @default(30) // seconds

  // Status
  enabled             Boolean     @default(true)

  // Metadata
  tags                String[]    @default([])
  created_at          DateTime    @default(now())
  updated_at          DateTime    @updatedAt

  @@unique([application_id, output_stream_name]) // Unique per application
  @@index([server_id])
  @@index([application_id])
}
```

**Validation Rules**:
- `server_id`: Required, must reference existing Server
- `application_id`: Required, must reference existing Application with matching server_id
- `protocol`: Required, must be "RTMP" | "RTSP" | "Icecast"
- `source_url`: Required, valid URL matching protocol (rtmp://, rtsp://, http://)
- `fallback_urls`: Array of valid URLs matching protocol
- `output_stream_name`: Required, alphanumeric + underscore/dash, unique per application
- `idle_timeout`: 10-3600 seconds
- `tags`: Array of strings, max 20 tags

**State Transitions**:
- `creating` → `saving` → `saved` → `enabled` → `pulling`
- `pulling` → `active` (when stream is successfully ingested)
- `active` → `idle` (no data for idle_timeout seconds)
- `idle` → `active` (data resumes)
- `active` → `error` (source unreachable or authentication failure)
- `error` → `retrying` → `active` | `error` (exponential backoff)
- `enabled` ↔ `disabled` (manual toggle)

---

### 4. RepublishRule

**Purpose**: Configuration for pushing outgoing live streams to external CDNs or servers

**Table**: `republish_rules`

```prisma
model RepublishRule {
  id                    String      @id @default(uuid())
  server_id             String
  server                Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  source_application_id String
  source_application    Application @relation(fields: [source_application_id], references: [id], onDelete: Cascade)

  // Source configuration
  source_stream         String      // Stream name or wildcard "*"

  // Destination configuration
  destination_url       String
  destination_port      Int         @default(1935)
  destination_app       String?     // Optional application name
  destination_stream    String?     // Optional stream name

  // Authentication
  auth_schema           String      @default("none") // "none" | "basic" | "token"
  auth_username         String?
  auth_password         String?     // Encrypted with AES-256

  // Security
  use_ssl               Boolean     @default(false)

  // Status
  enabled               Boolean     @default(true)
  paused                Boolean     @default(false)

  // Metadata
  description           String?
  tags                  String[]    @default([])
  created_at            DateTime    @default(now())
  updated_at            DateTime    @updatedAt

  @@index([server_id])
  @@index([source_application_id])
}
```

**Validation Rules**:
- `server_id`: Required, must reference existing Server
- `source_application_id`: Required, must reference existing Application with matching server_id
- `source_stream`: Required, alphanumeric + underscore/dash or wildcard "*"
- `destination_url`: Required, valid hostname or IP address
- `destination_port`: 1-65535
- `auth_schema`: "none" | "basic" | "token"
- `auth_username`, `auth_password`: Required if auth_schema != "none"
- `auth_password`: Encrypted before storage
- `use_ssl`: Boolean (RTMPS if true)
- `enabled`: Boolean, default true
- `paused`: Boolean, default false (allows temporary pause without deletion)

**State Transitions**:
- `creating` → `saving` → `saved` → `enabled` → `pushing`
- `pushing` → `active` (when destination accepts stream)
- `active` → `error` (destination unreachable or rejects stream)
- `error` → `retrying` → `active` | `error` (exponential backoff)
- `enabled` ↔ `disabled` (manual toggle)
- `active` ↔ `paused` (manual pause/resume)

---

### 5. DVRRule

**Purpose**: Configuration for recording live streams to disk with loop recording and cleanup

**Table**: `dvr_rules`

```prisma
model DVRRule {
  id                  String      @id @default(uuid())
  server_id           String
  server              Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  application_id      String
  application         Application @relation(fields: [application_id], references: [id], onDelete: Cascade)

  // Recording target
  stream_name         String?     // null = all streams in application

  // Storage configuration
  recording_path      String
  loop_duration       String      // e.g., "24h", "7d", "30d"
  max_size_mb         Int         @default(10000) // Maximum file size in MB
  min_free_space_mb   Int         @default(1000)  // Stop recording if disk space below this
  cleanup_after_hours Int         @default(168)   // Delete recordings after N hours (default 7 days)

  // Mode
  read_only           Boolean     @default(false) // If true, don't record; only serve existing

  // Status
  enabled             Boolean     @default(true)

  // Metadata
  tags                String[]    @default([])
  created_at          DateTime    @default(now())
  updated_at          DateTime    @updatedAt

  @@index([server_id])
  @@index([application_id])
}
```

**Validation Rules**:
- `server_id`: Required, must reference existing Server
- `application_id`: Required, must reference existing Application with matching server_id
- `stream_name`: Alphanumeric + underscore/dash, or null (all streams)
- `recording_path`: Required, valid directory path (validated on server)
- `loop_duration`: Required, format: `\d+(h|d)` (e.g., "24h", "7d")
- `max_size_mb`: 100-1000000 MB (0.1 GB - 1 TB)
- `min_free_space_mb`: 100-100000 MB (100 MB - 100 GB)
- `cleanup_after_hours`: 1-8760 hours (1 hour - 1 year)
- `read_only`: Boolean, default false
- `enabled`: Boolean, default true

**State Transitions**:
- `creating` → `saving` → `saved` → `enabled` → `recording`
- `recording` → `active` (when stream is being recorded)
- `active` → `paused` (no active stream to record)
- `paused` → `active` (stream resumes)
- `active` → `disk_full` (min_free_space_mb threshold reached)
- `disk_full` → `active` (space available again)
- `enabled` ↔ `disabled` (manual toggle)

---

## Frontend-Specific Types

### 6. ServerContext (React Context State)

**Purpose**: Application-wide server selection state for context binding

**Type**: TypeScript interface (not persisted to database)

```typescript
interface ServerContext {
  // Current selection
  selectedServerId: string | null;
  serverName: string | null;
  connectionStatus: 'online' | 'offline' | 'unknown';

  // Actions
  setServerId: (id: string) => void;
  clearContext: () => void;
}
```

**Usage**:
```typescript
const { serverId } = useParams<{ serverId: string }>();
const { data: server } = useQuery(['server', serverId], () => fetchServer(serverId));

// Server context affects all child queries
const { data: applications } = useQuery(
  ['server', serverId, 'applications'],
  () => fetchApplications(serverId),
  { enabled: !!serverId }
);
```

**State Persistence**:
- **Primary**: URL path parameter (`/servers/:serverId`)
- **Secondary**: React Context for derived state (server name, status)
- **No localStorage/sessionStorage** (URL is single source of truth)

**State Transitions**:
- `null` → `selectedServerId` (on initial navigation to `/servers/:id`)
- `selectedServerId` → `differentServerId` (on server switch, invalidates all queries)
- `selectedServerId` → `null` (on logout or navigation away from server context)

---

### 7. FormSchema (Dynamic Form Configuration)

**Purpose**: Backend-provided schema for dynamically rendering forms

**Type**: TypeScript interface (received from API, not stored in DB)

```typescript
interface FormSchema {
  entity_type: string; // "global-settings" | "application" | "interface" | etc.
  fields: FormField[];
  validation: ValidationRule[];
  dependencies: FieldDependency[];
}

interface FormField {
  // Identity
  id: string;
  name: string; // Form field name (used in submission data)
  type: FieldType;

  // Display
  label: string;
  description: string | null;
  placeholder: string | null;

  // Validation
  required: boolean;
  default_value: any;

  // Options (for select/multiselect/dropdown)
  options: FieldOption[] | null;
  data_source: DataSource | null; // "servers" | "applications"

  // Field-specific configuration
  validation: ValidationRule[];

  // Layout hints
  grid_column_span: number; // 1-12 (Material-UI Grid columns)
  order: number; // Display order in form
}

type FieldType =
  | 'text'
  | 'password'
  | 'number'
  | 'checkbox'
  | 'dropdown'
  | 'multiselect'
  | 'tags'
  | 'array'
  | 'textarea';

interface FieldOption {
  value: string;
  label: string;
  disabled?: boolean;
}

type DataSource = 'servers' | 'applications' | null;

interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'min' | 'max' | 'email' | 'url';
  value: string | number;
  message: string;
}

interface FieldDependency {
  source_field: string;
  target_field: string;
  condition: {
    operator: 'equals' | 'notEquals' | 'contains' | 'in';
    value: any;
  };
  action: 'show' | 'hide' | 'enable' | 'disable';
}
```

**Example Schema** (Global Settings form):
```typescript
const globalSettingsSchema: FormSchema = {
  entity_type: "global-settings",
  fields: [
    {
      id: "push_login",
      name: "push_login",
      type: "text",
      label: "Push Login",
      description: "Username for RTMP/RTSP push authentication",
      placeholder: "username",
      required: false,
      default_value: null,
      options: null,
      data_source: null,
      validation: [
        { type: "minLength", value: 3, message: "Minimum 3 characters" },
        { type: "maxLength", value: 50, message: "Maximum 50 characters" }
      ],
      grid_column_span: 6,
      order: 1
    },
    {
      id: "protocols",
      name: "protocols",
      type: "multiselect",
      label: "Protocols",
      description: "Select enabled streaming protocols",
      placeholder: null,
      required: true,
      default_value: ["HLS"],
      options: [
        { value: "HLS", label: "HLS" },
        { value: "HLS (fMP4, CMAF)", label: "HLS (fMP4, CMAF)" },
        { value: "WebRTC (WHEP)", label: "WebRTC (WHEP)" },
        { value: "RTMP", label: "RTMP" },
        { value: "RTSP", label: "RTSP" },
        { value: "MPEG-2 TS", label: "MPEG-2 TS" },
        { value: "Icecast", label: "Icecast" },
        { value: "DASH", label: "DASH" },
        { value: "SLDP Low Latency", label: "SLDP Low Latency" }
      ],
      data_source: null,
      validation: [
        { type: "required", value: true, message: "Select at least one protocol" }
      ],
      grid_column_span: 12,
      order: 3
    },
    {
      id: "low_latency_hls",
      name: "low_latency_hls",
      type: "checkbox",
      label: "Enable Apple's Low-Latency HLS",
      description: null,
      placeholder: null,
      required: false,
      default_value: false,
      options: null,
      data_source: null,
      validation: [],
      grid_column_span: 12,
      order: 8
    },
    {
      id: "hls_part_duration",
      name: "hls_part_duration",
      type: "number",
      label: "HLS Part Duration (ms)",
      description: "Segment part duration for low-latency HLS",
      placeholder: "200",
      required: false,
      default_value: null,
      options: null,
      data_source: null,
      validation: [
        { type: "min", value: 200, message: "Minimum 200 ms" },
        { type: "max", value: 1000, message: "Maximum 1000 ms" }
      ],
      grid_column_span: 6,
      order: 9
    }
  ],
  validation: [],
  dependencies: [
    {
      source_field: "low_latency_hls",
      target_field: "hls_part_duration",
      condition: { operator: "equals", value: true },
      action: "show"
    }
  ]
};
```

---

## Relationship Constraints

### Foreign Key Constraints

1. **GlobalSettings → Server**: CASCADE on delete (deleting server deletes settings)
2. **Interface → Server**: CASCADE on delete
3. **PullRule → Server**: CASCADE on delete
4. **PullRule → Application**: CASCADE on delete (deleting application deletes pull rules)
5. **RepublishRule → Server**: CASCADE on delete
6. **RepublishRule → Application**: CASCADE on delete
7. **DVRRule → Server**: CASCADE on delete
8. **DVRRule → Application**: CASCADE on delete

### Unique Constraints

1. **GlobalSettings**: (server_id) - One setting per server
2. **Interface**: (server_id, protocol, port) - Unique interface per server
3. **PullRule**: (application_id, output_stream_name) - Unique stream name per app
4. **RepublishRule**: None (multiple republish rules can have same source)
5. **DVRRule**: None (multiple DVR rules can target same stream with different paths)

### Business Logic Constraints

1. **Server Deletion**: Blocked if any Applications, Interfaces, PullRules, RepublishRules, or DVRRules exist
2. **Application Deletion**: Blocked if any active PullRules, RepublishRules, or DVRRules exist
3. **PullRule Source Validation**: source_url protocol must match protocol field
4. **RepublishRule Authentication**: auth_username and auth_password required if auth_schema != "none"
5. **DVRRule Storage**: recording_path must exist and be writable on Nimble server

---

## State Transition Summary

### Entity State Machines

**CRUD Operations** (all entities):
```
null → creating → saving → saved → enabled
enabled → editing → updating → updated
enabled → disabling → disabled
disabled → enabling → enabled
enabled → deleting → deleted
```

**PullRule Streaming States**:
```
enabled → pulling → active ↔ idle
active → error → retrying → active | error
```

**RepublishRule Streaming States**:
```
enabled → pushing → active ↔ paused
active → error → retrying → active | error
```

**DVRRule Recording States**:
```
enabled → recording → active ↔ paused
active → disk_full → active (when space available)
```

**ServerContext States**:
```
null → selectedServerId → differentServerId → null
```

---

## API Response Formats

### Success Response

```typescript
interface SuccessResponse<T> {
  success: true;
  data: T;
  timestamp: string; // ISO 8601
}
```

### Error Response

```typescript
interface ErrorResponse {
  success: false;
  error: {
    code: string; // e.g., "VALIDATION_ERROR", "NOT_FOUND", "CONFLICT"
    message: string; // User-friendly message
    details?: Record<string, string[]>; // Field-specific errors
  };
  timestamp: string; // ISO 8601
}
```

### Paginated Response

```typescript
interface PaginatedResponse<T> {
  success: true;
  data: T[];
  pagination: {
    page: number;
    per_page: number;
    total: number;
    total_pages: number;
  };
  timestamp: string;
}
```

---

## Database Migration Strategy

### Migration Order

1. **M001_create_global_settings**: Create `global_settings` table with foreign key to `servers`
2. **M002_create_interfaces**: Create `interfaces` table with foreign key to `servers`
3. **M003_create_pull_rules**: Create `pull_rules` table with foreign keys to `servers` and `applications`
4. **M004_create_republish_rules**: Create `republish_rules` table with foreign keys to `servers` and `applications`
5. **M005_create_dvr_rules**: Create `dvr_rules` table with foreign keys to `servers` and `applications`
6. **M006_add_indexes**: Add performance indexes on foreign keys and frequently queried columns

### Backward Compatibility

- All new tables are independent; existing `servers`, `applications`, `streams` tables unchanged
- Frontend can operate with mix of old/new API endpoints during gradual rollout
- Old UI routes continue to work; new routes added alongside

---

## Summary

This data model defines:
- **5 new backend entities** (GlobalSettings, Interface, PullRule, RepublishRule, DVRRule)
- **2 frontend-specific types** (ServerContext, FormSchema)
- **Hierarchical relationships** (Server → [GlobalSettings, Interfaces, Rules])
- **Cascade deletion** constraints for referential integrity
- **State machines** for entity lifecycle tracking
- **Dynamic form schemas** for metadata-driven UI generation

**Next Phase**: Generate OpenAPI 3.1 contracts for CRUD endpoints supporting these entities.
