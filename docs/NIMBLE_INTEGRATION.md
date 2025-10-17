# Nimble Streamer Integration Guide

Complete guide for configuring and using the KAILASA Live Nimble Streamer integration.

## Table of Contents
- [Overview](#overview)
- [Prerequisites](#prerequisites)
- [Configuration](#configuration)
- [Architecture](#architecture)
- [Features](#features)
- [Usage](#usage)
- [API Reference](#api-reference)
- [Troubleshooting](#troubleshooting)

## Overview

KAILASA Live automatically manages Nimble Streamer configurations through a hybrid SSH + HTTP API approach. Changes to Applications and Streams in the database automatically sync to your Nimble server with zero downtime.

### Key Features

- ⚡ **Zero-Downtime Updates**: Configuration hot-reload without interrupting active streams
- 🔄 **Automatic Sync**: Database changes automatically propagate to Nimble
- 📦 **Version Control**: Every change creates a backup for easy rollback
- 🔐 **Secure SSH**: Private key authentication for file transfers
- 🎯 **ABR Auto-Detection**: Automatically detects multi-bitrate streams
- ✅ **Validation**: Pre-upload configuration validation
- 📊 **Monitoring**: Real-time server statistics and connection tracking
- ↩️ **One-Click Rollback**: Restore any previous configuration version

## Prerequisites

### Nimble Streamer Server Requirements

1. **Nimble Streamer** installed and running
2. **SSH Access** with private key authentication
3. **HTTP API** enabled (default port 8082)
4. **Write permissions** to `/etc/nimble/rules.conf`

### SSH Setup

```bash
# On KAILASA Live server, generate SSH key pair
ssh-keygen -t ed25519 -f /root/.ssh/nimble_ed25519 -N ""

# Copy public key to Nimble server
ssh-copy-id -i /root/.ssh/nimble_ed25519.pub nimble-user@nimble-server-ip

# Test connection
ssh -i /root/.ssh/nimble_ed25519 nimble-user@nimble-server-ip "echo Success"
```

### Nimble User Setup

On your Nimble server:

```bash
# Create dedicated user for KAILASA Live
sudo useradd -m -s /bin/bash nimble-manager

# Grant write permissions to rules.conf
sudo chown nimble-manager:nimble /etc/nimble/rules.conf
sudo chmod 664 /etc/nimble/rules.conf

# Add SSH public key
sudo mkdir -p /home/nimble-manager/.ssh
sudo vim /home/nimble-manager/.ssh/authorized_keys
# Paste the public key from /root/.ssh/nimble_ed25519.pub
sudo chown -R nimble-manager:nimble-manager /home/nimble-manager/.ssh
sudo chmod 700 /home/nimble-manager/.ssh
sudo chmod 600 /home/nimble-manager/.ssh/authorized_keys
```

## Configuration

### Backend Environment Variables

Add these to `/root/kailasa_live/backend/.env`:

```env
# Nimble SSH Configuration
NIMBLE_SSH_HOST=your-nimble-server-ip
NIMBLE_SSH_PORT=22
NIMBLE_SSH_USER=nimble-manager
NIMBLE_SSH_KEY_PATH=/root/.ssh/nimble_ed25519

# Nimble HTTP API Configuration
NIMBLE_HTTP_HOST=your-nimble-server-ip
NIMBLE_HTTP_PORT=8082
NIMBLE_API_TOKEN=your-secure-api-token-here  # Optional
```

### Database Migration

Run Prisma migrations to create Nimble integration tables:

```bash
cd /root/kailasa_live/backend
npx prisma migrate dev --name nimble_integration
npx prisma generate
```

### Verify Configuration

Test connectivity from backend:

```bash
cd /root/kailasa_live/backend
node -e "
const { createSSHService } = require('./dist/services/sshService');
const { createNimbleHttpClient } = require('./dist/services/nimbleHttpClient');

async function test() {
  const ssh = createSSHService('test');
  const http = createNimbleHttpClient('test');

  console.log('SSH Test:', await ssh.testConnection());
  console.log('HTTP Test:', await http.testConnection());
}

test().catch(console.error);
"
```

## Architecture

### Sync Workflow

```
Database Change (Application/Stream CRUD)
    ↓
Auto-Sync Trigger (background, non-blocking)
    ↓
Generate rules.conf JSON (from database models)
    ↓
Validate Configuration (comprehensive validation)
    ↓
Create Backup (current version saved)
    ↓
Upload via SSH/SFTP (/etc/nimble/rules.conf)
    ↓
Hot-Reload via HTTP API (POST /manage/reload)
    ↓
Update Database (increment version, log operation)
    ↓
Success ✓ (or Automatic Rollback on failure)
```

### Component Architecture

```
┌─────────────────────────────────────────────────┐
│              Frontend (React)                   │
│  - NimbleSyncStatus                             │
│  - NimbleSyncHistory                            │
│  - NimbleBackupRollback                         │
└─────────────────┬───────────────────────────────┘
                  │ REST API
┌─────────────────▼───────────────────────────────┐
│           Backend (Express)                     │
│  - nimbleRoutes (REST endpoints)                │
│  - nimbleSyncService (orchestration)            │
│  - nimbleConfigGenerator (rules.conf builder)   │
│  - sshService (file transfer)                   │
│  - nimbleHttpClient (monitoring/reload)         │
│  - nimbleAutoSync (CRUD hooks)                  │
└─────────────────┬───────────────────────────────┘
                  │ SSH + HTTP
┌─────────────────▼───────────────────────────────┐
│         Nimble Streamer Server                  │
│  - /etc/nimble/rules.conf (configuration)       │
│  - HTTP API :8082 (management)                  │
│  - RTMP :1935 (streaming)                       │
└─────────────────────────────────────────────────┘
```

### Database Schema

**NimbleConfig**: Active configuration storage
- id, serverId, rulesConf (JSON), version, isActive, timestamps

**NimbleConfigBackup**: Version history for rollback
- id, serverId, rulesConf (JSON), version, reason, createdAt

**NimbleSyncLog**: Operation audit trail
- id, serverId, action, status, details, error, startedAt, completedAt

## Features

### 1. Automatic Sync

Changes to Applications or Streams automatically trigger Nimble sync:

```typescript
// Create Application
POST /api/applications
// → Automatic sync triggered in background

// Update Stream
PUT /api/streams/:id
// → Automatic sync triggered in background

// Delete Application
DELETE /api/applications/:id
// → Automatic sync triggered in background
```

### 2. Manual Sync

Trigger sync manually via UI or API:

```bash
# Via API
curl -X POST https://live.ecitizen.media/api/nimble/:serverId/sync \
  -H "Authorization: Bearer $TOKEN"

# Via UI
# Click "Sync Now" button in Nimble Sync Status component
```

### 3. Configuration Backup & Rollback

Every sync creates a backup. Rollback to any previous version:

```bash
# List backups
GET /api/nimble/:serverId/backups

# Rollback to version 5
POST /api/nimble/:serverId/rollback
Content-Type: application/json
{"version": 5}
```

### 4. ABR Auto-Detection

Automatically creates ABR (Adaptive Bitrate) ladders from stream names:

```typescript
// Streams with quality suffixes are grouped:
live_1080p  ┐
live_720p   ├─→ ABR ladder "live" with 3 variants
live_480p   ┘

// Generated ABR configuration:
{
  "abr_app": "myapp",
  "abr_stream": "live",
  "streams": [
    {"app": "myapp", "stream": "live_1080p"},
    {"app": "myapp", "stream": "live_720p"},
    {"app": "myapp", "stream": "live_480p"}
  ]
}
```

Supported patterns: `_1080p`, `_720p`, `_480p`, `_360p`, `_240p`, `_high`, `_medium`, `_low`

### 5. Real-Time Monitoring

Track server health, connections, and streams:

```bash
# Server status
GET /api/nimble/:serverId/status

# Active connections
GET /api/nimble/:serverId/connections

# Stream statistics
GET /api/nimble/:serverId/streams/:appName

# Connectivity test
GET /api/nimble/:serverId/connectivity
```

## Usage

### Frontend Integration

Add Nimble components to server management page:

```tsx
import {
  NimbleSyncStatus,
  NimbleSyncHistory,
  NimbleBackupRollback
} from '@/components/nimble';

function ServerDetailPage({ serverId }: { serverId: string }) {
  return (
    <Stack spacing={3}>
      <NimbleSyncStatus serverId={serverId} />
      <NimbleSyncHistory serverId={serverId} limit={20} />
      <NimbleBackupRollback
        serverId={serverId}
        onRollbackSuccess={() => {
          // Refresh data after rollback
        }}
      />
    </Stack>
  );
}
```

### Backend API Usage

```typescript
import { createNimbleSyncService } from './services/nimbleSyncService';

// Trigger manual sync
const syncService = createNimbleSyncService(serverId);
const result = await syncService.syncConfiguration();

if (result.success) {
  console.log(`Synced to version ${result.version}`);
} else {
  console.error(`Sync failed: ${result.error}`);
}

// Rollback
const rollbackResult = await syncService.rollbackConfiguration(5);

// Get history
const history = await syncService.getSyncHistory(20);

// Test connectivity
const connectivity = await syncService.testConnectivity();
```

## API Reference

### POST /api/nimble/:serverId/sync
Trigger configuration sync

**Response:**
```json
{
  "success": true,
  "message": "Configuration synced successfully",
  "data": {
    "version": 6,
    "rollbackAvailable": true
  }
}
```

### POST /api/nimble/:serverId/rollback
Rollback to previous version

**Request:**
```json
{"version": 5}
```

**Response:**
```json
{
  "success": true,
  "message": "Rolled back to version 5",
  "data": {"version": 5}
}
```

### GET /api/nimble/:serverId/history
Get sync operation history

**Query Parameters:**
- `limit` (optional): Number of records to return (default: 50)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "log-id",
      "action": "SYNC",
      "status": "SUCCESS",
      "startedAt": "2025-10-17T10:30:00Z",
      "completedAt": "2025-10-17T10:30:05Z"
    }
  ]
}
```

### GET /api/nimble/:serverId/backups
List available backup versions

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "version": 5,
      "reason": "Pre-sync backup",
      "createdAt": "2025-10-17T10:25:00Z"
    }
  ]
}
```

### GET /api/nimble/:serverId/config
Get current active configuration

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "config-id",
    "serverId": "server-id",
    "version": 6,
    "isActive": true,
    "updatedAt": "2025-10-17T10:30:00Z"
  }
}
```

### GET /api/nimble/:serverId/status
Get server status and statistics

**Response:**
```json
{
  "success": true,
  "data": {
    "status": {
      "ok": true,
      "connections": 5,
      "uptime": 86400
    },
    "connections": [...],
    "totalStreams": 3
  }
}
```

### GET /api/nimble/:serverId/connectivity
Test SSH and HTTP connectivity

**Response:**
```json
{
  "success": true,
  "data": {
    "ssh": true,
    "http": true,
    "overall": true
  }
}
```

## Troubleshooting

### Sync Fails with SSH Error

**Problem:** Cannot connect to Nimble server via SSH

**Solutions:**
1. Verify SSH key path in `.env`
2. Test SSH manually: `ssh -i /path/to/key user@host`
3. Check key permissions: `chmod 600 /path/to/key`
4. Verify user has write access to `/etc/nimble/rules.conf`

### Sync Fails with HTTP Error

**Problem:** Cannot reload Nimble configuration

**Solutions:**
1. Verify Nimble HTTP API is enabled
2. Check firewall allows port 8082
3. Test HTTP API: `curl http://nimble-host:8082/manage/server_status`
4. Check Nimble logs: `tail -f /var/log/nimble/nimble.log`

### Configuration Validation Errors

**Problem:** Generated configuration fails validation

**Solutions:**
1. Check sync history for error details: `GET /api/nimble/:serverId/history`
2. Verify RTMP app names don't contain slashes
3. Ensure interface format is `host:port`
4. Check for duplicate app names

### Auto-Sync Not Working

**Problem:** Changes don't automatically sync to Nimble

**Solutions:**
1. Check backend logs for auto-sync errors
2. Verify `isAutoSyncEnabled()` returns true
3. Test manual sync to verify connectivity
4. Check Application/Stream CRUD operations trigger sync

### Rollback Fails

**Problem:** Cannot rollback to previous version

**Solutions:**
1. Verify backup version exists: `GET /api/nimble/:serverId/backups`
2. Check SSH/HTTP connectivity
3. Review sync logs for detailed error messages
4. Ensure Nimble server is online and accessible

## Testing

### Integration Tests

Run Nimble integration tests:

```bash
cd /root/kailasa_live/backend

# Set test environment variables
export NIMBLE_TEST_ENABLED=true
export NIMBLE_TEST_SERVER_ID=your-test-server-id

# Run tests
npm test tests/nimble.integration.test.ts
```

### Manual Testing Checklist

- [ ] Create Application → Verify sync triggered
- [ ] Update Application → Verify sync triggered
- [ ] Delete Application → Verify sync triggered
- [ ] Create Stream → Verify sync triggered
- [ ] Create ABR streams → Verify ABR detection
- [ ] Manual sync → Verify success
- [ ] Rollback → Verify configuration restored
- [ ] View sync history → Verify logs displayed
- [ ] Test connectivity → Verify SSH + HTTP status
- [ ] Monitor server stats → Verify real-time data

## Support

For issues or questions:
- Check troubleshooting section above
- Review sync logs: `GET /api/nimble/:serverId/history`
- Check backend logs: `/root/kailasa_live/backend/logs/`
- Verify Nimble server logs: `/var/log/nimble/`
