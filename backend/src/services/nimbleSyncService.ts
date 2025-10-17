import prisma from '../config/database';
import logger from '../utils/logger';
import { nimbleConfigGenerator } from './nimbleConfigGenerator';
import { createSSHService } from './sshService';
import { createNimbleHttpClient } from './nimbleHttpClient';
import { ConfigSyncResult } from '../shared/types/nimble';
import { SyncStatus } from '../shared/types';

/**
 * Nimble Configuration Sync Service
 *
 * Orchestrates the complete synchronization workflow:
 * 1. Database → Generate rules.conf JSON
 * 2. Backup current config (rollback safety)
 * 3. Upload new config via SSH/SFTP
 * 4. Hot-reload via HTTP API (zero-downtime)
 * 5. Verify success and log results
 *
 * Features:
 * - Automatic backup before changes
 * - Rollback on failure
 * - Comprehensive logging
 * - Version tracking
 * - Validation before upload
 */
export class NimbleSyncService {
  private serverId: string;

  constructor(serverId: string) {
    this.serverId = serverId;
  }

  /**
   * Perform full configuration sync
   * Main entry point for syncing database to Nimble server
   */
  async syncConfiguration(): Promise<ConfigSyncResult> {
    const syncLog = await this.createSyncLog('SYNC');

    try {
      logger.info('Starting Nimble configuration sync', { serverId: this.serverId });

      // Step 1: Generate rules.conf from database
      logger.debug('Step 1: Generating rules.conf from database');
      const rulesConf = await nimbleConfigGenerator.generateRulesConf(this.serverId);

      // Step 2: Validate configuration
      logger.debug('Step 2: Validating configuration');
      const validation = nimbleConfigGenerator.validateConfig(rulesConf);
      if (!validation.valid) {
        await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
          errors: validation.errors,
        });
        return {
          success: false,
          version: 0,
          message: 'Configuration validation failed',
          error: validation.errors.join(', '),
          rollbackAvailable: false,
        };
      }

      // Log warnings if present
      if (validation.warnings.length > 0) {
        logger.warn('Configuration validation warnings', {
          warnings: validation.warnings,
        });
      }

      // Step 3: Backup current configuration
      logger.debug('Step 3: Creating configuration backup');
      const currentConfig = await prisma.nimbleConfig.findUnique({
        where: { serverId: this.serverId },
      });

      let backupVersion = 1;
      if (currentConfig) {
        backupVersion = currentConfig.version;
        await prisma.nimbleConfigBackup.create({
          data: {
            serverId: this.serverId,
            rulesConf: currentConfig.rulesConf as any,
            version: currentConfig.version,
            reason: 'Pre-sync backup',
          },
        });
        logger.info('Configuration backup created', { version: backupVersion });
      }

      // Step 4: Upload configuration via SSH
      logger.debug('Step 4: Uploading configuration via SSH');
      const sshService = createSSHService(this.serverId);
      const configJson = nimbleConfigGenerator.serializeConfig(rulesConf);

      const uploadResult = await sshService.writeFile('/etc/nimble/rules.conf', configJson);

      if (!uploadResult.success) {
        await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
          error: uploadResult.error,
        });
        return {
          success: false,
          version: backupVersion,
          message: 'Failed to upload configuration',
          error: uploadResult.error,
          rollbackAvailable: currentConfig !== null,
        };
      }

      logger.info('Configuration uploaded successfully');

      // Step 5: Reload Nimble via HTTP API
      logger.debug('Step 5: Reloading Nimble configuration');
      const httpClient = createNimbleHttpClient(this.serverId);
      const reloadResult = await httpClient.reloadConfiguration();

      if (!reloadResult.success) {
        // Reload failed - attempt rollback
        logger.error('Configuration reload failed, attempting rollback');
        await this.rollbackConfiguration(backupVersion);
        await this.updateSyncLog(syncLog.id, SyncStatus.ROLLED_BACK, {
          error: reloadResult.error,
        });
        return {
          success: false,
          version: backupVersion,
          message: 'Reload failed, configuration rolled back',
          error: reloadResult.error,
          rollbackAvailable: false,
        };
      }

      logger.info('Configuration reloaded successfully');

      // Step 6: Update database with new configuration
      logger.debug('Step 6: Updating database with new configuration');
      const newVersion = backupVersion + 1;

      await prisma.nimbleConfig.upsert({
        where: { serverId: this.serverId },
        update: {
          rulesConf: rulesConf as any,
          version: newVersion,
          updatedAt: new Date(),
        },
        create: {
          serverId: this.serverId,
          rulesConf: rulesConf as any,
          version: newVersion,
          isActive: true,
        },
      });

      // Step 7: Mark sync as successful
      await this.updateSyncLog(syncLog.id, SyncStatus.SUCCESS, {
        version: newVersion,
        warnings: validation.warnings,
      });

      logger.info('Configuration sync completed successfully', {
        serverId: this.serverId,
        version: newVersion,
      });

      return {
        success: true,
        version: newVersion,
        message: 'Configuration synced successfully',
        rollbackAvailable: true,
      };
    } catch (error) {
      logger.error('Configuration sync failed with exception', {
        serverId: this.serverId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      return {
        success: false,
        version: 0,
        message: 'Configuration sync failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        rollbackAvailable: false,
      };
    }
  }

  /**
   * Rollback to a previous configuration version
   */
  async rollbackConfiguration(targetVersion: number): Promise<ConfigSyncResult> {
    const syncLog = await this.createSyncLog('ROLLBACK');

    try {
      logger.info('Starting configuration rollback', {
        serverId: this.serverId,
        targetVersion,
      });

      // Find backup version
      const backup = await prisma.nimbleConfigBackup.findFirst({
        where: {
          serverId: this.serverId,
          version: targetVersion,
        },
      });

      if (!backup) {
        await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
          error: `Backup version ${targetVersion} not found`,
        });
        return {
          success: false,
          version: 0,
          message: 'Backup version not found',
          error: `No backup found for version ${targetVersion}`,
          rollbackAvailable: false,
        };
      }

      // Upload backup config
      const sshService = createSSHService(this.serverId);
      const configJson = JSON.stringify(backup.rulesConf, null, 2);
      const uploadResult = await sshService.writeFile('/etc/nimble/rules.conf', configJson);

      if (!uploadResult.success) {
        await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
          error: uploadResult.error,
        });
        return {
          success: false,
          version: targetVersion,
          message: 'Failed to upload backup configuration',
          error: uploadResult.error,
          rollbackAvailable: false,
        };
      }

      // Reload configuration
      const httpClient = createNimbleHttpClient(this.serverId);
      const reloadResult = await httpClient.reloadConfiguration();

      if (!reloadResult.success) {
        await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
          error: reloadResult.error,
        });
        return {
          success: false,
          version: targetVersion,
          message: 'Failed to reload backup configuration',
          error: reloadResult.error,
          rollbackAvailable: false,
        };
      }

      // Update active config
      await prisma.nimbleConfig.update({
        where: { serverId: this.serverId },
        data: {
          rulesConf: backup.rulesConf as any,
          version: targetVersion,
          updatedAt: new Date(),
        },
      });

      await this.updateSyncLog(syncLog.id, SyncStatus.SUCCESS, {
        version: targetVersion,
      });

      logger.info('Configuration rolled back successfully', {
        serverId: this.serverId,
        version: targetVersion,
      });

      return {
        success: true,
        version: targetVersion,
        message: `Rolled back to version ${targetVersion}`,
        rollbackAvailable: true,
      };
    } catch (error) {
      logger.error('Configuration rollback failed', {
        serverId: this.serverId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      await this.updateSyncLog(syncLog.id, SyncStatus.FAILED, {
        error: error instanceof Error ? error.message : 'Unknown error',
      });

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
   * Get sync history for server
   */
  async getSyncHistory(limit: number = 50) {
    return await prisma.nimbleSyncLog.findMany({
      where: { serverId: this.serverId },
      orderBy: { startedAt: 'desc' },
      take: limit,
    });
  }

  /**
   * Get available backup versions
   */
  async getBackupVersions() {
    return await prisma.nimbleConfigBackup.findMany({
      where: { serverId: this.serverId },
      orderBy: { version: 'desc' },
      select: {
        version: true,
        reason: true,
        createdAt: true,
      },
    });
  }

  /**
   * Get current active configuration
   */
  async getCurrentConfig() {
    return await prisma.nimbleConfig.findUnique({
      where: { serverId: this.serverId },
    });
  }

  /**
   * Test connectivity to Nimble server
   */
  async testConnectivity(): Promise<{
    ssh: boolean;
    http: boolean;
    overall: boolean;
  }> {
    const sshService = createSSHService(this.serverId);
    const httpClient = createNimbleHttpClient(this.serverId);

    const [sshTest, httpTest] = await Promise.all([
      sshService.testConnection(),
      httpClient.testConnection(),
    ]);

    return {
      ssh: sshTest,
      http: httpTest,
      overall: sshTest && httpTest,
    };
  }

  /**
   * Create sync log entry
   */
  private async createSyncLog(action: string) {
    return await prisma.nimbleSyncLog.create({
      data: {
        serverId: this.serverId,
        action,
        status: SyncStatus.IN_PROGRESS,
        details: {},
      },
    });
  }

  /**
   * Update sync log entry
   */
  private async updateSyncLog(logId: string, status: SyncStatus, details: any) {
    await prisma.nimbleSyncLog.update({
      where: { id: logId },
      data: {
        status,
        details,
        completedAt: new Date(),
        ...(status === SyncStatus.FAILED && {
          error: details.error || 'Unknown error',
        }),
      },
    });
  }
}

/**
 * Factory function to create sync service for a server
 */
export function createNimbleSyncService(serverId: string): NimbleSyncService {
  return new NimbleSyncService(serverId);
}
