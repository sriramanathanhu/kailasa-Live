# Data Model: KAILASA Live Platform

**Feature**: KAILASA Live - Streaming Management Platform
**Branch**: `001-kailasa-live-streaming`
**Date**: 2025-10-14
**Purpose**: Define database schema and entity relationships

## Overview

This document defines the complete data model for KAILASA Live, including all entities, relationships, constraints, and validation rules derived from the feature specification.

## Entity Relationship Diagram

```
┌─────────────┐
│    User     │
└──────┬──────┘
       │ created_by
       ↓
┌─────────────┐      1:N      ┌──────────────┐
│   Server    │───────────────→│ Application  │
└──────┬──────┘                └──────┬───────┘
       │                              │ 1:N
       │ 1:N                          ↓
       │                       ┌──────────────┐      1:N      ┌─────────────┐
       │                       │   Stream     │───────────────→│   Route     │
       │                       └──────┬───────┘                └─────────────┘
       │                              │ 1:1
       │                              ↓
       │                       ┌──────────────┐
       │                       │IngestConfig  │
       │                       └──────────────┘
       │ 1:N
       ↓
┌──────────────┐
│ AuditLog     │
└──────────────┘

Publishing Credentials (0:1 relationship with Application or Stream)
```

## Core Entities

### 1. User

**Purpose**: Platform user with authentication and authorization

**Table Name**: `users`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique user identifier |
| username | VARCHAR(50) | UNIQUE NOT NULL | Login username |
| email | VARCHAR(255) | UNIQUE NOT NULL | User email address |
| password_hash | VARCHAR(255) | NOT NULL | Bcrypt hashed password |
| role | ENUM | NOT NULL | admin, operator, viewer |
| created_at | TIMESTAMP | DEFAULT NOW() | Account creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |
| last_login | TIMESTAMP | NULL | Last login timestamp |

**Validation Rules**:
- username: 3-50 characters, alphanumeric + underscore/dash
- email: valid email format (RFC 5322)
- password: minimum 12 characters (enforced before hashing)
- role: one of {admin, operator, viewer}

**Indexes**:
- PRIMARY KEY on id
- UNIQUE INDEX on username
- UNIQUE INDEX on email

**Prisma Schema**:
```prisma
model User {
  id            String    @id @default(uuid())
  username      String    @unique @db.VarChar(50)
  email         String    @unique @db.VarChar(255)
  passwordHash  String    @map("password_hash") @db.VarChar(255)
  role          UserRole
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")
  lastLogin     DateTime? @map("last_login")

  servers       Server[]
  auditLogs     AuditLog[]

  @@map("users")
}

enum UserRole {
  ADMIN
  OPERATOR
  VIEWER
}
```

---

### 2. Server

**Purpose**: Registered Nimble server instance

**Table Name**: `servers`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique server identifier |
| name | VARCHAR(100) | NOT NULL | Display name for server |
| hostname | VARCHAR(255) | NOT NULL | Hostname or IP address |
| port | INTEGER | NOT NULL | Management API port |
| credentials_encrypted | TEXT | NOT NULL | AES-256 encrypted credentials JSON |
| connection_status | ENUM | DEFAULT 'pending' | online, offline, pending, error |
| last_contact | TIMESTAMP | NULL | Last successful communication |
| nimble_version | VARCHAR(50) | NULL | Detected Nimble version |
| resource_metrics | JSONB | NULL | CPU, memory, network stats |
| created_by_id | UUID | FOREIGN KEY → users.id | User who registered server |
| created_at | TIMESTAMP | DEFAULT NOW() | Registration timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Validation Rules**:
- name: 1-100 characters
- hostname: valid hostname or IP address
- port: 1-65535
- connection_status: one of {online, offline, pending, error}

**Indexes**:
- PRIMARY KEY on id
- INDEX on connection_status (for filtering)
- FOREIGN KEY on created_by_id → users.id

**State Transitions**:
- pending → online (successful connection)
- pending → error (connection failed)
- online → offline (polling timeout)
- offline → online (reconnected)
- error → online (resolved)

**Prisma Schema**:
```prisma
model Server {
  id                    String            @id @default(uuid())
  name                  String            @db.VarChar(100)
  hostname              String            @db.VarChar(255)
  port                  Int
  credentialsEncrypted  String            @map("credentials_encrypted") @db.Text
  connectionStatus      ConnectionStatus  @default(PENDING) @map("connection_status")
  lastContact           DateTime?         @map("last_contact")
  nimbleVersion         String?           @map("nimble_version") @db.VarChar(50)
  resourceMetrics       Json?             @map("resource_metrics")
  createdById           String            @map("created_by_id")
  createdAt             DateTime          @default(now()) @map("created_at")
  updatedAt             DateTime          @updatedAt @map("updated_at")

  createdBy             User              @relation(fields: [createdById], references: [id])
  applications          Application[]
  auditLogs             AuditLog[]

  @@index([connectionStatus])
  @@map("servers")
}

enum ConnectionStatus {
  ONLINE
  OFFLINE
  PENDING
  ERROR
}
```

**Credential Encryption Format** (before encryption):
```json
{
  "username": "admin",
  "password": "secret123",
  "apiKey": "optional-api-key"
}
```

---

### 3. Application

**Purpose**: Logical streaming application within a server

**Table Name**: `applications`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique application identifier |
| server_id | UUID | FOREIGN KEY → servers.id | Parent server |
| name | VARCHAR(100) | NOT NULL | Application name |
| path | VARCHAR(255) | NOT NULL | Application path (e.g., /live) |
| description | TEXT | NULL | Optional description |
| enabled | BOOLEAN | DEFAULT true | Application enabled/disabled |
| stream_count | INTEGER | DEFAULT 0 | Cached stream count |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Validation Rules**:
- name: 1-100 characters, must be unique within server
- path: valid URL path format (starts with /)
- UNIQUE constraint on (server_id, name)
- UNIQUE constraint on (server_id, path)

**Indexes**:
- PRIMARY KEY on id
- UNIQUE INDEX on (server_id, name)
- UNIQUE INDEX on (server_id, path)
- FOREIGN KEY on server_id → servers.id

**Deletion Constraint** (from spec):
- Cannot delete if active streams exist (enforced in application logic)
- Cascade delete to streams, routes, ingest configs when deleted

**Prisma Schema**:
```prisma
model Application {
  id          String    @id @default(uuid())
  serverId    String    @map("server_id")
  name        String    @db.VarChar(100)
  path        String    @db.VarChar(255)
  description String?   @db.Text
  enabled     Boolean   @default(true)
  streamCount Int       @default(0) @map("stream_count")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  server              Server               @relation(fields: [serverId], references: [id], onDelete: Cascade)
  streams             Stream[]
  publishingCreds     PublishingCredentials[]

  @@unique([serverId, name])
  @@unique([serverId, path])
  @@map("applications")
}
```

---

### 4. Stream

**Purpose**: Stream path within an application

**Table Name**: `streams`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique stream identifier |
| application_id | UUID | FOREIGN KEY → applications.id | Parent application |
| name | VARCHAR(100) | NOT NULL | Stream name |
| status | ENUM | DEFAULT 'inactive' | active, inactive |
| viewer_count | INTEGER | DEFAULT 0 | Current viewer count |
| bitrate | INTEGER | NULL | Current bitrate (kbps) |
| uptime_seconds | INTEGER | DEFAULT 0 | Uptime in seconds |
| ingest_protocol | VARCHAR(20) | NULL | RTMP, RTSP, SRT, WebRTC |
| output_protocols | TEXT[] | DEFAULT ARRAY[]::TEXT[] | Array of output protocols |
| connection_count | INTEGER | DEFAULT 0 | Active connections |
| bandwidth_usage | BIGINT | NULL | Bandwidth in bytes/sec |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Validation Rules**:
- name: 1-100 characters, must be unique within application
- status: one of {active, inactive}
- ingest_protocol: one of {RTMP, RTSP, SRT, WebRTC, null}
- UNIQUE constraint on (application_id, name)

**Indexes**:
- PRIMARY KEY on id
- UNIQUE INDEX on (application_id, name)
- INDEX on status (for filtering active streams)
- FOREIGN KEY on application_id → applications.id

**Prisma Schema**:
```prisma
model Stream {
  id               String       @id @default(uuid())
  applicationId    String       @map("application_id")
  name             String       @db.VarChar(100)
  status           StreamStatus @default(INACTIVE)
  viewerCount      Int          @default(0) @map("viewer_count")
  bitrate          Int?
  uptimeSeconds    Int          @default(0) @map("uptime_seconds")
  ingestProtocol   String?      @map("ingest_protocol") @db.VarChar(20)
  outputProtocols  String[]     @default([]) @map("output_protocols")
  connectionCount  Int          @default(0) @map("connection_count")
  bandwidthUsage   BigInt?      @map("bandwidth_usage")
  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")

  application         Application            @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  routes              Route[]
  ingestConfig        IngestConfiguration?
  publishingCreds     PublishingCredentials?

  @@unique([applicationId, name])
  @@index([status])
  @@map("streams")
}

enum StreamStatus {
  ACTIVE
  INACTIVE
}
```

---

### 5. Route

**Purpose**: Streaming operation rule (pull, push, transmux)

**Table Name**: `routes`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique route identifier |
| stream_id | UUID | FOREIGN KEY → streams.id | Parent stream |
| type | ENUM | NOT NULL | pull, push, transmux |
| source_url | TEXT | NULL | Source URL for pull routes |
| destination_url | TEXT | NULL | Destination URL for push routes |
| protocol | VARCHAR(20) | NOT NULL | RTMP, RTSP, SRT, WebRTC |
| enabled | BOOLEAN | DEFAULT true | Route enabled/disabled |
| error_state | ENUM | DEFAULT 'ok' | ok, error, warning |
| error_message | TEXT | NULL | Last error message |
| credentials_encrypted | TEXT | NULL | Encrypted credentials for route |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Validation Rules**:
- type: one of {pull, push, transmux}
- protocol: one of {RTMP, RTSP, SRT, WebRTC}
- error_state: one of {ok, error, warning}
- Pull routes require source_url
- Push routes require destination_url
- Transmux routes require both source_url and destination_url

**Indexes**:
- PRIMARY KEY on id
- INDEX on (stream_id, enabled) for active route queries
- FOREIGN KEY on stream_id → streams.id

**Prisma Schema**:
```prisma
model Route {
  id                    String      @id @default(uuid())
  streamId              String      @map("stream_id")
  type                  RouteType
  sourceUrl             String?     @map("source_url") @db.Text
  destinationUrl        String?     @map("destination_url") @db.Text
  protocol              String      @db.VarChar(20)
  enabled               Boolean     @default(true)
  errorState            ErrorState  @default(OK) @map("error_state")
  errorMessage          String?     @map("error_message") @db.Text
  credentialsEncrypted  String?     @map("credentials_encrypted") @db.Text
  createdAt             DateTime    @default(now()) @map("created_at")
  updatedAt             DateTime    @updatedAt @map("updated_at")

  stream                Stream      @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@index([streamId, enabled])
  @@map("routes")
}

enum RouteType {
  PULL
  PUSH
  TRANSMUX
}

enum ErrorState {
  OK
  ERROR
  WARNING
}
```

---

### 6. IngestConfiguration

**Purpose**: Protocol-specific ingest settings for streams

**Table Name**: `ingest_configurations`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique config identifier |
| stream_id | UUID | UNIQUE FOREIGN KEY → streams.id | Parent stream (1:1) |
| rtmp_enabled | BOOLEAN | DEFAULT false | RTMP ingest enabled |
| rtsp_enabled | BOOLEAN | DEFAULT false | RTSP ingest enabled |
| srt_enabled | BOOLEAN | DEFAULT false | SRT ingest enabled |
| webrtc_enabled | BOOLEAN | DEFAULT false | WebRTC ingest enabled |
| protocol_settings | JSONB | DEFAULT '{}' | Protocol-specific settings |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Protocol Settings JSONB Structure**:
```json
{
  "srt": {
    "latency_ms": 2000,
    "passphrase": "encrypted_value",
    "encryption": "AES-128"
  },
  "rtsp": {
    "transport": "TCP",
    "port": 554
  },
  "webrtc": {
    "whip_endpoint": "/whip/stream123",
    "ice_servers": ["stun:stun.l.google.com:19302"]
  }
}
```

**Validation Rules**:
- At least one protocol must be enabled
- stream_id must be unique (1:1 relationship)

**Indexes**:
- PRIMARY KEY on id
- UNIQUE INDEX on stream_id
- FOREIGN KEY on stream_id → streams.id

**Prisma Schema**:
```prisma
model IngestConfiguration {
  id                String   @id @default(uuid())
  streamId          String   @unique @map("stream_id")
  rtmpEnabled       Boolean  @default(false) @map("rtmp_enabled")
  rtspEnabled       Boolean  @default(false) @map("rtsp_enabled")
  srtEnabled        Boolean  @default(false) @map("srt_enabled")
  webrtcEnabled     Boolean  @default(false) @map("webrtc_enabled")
  protocolSettings  Json     @default("{}") @map("protocol_settings")
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  stream            Stream   @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@map("ingest_configurations")
}
```

---

### 7. PublishingCredentials

**Purpose**: Authentication credentials for stream publishing

**Table Name**: `publishing_credentials`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique credentials identifier |
| scope | ENUM | NOT NULL | application, stream |
| application_id | UUID | NULL FOREIGN KEY → applications.id | For application scope |
| stream_id | UUID | NULL FOREIGN KEY → streams.id | For stream scope |
| username | VARCHAR(100) | NOT NULL | Publishing username |
| password_encrypted | TEXT | NOT NULL | AES-256 encrypted password |
| custom_handler_url | TEXT | NULL | Webhook URL for custom auth |
| created_at | TIMESTAMP | DEFAULT NOW() | Creation timestamp |
| updated_at | TIMESTAMP | DEFAULT NOW() | Last update timestamp |

**Validation Rules**:
- scope: one of {application, stream}
- If scope=application, application_id must be NOT NULL and stream_id must be NULL
- If scope=stream, stream_id must be NOT NULL and application_id must be NULL
- CHECK constraint: (scope = 'application' AND application_id IS NOT NULL AND stream_id IS NULL) OR (scope = 'stream' AND stream_id IS NOT NULL AND application_id IS NULL)

**Indexes**:
- PRIMARY KEY on id
- INDEX on application_id
- INDEX on stream_id
- FOREIGN KEY on application_id → applications.id
- FOREIGN KEY on stream_id → streams.id

**Prisma Schema**:
```prisma
model PublishingCredentials {
  id                  String           @id @default(uuid())
  scope               CredentialScope
  applicationId       String?          @map("application_id")
  streamId            String?          @unique @map("stream_id")
  username            String           @db.VarChar(100)
  passwordEncrypted   String           @map("password_encrypted") @db.Text
  customHandlerUrl    String?          @map("custom_handler_url") @db.Text
  createdAt           DateTime         @default(now()) @map("created_at")
  updatedAt           DateTime         @updatedAt @map("updated_at")

  application         Application?     @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  stream              Stream?          @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@index([applicationId])
  @@index([streamId])
  @@map("publishing_credentials")
}

enum CredentialScope {
  APPLICATION
  STREAM
}
```

---

### 8. AuditLog

**Purpose**: Configuration change history for auditing

**Table Name**: `audit_logs`

**Fields**:

| Field | Type | Constraints | Description |
|-------|------|-------------|-------------|
| id | UUID | PRIMARY KEY | Unique log identifier |
| user_id | UUID | FOREIGN KEY → users.id | User who made change |
| server_id | UUID | NULL FOREIGN KEY → servers.id | Related server (if applicable) |
| action_type | VARCHAR(50) | NOT NULL | create, update, delete, etc. |
| target_entity | VARCHAR(50) | NOT NULL | server, application, stream, route |
| target_id | UUID | NOT NULL | ID of affected entity |
| before_value | JSONB | NULL | State before change |
| after_value | JSONB | NULL | State after change |
| timestamp | TIMESTAMP | DEFAULT NOW() | When action occurred |

**Validation Rules**:
- action_type: one of {create, update, delete, enable, disable, etc.}
- target_entity: one of {server, application, stream, route, credentials}

**Indexes**:
- PRIMARY KEY on id
- INDEX on (target_entity, target_id) for entity history queries
- INDEX on timestamp DESC for recent activity
- FOREIGN KEY on user_id → users.id
- FOREIGN KEY on server_id → servers.id (optional reference)

**Prisma Schema**:
```prisma
model AuditLog {
  id            String   @id @default(uuid())
  userId        String   @map("user_id")
  serverId      String?  @map("server_id")
  actionType    String   @map("action_type") @db.VarChar(50)
  targetEntity  String   @map("target_entity") @db.VarChar(50)
  targetId      String   @map("target_id")
  beforeValue   Json?    @map("before_value")
  afterValue    Json?    @map("after_value")
  timestamp     DateTime @default(now())

  user          User     @relation(fields: [userId], references: [id])
  server        Server?  @relation(fields: [serverId], references: [id], onDelete: SetNull)

  @@index([targetEntity, targetId])
  @@index([timestamp(sort: Desc)])
  @@map("audit_logs")
}
```

---

## Complete Prisma Schema

**File**: `backend/prisma/schema.prisma`

```prisma
// This is your Prisma schema file,
// learn more about it in the docs: https://pris.ly/d/prisma-schema

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ===== User Management =====

model User {
  id            String    @id @default(uuid())
  username      String    @unique @db.VarChar(50)
  email         String    @unique @db.VarChar(255)
  passwordHash  String    @map("password_hash") @db.VarChar(255)
  role          UserRole
  createdAt     DateTime  @default(now()) @map("created_at")
  updatedAt     DateTime  @updatedAt @map("updated_at")
  lastLogin     DateTime? @map("last_login")

  servers       Server[]
  auditLogs     AuditLog[]

  @@map("users")
}

enum UserRole {
  ADMIN
  OPERATOR
  VIEWER
}

// ===== Server Hierarchy =====

model Server {
  id                    String            @id @default(uuid())
  name                  String            @db.VarChar(100)
  hostname              String            @db.VarChar(255)
  port                  Int
  credentialsEncrypted  String            @map("credentials_encrypted") @db.Text
  connectionStatus      ConnectionStatus  @default(PENDING) @map("connection_status")
  lastContact           DateTime?         @map("last_contact")
  nimbleVersion         String?           @map("nimble_version") @db.VarChar(50)
  resourceMetrics       Json?             @map("resource_metrics")
  createdById           String            @map("created_by_id")
  createdAt             DateTime          @default(now()) @map("created_at")
  updatedAt             DateTime          @updatedAt @map("updated_at")

  createdBy             User              @relation(fields: [createdById], references: [id])
  applications          Application[]
  auditLogs             AuditLog[]

  @@index([connectionStatus])
  @@map("servers")
}

enum ConnectionStatus {
  ONLINE
  OFFLINE
  PENDING
  ERROR
}

model Application {
  id          String    @id @default(uuid())
  serverId    String    @map("server_id")
  name        String    @db.VarChar(100)
  path        String    @db.VarChar(255)
  description String?   @db.Text
  enabled     Boolean   @default(true)
  streamCount Int       @default(0) @map("stream_count")
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  server              Server                  @relation(fields: [serverId], references: [id], onDelete: Cascade)
  streams             Stream[]
  publishingCreds     PublishingCredentials[]

  @@unique([serverId, name])
  @@unique([serverId, path])
  @@map("applications")
}

model Stream {
  id               String       @id @default(uuid())
  applicationId    String       @map("application_id")
  name             String       @db.VarChar(100)
  status           StreamStatus @default(INACTIVE)
  viewerCount      Int          @default(0) @map("viewer_count")
  bitrate          Int?
  uptimeSeconds    Int          @default(0) @map("uptime_seconds")
  ingestProtocol   String?      @map("ingest_protocol") @db.VarChar(20)
  outputProtocols  String[]     @default([]) @map("output_protocols")
  connectionCount  Int          @default(0) @map("connection_count")
  bandwidthUsage   BigInt?      @map("bandwidth_usage")
  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")

  application         Application            @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  routes              Route[]
  ingestConfig        IngestConfiguration?
  publishingCreds     PublishingCredentials?

  @@unique([applicationId, name])
  @@index([status])
  @@map("streams")
}

enum StreamStatus {
  ACTIVE
  INACTIVE
}

// ===== Routes and Configuration =====

model Route {
  id                    String      @id @default(uuid())
  streamId              String      @map("stream_id")
  type                  RouteType
  sourceUrl             String?     @map("source_url") @db.Text
  destinationUrl        String?     @map("destination_url") @db.Text
  protocol              String      @db.VarChar(20)
  enabled               Boolean     @default(true)
  errorState            ErrorState  @default(OK) @map("error_state")
  errorMessage          String?     @map("error_message") @db.Text
  credentialsEncrypted  String?     @map("credentials_encrypted") @db.Text
  createdAt             DateTime    @default(now()) @map("created_at")
  updatedAt             DateTime    @updatedAt @map("updated_at")

  stream                Stream      @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@index([streamId, enabled])
  @@map("routes")
}

enum RouteType {
  PULL
  PUSH
  TRANSMUX
}

enum ErrorState {
  OK
  ERROR
  WARNING
}

model IngestConfiguration {
  id                String   @id @default(uuid())
  streamId          String   @unique @map("stream_id")
  rtmpEnabled       Boolean  @default(false) @map("rtmp_enabled")
  rtspEnabled       Boolean  @default(false) @map("rtsp_enabled")
  srtEnabled        Boolean  @default(false) @map("srt_enabled")
  webrtcEnabled     Boolean  @default(false) @map("webrtc_enabled")
  protocolSettings  Json     @default("{}") @map("protocol_settings")
  createdAt         DateTime @default(now()) @map("created_at")
  updatedAt         DateTime @updatedAt @map("updated_at")

  stream            Stream   @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@map("ingest_configurations")
}

model PublishingCredentials {
  id                  String           @id @default(uuid())
  scope               CredentialScope
  applicationId       String?          @map("application_id")
  streamId            String?          @unique @map("stream_id")
  username            String           @db.VarChar(100)
  passwordEncrypted   String           @map("password_encrypted") @db.Text
  customHandlerUrl    String?          @map("custom_handler_url") @db.Text
  createdAt           DateTime         @default(now()) @map("created_at")
  updatedAt           DateTime         @updatedAt @map("updated_at")

  application         Application?     @relation(fields: [applicationId], references: [id], onDelete: Cascade)
  stream              Stream?          @relation(fields: [streamId], references: [id], onDelete: Cascade)

  @@index([applicationId])
  @@index([streamId])
  @@map("publishing_credentials")
}

enum CredentialScope {
  APPLICATION
  STREAM
}

// ===== Audit Trail =====

model AuditLog {
  id            String   @id @default(uuid())
  userId        String   @map("user_id")
  serverId      String?  @map("server_id")
  actionType    String   @map("action_type") @db.VarChar(50)
  targetEntity  String   @map("target_entity") @db.VarChar(50)
  targetId      String   @map("target_id")
  beforeValue   Json?    @map("before_value")
  afterValue    Json?    @map("after_value")
  timestamp     DateTime @default(now())

  user          User     @relation(fields: [userId], references: [id])
  server        Server?  @relation(fields: [serverId], references: [id], onDelete: SetNull)

  @@index([targetEntity, targetId])
  @@index([timestamp(sort: Desc)])
  @@map("audit_logs")
}
```

---

## Database Initialization Scripts

### Initial Migration

**File**: `backend/prisma/migrations/001_initial_schema/migration.sql`

Generated by `npx prisma migrate dev --name initial_schema`

### Seed Data

**File**: `backend/prisma/seed.ts`

```typescript
import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create admin user
  const adminPasswordHash = await bcrypt.hash('admin123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      email: 'admin@kailasa.live',
      passwordHash: adminPasswordHash,
      role: UserRole.ADMIN,
    },
  });

  console.log('Seeded admin user:', admin);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
```

---

## Query Patterns

### Common Queries

**Get Server with Applications and Stream Count**:
```typescript
const serverWithDetails = await prisma.server.findUnique({
  where: { id: serverId },
  include: {
    applications: {
      include: {
        _count: {
          select: { streams: true }
        }
      }
    }
  }
});
```

**Get Active Streams with Routes**:
```typescript
const activeStreams = await prisma.stream.findMany({
  where: { status: StreamStatus.ACTIVE },
  include: {
    application: {
      select: { name: true, server: { select: { name: true } } }
    },
    routes: { where: { enabled: true } }
  }
});
```

**Validate Deletion Constraints**:
```typescript
// Check if server can be deleted (no applications/routes)
const serverCheck = await prisma.application.count({
  where: { serverId }
});
if (serverCheck > 0) {
  throw new Error('Cannot delete server with existing applications');
}

// Check if application can be deleted (no active streams)
const activeStreamCount = await prisma.stream.count({
  where: { applicationId, status: StreamStatus.ACTIVE }
});
if (activeStreamCount > 0) {
  throw new Error('Cannot delete application with active streams');
}
```

---

## Performance Considerations

### Indexes Strategy
- Primary keys: clustered indexes for fast lookups
- Foreign keys: indexed for join performance
- Status fields: indexed for filtered queries (connection_status, stream status)
- Timestamp DESC: for recent activity queries (audit logs)
- Composite unique indexes: enforce business rules at database level

### Query Optimization
- Use select to fetch only needed fields
- Use include judiciously (avoid N+1 queries)
- Batch operations where possible (createMany, updateMany)
- Connection pooling (Prisma default: max 10 connections)
- Consider pagination for large result sets (cursor-based)

### Caching Opportunities
- Server connection status (30s cache in memory)
- Stream metrics (polling interval cache)
- Application stream count (updated on stream create/delete)
- Consider Redis for high-traffic deployments

---

## Security Considerations

### Encryption
- All credentials encrypted at rest (AES-256-GCM)
- Password hashing with bcrypt (10 rounds)
- Encryption keys stored in environment variables, never in database

### Access Control
- Row-level security considerations (future enhancement)
- Soft deletes for audit trail preservation
- Audit logging for all mutations

### Data Integrity
- Foreign key constraints enforce referential integrity
- Unique constraints prevent duplicates
- CHECK constraints for business rules (scope validation)
- Cascade deletes for hierarchical cleanup

---

## Migration Strategy

### Development
```bash
npx prisma migrate dev --name description_of_change
npx prisma generate  # Regenerate client after schema changes
npm run seed         # Optional: re-seed data
```

### Production
```bash
npx prisma migrate deploy  # Apply pending migrations
```

### Rollback Strategy
- Keep migration files in version control
- Test migrations on staging before production
- Backup database before migration
- Document manual rollback steps for complex migrations

---

## Conclusion

This data model provides:
- **Hierarchical Organization**: Server → Application → Stream → Route
- **Referential Integrity**: Foreign keys and cascade deletes
- **Audit Trail**: Complete change history
- **Type Safety**: Prisma generates TypeScript types from schema
- **Performance**: Appropriate indexes for common queries
- **Security**: Encrypted credentials, hashed passwords
- **Flexibility**: JSONB for protocol-specific configuration

Ready to proceed to API contract design.
