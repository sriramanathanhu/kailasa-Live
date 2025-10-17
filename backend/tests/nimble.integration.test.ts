/**
 * Nimble Integration Tests
 *
 * Tests the complete Nimble sync workflow:
 * - Configuration generation
 * - SSH upload
 * - HTTP reload
 * - Backup/rollback
 * - Error handling
 *
 * NOTE: These tests require a running Nimble server with SSH and HTTP API access.
 * Set NIMBLE_TEST_ENABLED=true in .env to run these tests.
 */

import { describe, it, expect, beforeAll, afterAll } from '@jest/globals';
import { nimbleConfigGenerator } from '../src/services/nimbleConfigGenerator';
import { createSSHService } from '../src/services/sshService';
import { createNimbleHttpClient } from '../src/services/nimbleHttpClient';
import { createNimbleSyncService } from '../src/services/nimbleSyncService';
import prisma from '../src/config/database';

const NIMBLE_TEST_ENABLED = process.env.NIMBLE_TEST_ENABLED === 'true';
const TEST_SERVER_ID = process.env.NIMBLE_TEST_SERVER_ID || 'test-server-id';

// Skip tests if Nimble testing is not enabled
const describeIfEnabled = NIMBLE_TEST_ENABLED ? describe : describe.skip;

describeIfEnabled('Nimble Integration Tests', () => {
  let testApplicationId: string;
  let testStreamId: string;

  beforeAll(async () => {
    // Create test server if it doesn't exist
    const server = await prisma.server.upsert({
      where: { id: TEST_SERVER_ID },
      update: {},
      create: {
        id: TEST_SERVER_ID,
        name: 'Nimble Test Server',
        host: process.env.NIMBLE_SSH_HOST || 'localhost',
        status: 'ACTIVE',
      },
    });

    // Create test application
    const application = await prisma.application.create({
      data: {
        serverId: server.id,
        name: 'test_app',
        description: 'Test application for Nimble integration',
        status: 'ACTIVE',
      },
    });
    testApplicationId = application.id;

    // Create test stream
    const stream = await prisma.stream.create({
      data: {
        applicationId: application.id,
        name: 'test_stream',
        type: 'PUBLISH',
        status: 'ACTIVE',
      },
    });
    testStreamId = stream.id;
  });

  afterAll(async () => {
    // Cleanup test data
    if (testStreamId) {
      await prisma.stream.delete({ where: { id: testStreamId } }).catch(() => {});
    }
    if (testApplicationId) {
      await prisma.application.delete({ where: { id: testApplicationId } }).catch(() => {});
    }
    await prisma.$disconnect();
  });

  describe('Configuration Generator', () => {
    it('should generate valid rules.conf from database', async () => {
      const config = await nimbleConfigGenerator.generateRulesConf(TEST_SERVER_ID);

      expect(config).toBeDefined();
      expect(config.RTMP).toBeDefined();
      expect(config.RTMP.apps).toBeDefined();
      expect(config.RTMP.apps.length).toBeGreaterThan(0);

      const testApp = config.RTMP.apps.find(app => app.app_name === 'test_app');
      expect(testApp).toBeDefined();
    });

    it('should validate generated configuration', async () => {
      const config = await nimbleConfigGenerator.generateRulesConf(TEST_SERVER_ID);
      const validation = nimbleConfigGenerator.validateConfig(config);

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    it('should serialize configuration to JSON', async () => {
      const config = await nimbleConfigGenerator.generateRulesConf(TEST_SERVER_ID);
      const json = nimbleConfigGenerator.serializeConfig(config);

      expect(json).toBeDefined();
      expect(typeof json).toBe('string');
      expect(() => JSON.parse(json)).not.toThrow();
    });
  });

  describe('SSH Service', () => {
    it('should test SSH connection', async () => {
      const sshService = createSSHService(TEST_SERVER_ID);
      const connected = await sshService.testConnection();

      expect(connected).toBe(true);
    });

    it('should check if file exists', async () => {
      const sshService = createSSHService(TEST_SERVER_ID);
      const exists = await sshService.fileExists('/etc/nimble/nimble.conf');

      // nimble.conf should always exist on a Nimble server
      expect(exists).toBe(true);
    });
  });

  describe('HTTP Client', () => {
    it('should get server status', async () => {
      const httpClient = createNimbleHttpClient(TEST_SERVER_ID);
      const status = await httpClient.getServerStatus();

      expect(status).toBeDefined();
      expect(status.ok).toBe(true);
      expect(typeof status.connections).toBe('number');
      expect(typeof status.uptime).toBe('number');
    });

    it('should test HTTP connectivity', async () => {
      const httpClient = createNimbleHttpClient(TEST_SERVER_ID);
      const connected = await httpClient.testConnection();

      expect(connected).toBe(true);
    });

    it('should get comprehensive stats', async () => {
      const httpClient = createNimbleHttpClient(TEST_SERVER_ID);
      const stats = await httpClient.getComprehensiveStats();

      expect(stats).toBeDefined();
      expect(stats.status).toBeDefined();
      expect(stats.connections).toBeDefined();
      expect(Array.isArray(stats.connections)).toBe(true);
    });
  });

  describe('Sync Service', () => {
    it('should test connectivity', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);
      const connectivity = await syncService.testConnectivity();

      expect(connectivity).toBeDefined();
      expect(connectivity.ssh).toBe(true);
      expect(connectivity.http).toBe(true);
      expect(connectivity.overall).toBe(true);
    });

    it('should perform full sync workflow', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);
      const result = await syncService.syncConfiguration();

      expect(result).toBeDefined();
      expect(result.success).toBe(true);
      expect(result.version).toBeGreaterThan(0);
      expect(result.rollbackAvailable).toBe(true);
    }, 30000); // 30 second timeout for full sync

    it('should create backup before sync', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);

      // Perform sync
      await syncService.syncConfiguration();

      // Check backups exist
      const backups = await syncService.getBackupVersions();
      expect(backups.length).toBeGreaterThan(0);
    });

    it('should track sync history', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);
      const history = await syncService.getSyncHistory(10);

      expect(Array.isArray(history)).toBe(true);
      expect(history.length).toBeGreaterThan(0);

      const lastSync = history[0];
      expect(lastSync).toBeDefined();
      expect(lastSync.action).toBeDefined();
      expect(lastSync.status).toBeDefined();
    });

    it('should rollback to previous version', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);

      // Get available backups
      const backups = await syncService.getBackupVersions();
      expect(backups.length).toBeGreaterThan(0);

      // Rollback to first backup
      const targetVersion = backups[0].version;
      const result = await syncService.rollbackConfiguration(targetVersion);

      expect(result.success).toBe(true);
      expect(result.version).toBe(targetVersion);
    }, 30000);
  });

  describe('Error Handling', () => {
    it('should handle invalid configuration gracefully', async () => {
      const invalidConfig = {
        RTMP: {
          interfaces: ['invalid-format'], // Should be host:port
          protocols: ['HLS'],
          apps: [],
        },
      };

      const validation = nimbleConfigGenerator.validateConfig(invalidConfig);
      expect(validation.valid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
    });

    it('should handle SSH connection failure', async () => {
      // Create SSH service with invalid host
      const invalidSSHService = createSSHService('invalid-server');
      const result = await invalidSSHService.executeCommand('echo test');

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it('should handle rollback to non-existent version', async () => {
      const syncService = createNimbleSyncService(TEST_SERVER_ID);
      const result = await syncService.rollbackConfiguration(99999);

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe('ABR Auto-Detection', () => {
    it('should detect ABR streams from naming patterns', async () => {
      // Create multi-bitrate streams
      await prisma.stream.create({
        data: {
          applicationId: testApplicationId,
          name: 'live_1080p',
          type: 'PUBLISH',
          status: 'ACTIVE',
        },
      });

      await prisma.stream.create({
        data: {
          applicationId: testApplicationId,
          name: 'live_720p',
          type: 'PUBLISH',
          status: 'ACTIVE',
        },
      });

      const config = await nimbleConfigGenerator.generateRulesConf(TEST_SERVER_ID);
      const testApp = config.RTMP.apps.find(app => app.app_name === 'test_app');

      expect(testApp).toBeDefined();
      expect(testApp?.abr_settings).toBeDefined();
      expect(testApp?.abr_settings?.length).toBeGreaterThan(0);

      // Cleanup
      await prisma.stream.deleteMany({
        where: {
          applicationId: testApplicationId,
          name: { in: ['live_1080p', 'live_720p'] },
        },
      });
    });
  });
});
