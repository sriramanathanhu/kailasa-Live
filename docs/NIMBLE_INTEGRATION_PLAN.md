# Nimble Streamer Integration Implementation Plan

**Created:** October 16, 2025
**Approach:** SSH + HTTP API Hybrid (Option A from research)
**Estimated Time:** 8-10 hours
**Status:** Planning Phase

---

## Executive Summary

Implement programmatic Nimble Streamer configuration management by combining:
1. **SSH/SCP** for writing configuration files (`/etc/nimble/rules.conf`)
2. **HTTP API** for hot-reload and monitoring
3. **Database** as source of truth for configurations

This approach provides free, full-featured configuration management without requiring WMSPanel subscription.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                  KAILASA Live Backend                        │
│                                                               │
│  ┌──────────────┐  ┌─────────────────┐  ┌────────────────┐ │
│  │ Application  │  │ Configuration   │  │ Nimble HTTP    │ │
│  │ Service      │──│ Sync Service    │──│ API Client     │ │
│  └──────────────┘  └─────────────────┘  └────────────────┘ │
│         │                   │                     │          │
│         │                   │                     │          │
│  ┌──────▼───────┐  ┌───────▼────────┐           │          │
│  │ PostgreSQL   │  │ SSH Service    │           │          │
│  │ Database     │  │ (Config Upload)│           │          │
│  └──────────────┘  └────────────────┘           │          │
└─────────────────────────────────────────────────┼──────────┘
                                                   │
                                                   │ HTTP/SSH
                         ┌─────────────────────────▼──────────┐
                         │   Nimble Streamer Server           │
                         │                                    │
                         │  ┌──────────────────────────────┐ │
                         │  │ HTTP API (Port 8082)         │ │
                         │  │ - /manage/server_status      │ │
                         │  │ - /manage/reload_config      │ │
                         │  │ - /manage/live_streams_status│ │
                         │  └──────────────────────────────┘ │
                         │                                    │
                         │  ┌──────────────────────────────┐ │
                         │  │ Configuration Files          │ │
                         │  │ - /etc/nimble/rules.conf     │ │
                         │  │ - /etc/nimble/nimble.conf    │ │
                         │  └──────────────────────────────┘ │
                         │                                    │
                         │  ┌──────────────────────────────┐ │
                         │  │ RTMP Server (Port 1935)      │ │
                         │  └──────────────────────────────┘ │
                         └────────────────────────────────────┘
```

---

## Phase 0: Prerequisites & Setup

### 0.1 Nimble Server Configuration

**SSH Access Setup:**
```bash
# On Nimble server
sudo useradd -m -s /bin/bash nimble-manager
sudo usermod -aG nimble nimble-manager
sudo chmod 775 /etc/nimble
sudo chown -R nimble:nimble /etc/nimble

# On management server
ssh-keygen -t ed25519 -C "nimble-manager@kailasa-live"
ssh-copy-id nimble-manager@nimble-server
```

**HTTP API Configuration:**
Edit `/etc/nimble/nimble.conf`:
```ini
management_listen_interfaces = YOUR_MANAGEMENT_APP_IP
management_port = 8082
management_token = YOUR_SECURE_TOKEN_HERE
```

**Firewall Rules:**
```bash
sudo ufw allow 8082/tcp  # HTTP API
sudo ufw allow 1935/tcp  # RTMP
sudo ufw allow 8085/tcp  # HLS/HTTP
sudo ufw allow 22/tcp    # SSH
```

**Restart Nimble:**
```bash
sudo systemctl restart nimble
sudo systemctl enable nimble
```

**Verification:**
```bash
# Test SSH access
ssh nimble-manager@nimble-server "ls -la /etc/nimble"

# Test HTTP API
curl "http://nimble-server:8082/manage/server_status?token=SECRET"
```

### 0.2 Backend Environment Variables

Add to `/root/kailasa_live/backend/.env`:
```env
# Nimble Server Configuration
NIMBLE_SSH_HOST=nimble-server-ip
NIMBLE_SSH_PORT=22
NIMBLE_SSH_USER=nimble-manager
NIMBLE_SSH_KEY_PATH=/path/to/private/key
NIMBLE_HTTP_HOST=nimble-server-ip
NIMBLE_HTTP_PORT=8082
NIMBLE_API_TOKEN=your_secure_token
```

---

## Phase 1: Data Models & Types (1 hour)

### 1.1 Database Schema Updates

**File:** `/root/kailasa_live/backend/prisma/schema.prisma`

**Add NimbleConfig Model:**
```prisma
model NimbleConfig {
  id          String   @id @default(uuid())
  serverId    String   @unique @map("server_id")
  rulesConf   Json     @map("rules_conf")  // Serialized rules.conf JSON
  version     Int      @default(1)
  isActive    Boolean  @default(true) @map("is_active")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  server Server @relation(fields: [serverId], references: [id], onDelete: Cascade)

  @@map("nimble_configs")
}

model NimbleConfigBackup {
  id          String   @id @default(uuid())
  serverId    String   @map("server_id")
  rulesConf   Json     @map("rules_conf")
  version     Int
  reason      String   @db.Text
  createdAt   DateTime @default(now()) @map("created_at")

  server Server @relation(fields: [serverId], references: [id], onDelete: Cascade)

  @@index([serverId])
  @@map("nimble_config_backups")
}

model NimbleSyncLog {
  id          String        @id @default(uuid())
  serverId    String        @map("server_id")
  action      String        @db.VarChar(50)  // SYNC, RELOAD, ROLLBACK
  status      SyncStatus    @default(PENDING)
  details     Json?
  error       String?       @db.Text
  startedAt   DateTime      @default(now()) @map("started_at")
  completedAt DateTime?     @map("completed_at")

  server Server @relation(fields: [serverId], references: [id], onDelete: Cascade)

  @@index([serverId])
  @@index([status])
  @@map("nimble_sync_logs")
}

enum SyncStatus {
  PENDING
  IN_PROGRESS
  SUCCESS
  FAILED
  ROLLED_BACK
}
```

**Update Server Model:**
```prisma
model Server {
  // ... existing fields ...

  nimbleConfig        NimbleConfig?
  nimbleConfigBackups NimbleConfigBackup[]
  nimbleSyncLogs      NimbleSyncLog[]
}
```

**Run Migration:**
```bash
cd backend
npx prisma migrate dev --name add_nimble_integration
```

### 1.2 TypeScript Types

**File:** `/root/kailasa_live/backend/src/shared/types/nimble.ts`

```typescript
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
```

---

## Phase 2: SSH Service Implementation (2-3 hours)

### 2.1 SSH Client Service

**File:** `/root/kailasa_live/backend/src/services/sshService.ts`

```typescript
import { Client, ConnectConfig } from 'ssh2';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import { SSHConnectionConfig, SSHOperationResult } from '../shared/types/nimble';

export class SSHService {
  private config: SSHConnectionConfig;

  constructor(config: SSHConnectionConfig) {
    this.config = config;
  }

  /**
   * Create SSH connection
   */
  private async connect(): Promise<Client> {
    const privateKey = await fs.readFile(this.config.privateKey, 'utf8');

    const conn = new Client();

    return new Promise((resolve, reject) => {
      conn
        .on('ready', () => resolve(conn))
        .on('error', (err) => reject(err))
        .connect({
          host: this.config.host,
          port: this.config.port,
          username: this.config.username,
          privateKey: privateKey,
          readyTimeout: 10000,
        } as ConnectConfig);
    });
  }

  /**
   * Execute command on remote server
   */
  async executeCommand(command: string): Promise<SSHOperationResult> {
    let conn: Client | null = null;

    try {
      conn = await this.connect();

      return await new Promise((resolve, reject) => {
        conn!.exec(command, (err, stream) => {
          if (err) {
            return reject(err);
          }

          let stdout = '';
          let stderr = '';

          stream
            .on('close', (code: number) => {
              if (code === 0) {
                resolve({ success: true, output: stdout });
              } else {
                resolve({ success: false, error: stderr || `Exit code: ${code}` });
              }
            })
            .on('data', (data: Buffer) => {
              stdout += data.toString();
            })
            .stderr.on('data', (data: Buffer) => {
              stderr += data.toString();
            });
        });
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown SSH error',
      };
    } finally {
      if (conn) {
        conn.end();
      }
    }
  }

  /**
   * Read file from remote server
   */
  async readFile(remotePath: string): Promise<SSHOperationResult> {
    const result = await this.executeCommand(`cat "${remotePath}"`);
    return result;
  }

  /**
   * Write file to remote server
   */
  async writeFile(remotePath: string, content: string): Promise<SSHOperationResult> {
    let conn: Client | null = null;

    try {
      conn = await this.connect();

      return await new Promise((resolve, reject) => {
        conn!.sftp((err, sftp) => {
          if (err) {
            return reject(err);
          }

          const writeStream = sftp.createWriteStream(remotePath);

          writeStream.on('close', () => {
            resolve({ success: true, output: 'File written successfully' });
          });

          writeStream.on('error', (error) => {
            resolve({ success: false, error: error.message });
          });

          writeStream.write(content);
          writeStream.end();
        });
      });
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown SSH error',
      };
    } finally {
      if (conn) {
        conn.end();
      }
    }
  }

  /**
   * Backup file on remote server
   */
  async backupFile(filePath: string): Promise<SSHOperationResult> {
    const timestamp = Date.now();
    const backupPath = `${filePath}.backup.${timestamp}`;

    const result = await this.executeCommand(`cp "${filePath}" "${backupPath}"`);

    if (result.success) {
      return {
        success: true,
        output: backupPath,
      };
    }

    return result;
  }

  /**
   * Restore file from backup
   */
  async restoreFile(backupPath: string, targetPath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`cp "${backupPath}" "${targetPath}"`);
  }

  /**
   * Verify file exists
   */
  async fileExists(filePath: string): Promise<boolean> {
    const result = await this.executeCommand(`test -f "${filePath}" && echo "exists"`);
    return result.success && result.output?.trim() === 'exists';
  }

  /**
   * Get file permissions
   */
  async getFilePermissions(filePath: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`stat -c "%a" "${filePath}"`);
  }

  /**
   * Set file permissions
   */
  async setFilePermissions(filePath: string, permissions: string): Promise<SSHOperationResult> {
    return await this.executeCommand(`chmod ${permissions} "${filePath}"`);
  }
}

/**
 * Factory function to create SSH service for a server
 */
export function createSSHService(serverId: string): SSHService {
  // Get config from environment or server settings
  const config: SSHConnectionConfig = {
    host: process.env.NIMBLE_SSH_HOST || 'localhost',
    port: parseInt(process.env.NIMBLE_SSH_PORT || '22'),
    username: process.env.NIMBLE_SSH_USER || 'nimble-manager',
    privateKey: process.env.NIMBLE_SSH_KEY_PATH || '/root/.ssh/id_ed25519',
  };

  return new SSHService(config);
}
```

**Install Dependencies:**
```bash
cd backend
npm install ssh2 @types/ssh2
```

---

## Phase 3: Rules.conf Generator (3-4 hours)

### 3.1 Configuration Generator Service

**File:** `/root/kailasa_live/backend/src/services/nimbleConfigGenerator.ts`

```typescript
import { prisma } from '../config/database';
import {
  NimbleRulesConfig,
  NimbleApp,
  NimbleABRSetting,
  ConfigValidationResult,
} from '../shared/types/nimble';

export class NimbleConfigGenerator {
  /**
   * Generate complete rules.conf from database
   */
  async generateRulesConf(serverId: string): Promise<NimbleRulesConfig> {
    // Fetch all applications for this server
    const applications = await prisma.application.findMany({
      where: { serverId },
      include: {
        streams: {
          include: {
            routes: true,
            publishingCredentials: true,
          },
        },
      },
    });

    // Build RTMP configuration
    const apps: NimbleApp[] = [];

    for (const app of applications) {
      const nimbleApp: NimbleApp = {
        app_name: app.name,
        protocols: ['HLS', 'RTMP', 'DASH'],
      };

      // Add routes (pull/push configurations)
      if (app.streams.length > 0) {
        nimbleApp.routes = [];

        for (const stream of app.streams) {
          for (const route of stream.routes) {
            nimbleApp.routes.push({
              mode: route.mode as 'pull' | 'push',
              url: route.sourceUrl,
              stream: stream.name,
            });
          }
        }
      }

      // Add ABR settings if multiple streams exist
      const publishStreams = app.streams.filter(s => s.type === 'PUBLISH');
      if (publishStreams.length > 1) {
        nimbleApp.abr_settings = this.generateABRSettings(app.name, publishStreams);
      }

      apps.push(nimbleApp);
    }

    const config: NimbleRulesConfig = {
      RTMP: {
        interfaces: ['0.0.0.0:1935'],
        duration: 5,
        chunk_count: 4,
        protocols: ['HLS', 'RTMP', 'DASH', 'SLDP'],
        apps: apps,
      },
    };

    return config;
  }

  /**
   * Generate ABR settings for multi-bitrate streaming
   */
  private generateABRSettings(appName: string, streams: any[]): NimbleABRSetting[] {
    // Group streams by base name (e.g., "stream" from "stream_1080p", "stream_720p")
    const streamGroups = new Map<string, any[]>();

    for (const stream of streams) {
      // Extract base name (remove quality suffix)
      const baseName = stream.name.replace(/_(1080p|720p|480p|360p)$/, '');

      if (!streamGroups.has(baseName)) {
        streamGroups.set(baseName, []);
      }

      streamGroups.get(baseName)!.push(stream);
    }

    const abrSettings: NimbleABRSetting[] = [];

    // Create ABR setting for each group with multiple variants
    for (const [baseName, variants] of streamGroups.entries()) {
      if (variants.length > 1) {
        abrSettings.push({
          abr_app: appName,
          abr_stream: baseName,
          streams: variants.map(v => ({
            app: appName,
            stream: v.name,
          })),
        });
      }
    }

    return abrSettings;
  }

  /**
   * Validate rules.conf structure
   */
  validateConfig(config: NimbleRulesConfig): ConfigValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validate RTMP configuration
    if (!config.RTMP) {
      errors.push('RTMP configuration is required');
    } else {
      // Validate interfaces
      if (!config.RTMP.interfaces || config.RTMP.interfaces.length === 0) {
        errors.push('At least one RTMP interface is required');
      }

      // Validate apps
      if (!config.RTMP.apps || config.RTMP.apps.length === 0) {
        warnings.push('No applications configured');
      } else {
        // Validate each app
        for (const app of config.RTMP.apps) {
          if (!app.app_name) {
            errors.push('Application name is required');
          }

          // Validate ABR settings
          if (app.abr_settings) {
            for (const abr of app.abr_settings) {
              if (!abr.streams || abr.streams.length < 2) {
                warnings.push(`ABR setting for ${abr.abr_stream} has less than 2 variants`);
              }
            }
          }

          // Validate routes
          if (app.routes) {
            for (const route of app.routes) {
              if (!route.url) {
                errors.push(`Route for ${app.app_name} missing URL`);
              }
              if (!['pull', 'push'].includes(route.mode)) {
                errors.push(`Invalid route mode: ${route.mode}`);
              }
            }
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Convert config to JSON string with formatting
   */
  serializeConfig(config: NimbleRulesConfig): string {
    return JSON.stringify(config, null, 2);
  }

  /**
   * Parse JSON string to config
   */
  deserializeConfig(json: string): NimbleRulesConfig {
    return JSON.parse(json);
  }
}

export const nimbleConfigGenerator = new NimbleConfigGenerator();
```

---

## Phase 4: Nimble HTTP API Client (1-2 hours)

### 4.1 HTTP API Client

**File:** `/root/kailasa_live/backend/src/services/nimbleApiClient.ts`

```typescript
import axios, { AxiosInstance } from 'axios';
import {
  NimbleServerStatus,
  NimbleLiveStream,
  NimbleSession,
} from '../shared/types/nimble';

export class NimbleApiClient {
  private client: AxiosInstance;
  private token: string;

  constructor(host: string, port: number, token: string) {
    this.token = token;
    this.client = axios.create({
      baseURL: `http://${host}:${port}`,
      timeout: 10000,
    });
  }

  /**
   * Get server status
   */
  async getServerStatus(): Promise<NimbleServerStatus> {
    const response = await this.client.get('/manage/server_status', {
      params: { token: this.token },
    });

    return response.data;
  }

  /**
   * Get live streams status
   */
  async getLiveStreams(): Promise<NimbleLiveStream[]> {
    const response = await this.client.get('/manage/live_streams_status', {
      params: { token: this.token },
    });

    return response.data.streams || [];
  }

  /**
   * Get active sessions
   */
  async getSessions(): Promise<NimbleSession[]> {
    const response = await this.client.get('/manage/sessions', {
      params: { token: this.token },
    });

    return response.data.sessions || [];
  }

  /**
   * Reload configuration (hot-reload)
   */
  async reloadConfig(includeDRM: boolean = false): Promise<boolean> {
    try {
      await this.client.post('/manage/reload_config', null, {
        params: {
          token: this.token,
          drm: includeDRM,
        },
      });

      return true;
    } catch (error) {
      console.error('Failed to reload config:', error);
      return false;
    }
  }

  /**
   * Reload SSL certificates
   */
  async reloadSSL(): Promise<boolean> {
    try {
      await this.client.post('/manage/reload_ssl_certificates', null, {
        params: { token: this.token },
      });

      return true;
    } catch (error) {
      console.error('Failed to reload SSL:', error);
      return false;
    }
  }

  /**
   * Terminate client session
   */
  async terminateSession(sessionId: string): Promise<boolean> {
    try {
      await this.client.post('/manage/sessions/delete', {
        data: [sessionId],
      }, {
        params: { token: this.token },
      });

      return true;
    } catch (error) {
      console.error('Failed to terminate session:', error);
      return false;
    }
  }

  /**
   * Get RTMP settings (read ABR configuration)
   */
  async getRTMPSettings(): Promise<any> {
    const response = await this.client.get('/manage/rtmp_settings', {
      params: { token: this.token },
    });

    return response.data;
  }

  /**
   * Health check
   */
  async healthCheck(): Promise<boolean> {
    try {
      await this.getServerStatus();
      return true;
    } catch (error) {
      return false;
    }
  }
}

/**
 * Factory function to create Nimble API client
 */
export function createNimbleApiClient(serverId: string): NimbleApiClient {
  const host = process.env.NIMBLE_HTTP_HOST || 'localhost';
  const port = parseInt(process.env.NIMBLE_HTTP_PORT || '8082');
  const token = process.env.NIMBLE_API_TOKEN || '';

  return new NimbleApiClient(host, port, token);
}
```

---

## Phase 5: Configuration Sync Service (2-3 hours)

### 5.1 Main Sync Service

**File:** `/root/kailasa_live/backend/src/services/nimbleConfigSyncService.ts`

```typescript
import { prisma } from '../config/database';
import { NimbleConfigGenerator } from './nimbleConfigGenerator';
import { createSSHService } from './sshService';
import { createNimbleApiClient } from './nimbleApiClient';
import { ConfigSyncResult } from '../shared/types/nimble';

export class NimbleConfigSyncService {
  private configGenerator: NimbleConfigGenerator;

  constructor() {
    this.configGenerator = new NimbleConfigGenerator();
  }

  /**
   * Main sync operation: Database → rules.conf → Reload
   */
  async syncServerConfiguration(serverId: string): Promise<ConfigSyncResult> {
    const syncLog = await this.createSyncLog(serverId, 'SYNC');

    try {
      // Step 1: Generate configuration from database
      console.log(`[${serverId}] Generating configuration from database...`);
      const config = await this.configGenerator.generateRulesConf(serverId);

      // Step 2: Validate configuration
      console.log(`[${serverId}] Validating configuration...`);
      const validation = this.configGenerator.validateConfig(config);

      if (!validation.valid) {
        throw new Error(`Invalid configuration: ${validation.errors.join(', ')}`);
      }

      // Log warnings
      if (validation.warnings.length > 0) {
        console.warn(`[${serverId}] Warnings: ${validation.warnings.join(', ')}`);
      }

      // Step 3: Backup current configuration
      console.log(`[${serverId}] Creating backup...`);
      const backupVersion = await this.backupCurrentConfig(serverId);

      // Step 4: Upload new configuration via SSH
      console.log(`[${serverId}] Uploading configuration...`);
      const sshService = createSSHService(serverId);
      const configJson = this.configGenerator.serializeConfig(config);

      const uploadResult = await sshService.writeFile('/etc/nimble/rules.conf', configJson);

      if (!uploadResult.success) {
        throw new Error(`Failed to upload config: ${uploadResult.error}`);
      }

      // Step 5: Reload Nimble configuration via HTTP API
      console.log(`[${serverId}] Reloading Nimble configuration...`);
      const apiClient = createNimbleApiClient(serverId);
      const reloadSuccess = await apiClient.reloadConfig();

      if (!reloadSuccess) {
        throw new Error('Failed to reload configuration');
      }

      // Step 6: Verify reload success
      console.log(`[${serverId}] Verifying reload...`);
      await this.delay(2000); // Wait for reload to complete

      const healthy = await apiClient.healthCheck();

      if (!healthy) {
        console.error(`[${serverId}] Health check failed after reload, rolling back...`);
        await this.rollbackConfiguration(serverId, backupVersion);
        throw new Error('Health check failed after reload, configuration rolled back');
      }

      // Step 7: Save configuration to database
      const newVersion = await this.saveConfiguration(serverId, config);

      // Step 8: Update sync log
      await this.updateSyncLog(syncLog.id, 'SUCCESS', {
        version: newVersion,
        warnings: validation.warnings,
      });

      console.log(`[${serverId}] Configuration sync completed successfully`);

      return {
        success: true,
        version: newVersion,
        message: 'Configuration synced successfully',
        rollbackAvailable: true,
      };

    } catch (error) {
      console.error(`[${serverId}] Sync failed:`, error);

      await this.updateSyncLog(syncLog.id, 'FAILED', null, error instanceof Error ? error.message : 'Unknown error');

      return {
        success: false,
        version: 0,
        message: 'Configuration sync failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        rollbackAvailable: true,
      };
    }
  }

  /**
   * Rollback to previous configuration
   */
  async rollbackConfiguration(serverId: string, version: number): Promise<ConfigSyncResult> {
    const syncLog = await this.createSyncLog(serverId, 'ROLLBACK');

    try {
      // Fetch backup configuration
      const backup = await prisma.nimbleConfigBackup.findFirst({
        where: { serverId, version },
      });

      if (!backup) {
        throw new Error(`Backup version ${version} not found`);
      }

      // Upload backup configuration
      const sshService = createSSHService(serverId);
      const configJson = JSON.stringify(backup.rulesConf, null, 2);

      const uploadResult = await sshService.writeFile('/etc/nimble/rules.conf', configJson);

      if (!uploadResult.success) {
        throw new Error(`Failed to upload backup: ${uploadResult.error}`);
      }

      // Reload configuration
      const apiClient = createNimbleApiClient(serverId);
      const reloadSuccess = await apiClient.reloadConfig();

      if (!reloadSuccess) {
        throw new Error('Failed to reload backup configuration');
      }

      // Update active configuration in database
      await prisma.nimbleConfig.update({
        where: { serverId },
        data: {
          rulesConf: backup.rulesConf,
          version: backup.version,
          updatedAt: new Date(),
        },
      });

      await this.updateSyncLog(syncLog.id, 'SUCCESS', { version: backup.version });

      return {
        success: true,
        version: backup.version,
        message: `Rolled back to version ${version}`,
        rollbackAvailable: true,
      };

    } catch (error) {
      await this.updateSyncLog(syncLog.id, 'FAILED', null, error instanceof Error ? error.message : 'Unknown error');

      return {
        success: false,
        version: 0,
        message: 'Rollback failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        rollbackAvailable: false,
      };
    }
  }

  /**
   * Backup current configuration
   */
  private async backupCurrentConfig(serverId: string): Promise<number> {
    const currentConfig = await prisma.nimbleConfig.findUnique({
      where: { serverId },
    });

    if (!currentConfig) {
      return 0;
    }

    await prisma.nimbleConfigBackup.create({
      data: {
        serverId,
        rulesConf: currentConfig.rulesConf,
        version: currentConfig.version,
        reason: 'Pre-sync backup',
      },
    });

    return currentConfig.version;
  }

  /**
   * Save configuration to database
   */
  private async saveConfiguration(serverId: string, config: any): Promise<number> {
    const existing = await prisma.nimbleConfig.findUnique({
      where: { serverId },
    });

    const newVersion = (existing?.version || 0) + 1;

    if (existing) {
      await prisma.nimbleConfig.update({
        where: { serverId },
        data: {
          rulesConf: config,
          version: newVersion,
          updatedAt: new Date(),
        },
      });
    } else {
      await prisma.nimbleConfig.create({
        data: {
          serverId,
          rulesConf: config,
          version: newVersion,
        },
      });
    }

    return newVersion;
  }

  /**
   * Create sync log entry
   */
  private async createSyncLog(serverId: string, action: string) {
    return await prisma.nimbleSyncLog.create({
      data: {
        serverId,
        action,
        status: 'IN_PROGRESS',
      },
    });
  }

  /**
   * Update sync log entry
   */
  private async updateSyncLog(logId: string, status: string, details?: any, error?: string) {
    await prisma.nimbleSyncLog.update({
      where: { id: logId },
      data: {
        status: status as any,
        details,
        error,
        completedAt: new Date(),
      },
    });
  }

  /**
   * Utility: delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export const nimbleConfigSyncService = new NimbleConfigSyncService();
```

---

## Phase 6: Backend API Integration (1-2 hours)

### 6.1 Nimble Controller

**File:** `/root/kailasa_live/backend/src/controllers/nimbleController.ts`

```typescript
import { Request, Response } from 'express';
import { nimbleConfigSyncService } from '../services/nimbleConfigSyncService';
import { createNimbleApiClient } from '../services/nimbleApiClient';
import { prisma } from '../config/database';

export const nimbleController = {
  /**
   * Sync server configuration
   */
  async syncConfiguration(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const result = await nimbleConfigSyncService.syncServerConfiguration(serverId);

      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to sync configuration',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Rollback configuration
   */
  async rollbackConfiguration(req: Request, res: Response) {
    try {
      const { serverId } = req.params;
      const { version } = req.body;

      const result = await nimbleConfigSyncService.rollbackConfiguration(serverId, version);

      if (result.success) {
        res.json(result);
      } else {
        res.status(500).json(result);
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to rollback configuration',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Get server status from Nimble
   */
  async getServerStatus(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const apiClient = createNimbleApiClient(serverId);
      const status = await apiClient.getServerStatus();

      res.json(status);
    } catch (error) {
      res.status(500).json({
        message: 'Failed to get server status',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Get live streams from Nimble
   */
  async getLiveStreams(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const apiClient = createNimbleApiClient(serverId);
      const streams = await apiClient.getLiveStreams();

      res.json({ streams });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to get live streams',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Get active sessions from Nimble
   */
  async getSessions(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const apiClient = createNimbleApiClient(serverId);
      const sessions = await apiClient.getSessions();

      res.json({ sessions });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to get sessions',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Terminate session
   */
  async terminateSession(req: Request, res: Response) {
    try {
      const { serverId, sessionId } = req.params;

      const apiClient = createNimbleApiClient(serverId);
      const success = await apiClient.terminateSession(sessionId);

      if (success) {
        res.json({ message: 'Session terminated successfully' });
      } else {
        res.status(500).json({ message: 'Failed to terminate session' });
      }
    } catch (error) {
      res.status(500).json({
        message: 'Failed to terminate session',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Get configuration history
   */
  async getConfigHistory(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const history = await prisma.nimbleConfigBackup.findMany({
        where: { serverId },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });

      res.json({ history });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to get configuration history',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },

  /**
   * Get sync logs
   */
  async getSyncLogs(req: Request, res: Response) {
    try {
      const { serverId } = req.params;

      const logs = await prisma.nimbleSyncLog.findMany({
        where: { serverId },
        orderBy: { startedAt: 'desc' },
        take: 50,
      });

      res.json({ logs });
    } catch (error) {
      res.status(500).json({
        message: 'Failed to get sync logs',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  },
};
```

### 6.2 Nimble Routes

**File:** `/root/kailasa_live/backend/src/routes/nimbleRoutes.ts`

```typescript
import { Router } from 'express';
import { nimbleController } from '../controllers/nimbleController';
import { authenticate, requireRole } from '../middleware/auth';
import { UserRole } from '../shared/types';

const router = Router();

// All routes require authentication and ADMIN/OPERATOR roles
router.use(authenticate);
router.use(requireRole([UserRole.ADMIN, UserRole.OPERATOR]));

// Configuration sync
router.post('/servers/:serverId/sync', nimbleController.syncConfiguration);
router.post('/servers/:serverId/rollback', nimbleController.rollbackConfiguration);

// Monitoring
router.get('/servers/:serverId/status', nimbleController.getServerStatus);
router.get('/servers/:serverId/streams', nimbleController.getLiveStreams);
router.get('/servers/:serverId/sessions', nimbleController.getSessions);

// Session management
router.delete('/servers/:serverId/sessions/:sessionId', nimbleController.terminateSession);

// History and logs
router.get('/servers/:serverId/config-history', nimbleController.getConfigHistory);
router.get('/servers/:serverId/sync-logs', nimbleController.getSyncLogs);

export default router;
```

### 6.3 Register Routes in App

**File:** `/root/kailasa_live/backend/src/app.ts`

```typescript
// Add to existing imports
import nimbleRoutes from './routes/nimbleRoutes';

// Add to existing route registrations
app.use('/api/nimble', nimbleRoutes);
```

---

## Phase 7: Auto-Sync Integration (1 hour)

### 7.1 Update Application Service

**File:** `/root/kailasa_live/backend/src/services/applicationService.ts`

Add auto-sync after CRUD operations:

```typescript
import { nimbleConfigSyncService } from './nimbleConfigSyncService';

// After createApplication
export async function createApplication(data: ApplicationCreateInput, request: RequestContext): Promise<Application> {
  // ... existing code ...

  // Auto-sync configuration to Nimble
  await nimbleConfigSyncService.syncServerConfiguration(data.serverId);

  return application;
}

// After updateApplication
export async function updateApplication(applicationId: string, data: ApplicationUpdateInput, userId: string, request: RequestContext): Promise<Application> {
  // ... existing code ...

  // Auto-sync configuration to Nimble
  await nimbleConfigSyncService.syncServerConfiguration(application.serverId);

  return application;
}

// After deleteApplication
export async function deleteApplication(applicationId: string, userId: string, request: RequestContext): Promise<void> {
  // ... existing code ...

  // Auto-sync configuration to Nimble
  await nimbleConfigSyncService.syncServerConfiguration(application.serverId);
}
```

### 7.2 Update Stream Service

**File:** `/root/kailasa_live/backend/src/services/streamService.ts`

Add auto-sync after CRUD operations:

```typescript
import { nimbleConfigSyncService } from './nimbleConfigSyncService';

// After createStream
export async function createStream(data: StreamCreateInput, userId: string, request: RequestContext): Promise<Stream> {
  // ... existing code ...

  // Auto-sync configuration to Nimble
  await nimbleConfigSyncService.syncServerConfiguration(application.serverId);

  return stream;
}

// Similar for updateStream and deleteStream
```

---

## Phase 8: Frontend Integration (2 hours)

### 8.1 Nimble API Service

**File:** `/root/kailasa_live/frontend/src/services/api.ts`

Add Nimble API methods:

```typescript
export const nimbleApi = {
  // Configuration sync
  async syncConfiguration(serverId: string): Promise<any> {
    const response = await apiClient.post(`/nimble/servers/${serverId}/sync`);
    return response.data;
  },

  async rollbackConfiguration(serverId: string, version: number): Promise<any> {
    const response = await apiClient.post(`/nimble/servers/${serverId}/rollback`, { version });
    return response.data;
  },

  // Monitoring
  async getServerStatus(serverId: string): Promise<any> {
    const response = await apiClient.get(`/nimble/servers/${serverId}/status`);
    return response.data;
  },

  async getLiveStreams(serverId: string): Promise<any> {
    const response = await apiClient.get(`/nimble/servers/${serverId}/streams`);
    return response.data;
  },

  async getSessions(serverId: string): Promise<any> {
    const response = await apiClient.get(`/nimble/servers/${serverId}/sessions`);
    return response.data;
  },

  async terminateSession(serverId: string, sessionId: string): Promise<void> {
    await apiClient.delete(`/nimble/servers/${serverId}/sessions/${sessionId}`);
  },

  // History
  async getConfigHistory(serverId: string): Promise<any> {
    const response = await apiClient.get(`/nimble/servers/${serverId}/config-history`);
    return response.data;
  },

  async getSyncLogs(serverId: string): Promise<any> {
    const response = await apiClient.get(`/nimble/servers/${serverId}/sync-logs`);
    return response.data;
  },
};
```

### 8.2 Server Monitoring Component

**File:** `/root/kailasa_live/frontend/src/components/nimble/ServerMonitoring.tsx`

```typescript
import React, { useEffect, useState } from 'react';
import { Box, Card, CardContent, Typography, Grid, CircularProgress } from '@mui/material';
import { nimbleApi } from '../../services/api';

interface ServerMonitoringProps {
  serverId: string;
}

export const ServerMonitoring: React.FC<ServerMonitoringProps> = ({ serverId }) => {
  const [status, setStatus] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const data = await nimbleApi.getServerStatus(serverId);
        setStatus(data);
      } catch (error) {
        console.error('Failed to fetch server status:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 5000); // Refresh every 5 seconds

    return () => clearInterval(interval);
  }, [serverId]);

  if (loading) {
    return <CircularProgress />;
  }

  return (
    <Grid container spacing={2}>
      <Grid item xs={12} md={3}>
        <Card>
          <CardContent>
            <Typography variant="h6">Connections</Typography>
            <Typography variant="h4">{status?.connections || 0}</Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={3}>
        <Card>
          <CardContent>
            <Typography variant="h6">Bytes In</Typography>
            <Typography variant="h4">
              {((status?.bytes_in || 0) / 1024 / 1024).toFixed(2)} MB
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={3}>
        <Card>
          <CardContent>
            <Typography variant="h6">Bytes Out</Typography>
            <Typography variant="h4">
              {((status?.bytes_out || 0) / 1024 / 1024).toFixed(2)} MB
            </Typography>
          </CardContent>
        </Card>
      </Grid>

      <Grid item xs={12} md={3}>
        <Card>
          <CardContent>
            <Typography variant="h6">Uptime</Typography>
            <Typography variant="h4">
              {Math.floor((status?.uptime || 0) / 3600)}h
            </Typography>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
};
```

### 8.3 Sync Button Component

Add sync button to Server detail page for manual sync trigger.

---

## Phase 9: Testing & Validation (1-2 hours)

### 9.1 Unit Tests

Create tests for:
- SSH service operations
- Config generator
- Config validator
- API client methods

### 9.2 Integration Tests

Test complete workflow:
1. Create application in database
2. Verify config generation
3. Verify SSH upload
4. Verify HTTP reload
5. Verify Nimble reflects changes

### 9.3 Error Scenarios

Test:
- SSH connection failures
- Invalid configurations
- Reload failures
- Rollback procedures

---

## Phase 10: Documentation & Deployment (1 hour)

### 10.1 Update Documentation

**File:** `/root/kailasa_live/README.md`

Add section on Nimble integration setup and configuration.

### 10.2 Environment Variables Documentation

Document all required environment variables.

### 10.3 Deployment Checklist

- [ ] SSH keys configured
- [ ] Nimble HTTP API enabled
- [ ] Firewall rules configured
- [ ] Environment variables set
- [ ] Database migrated
- [ ] Services restarted
- [ ] Integration tested

---

## Implementation Timeline

| Phase | Description | Time | Priority |
|-------|-------------|------|----------|
| 0 | Prerequisites & Setup | 1h | Critical |
| 1 | Data Models & Types | 1h | Critical |
| 2 | SSH Service | 2-3h | Critical |
| 3 | Rules.conf Generator | 3-4h | Critical |
| 4 | HTTP API Client | 1-2h | Critical |
| 5 | Config Sync Service | 2-3h | Critical |
| 6 | Backend API | 1-2h | High |
| 7 | Auto-Sync Integration | 1h | High |
| 8 | Frontend Integration | 2h | Medium |
| 9 | Testing & Validation | 1-2h | High |
| 10 | Documentation | 1h | Medium |
| **Total** | | **16-22h** | |

**Realistic Estimate:** 16-22 hours (2-3 days of focused development)

---

## Risk Mitigation

### Risk 1: SSH Connection Failures

**Mitigation:**
- Implement connection retry logic with exponential backoff
- Add connection health checks
- Provide fallback to manual configuration upload

### Risk 2: Configuration Validation Failures

**Mitigation:**
- Comprehensive validation before upload
- Automatic backup before changes
- Easy rollback mechanism

### Risk 3: Nimble Reload Failures

**Mitigation:**
- Health check after reload
- Automatic rollback if health check fails
- Manual rollback option

### Risk 4: Undocumented rules.conf Schema

**Mitigation:**
- Reverse engineer from WMSPanel exports
- Community examples and templates
- Extensive testing with various configurations

---

## Success Criteria

✅ **Functional Requirements:**
- [ ] Create/update/delete applications automatically syncs to Nimble
- [ ] Create/update/delete streams automatically syncs to Nimble
- [ ] Manual sync button triggers immediate sync
- [ ] Configuration validation prevents invalid configs
- [ ] Automatic rollback on failures
- [ ] Manual rollback to previous versions
- [ ] Real-time monitoring dashboard
- [ ] Session management (view/terminate)

✅ **Non-Functional Requirements:**
- [ ] Zero-downtime configuration updates (hot-reload)
- [ ] Configuration sync completes in <10 seconds
- [ ] Automatic backup before every change
- [ ] Comprehensive error logging
- [ ] Configuration history retained for 30 days
- [ ] Health checks verify successful changes

✅ **Security Requirements:**
- [ ] SSH key-based authentication (no passwords)
- [ ] API token authentication for Nimble HTTP API
- [ ] Role-based access control (ADMIN/OPERATOR only)
- [ ] Audit logging for all configuration changes

---

## Next Steps

1. **Review this plan** with the team
2. **Set up Nimble server** with SSH and HTTP API access
3. **Begin Phase 0** (Prerequisites & Setup)
4. **Implement phases sequentially** as outlined
5. **Test thoroughly** after each phase
6. **Deploy to staging** for validation
7. **Deploy to production** after successful testing

---

**Document Version:** 1.0
**Last Updated:** October 16, 2025
**Author:** KAILASA Live Development Team
