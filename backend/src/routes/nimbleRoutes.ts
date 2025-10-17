import { Router, Request, Response } from 'express';
import { createNimbleSyncService } from '../services/nimbleSyncService';
import { createNimbleHttpClient } from '../services/nimbleHttpClient';
import { createSSHService } from '../services/sshService';
import logger from '../utils/logger';

const router = Router();

/**
 * POST /api/nimble/:serverId/sync
 * Trigger configuration sync for a server
 */
router.post('/:serverId/sync', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;

    logger.info('Sync request received', { serverId });

    const syncService = createNimbleSyncService(serverId);
    const result = await syncService.syncConfiguration();

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          version: result.version,
          rollbackAvailable: result.rollbackAvailable,
        },
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
        data: {
          version: result.version,
          rollbackAvailable: result.rollbackAvailable,
        },
      });
    }
  } catch (error) {
    logger.error('Sync endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Internal server error during sync',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/nimble/:serverId/rollback
 * Rollback to a previous configuration version
 */
router.post('/:serverId/rollback', async (req: Request, res: Response): Promise<void> => {
  try {
    const { serverId } = req.params;
    const { version } = req.body;

    if (!version || typeof version !== 'number') {
      res.status(400).json({
        success: false,
        message: 'Version number is required',
      });
      return;
    }

    logger.info('Rollback request received', { serverId, version });

    const syncService = createNimbleSyncService(serverId);
    const result = await syncService.rollbackConfiguration(version);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          version: result.version,
        },
      });
    } else {
      res.status(500).json({
        success: false,
        message: result.message,
        error: result.error,
      });
    }
  } catch (error) {
    logger.error('Rollback endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Internal server error during rollback',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/history
 * Get sync history for a server
 */
router.get('/:serverId/history', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

    const syncService = createNimbleSyncService(serverId);
    const history = await syncService.getSyncHistory(limit);

    res.status(200).json({
      success: true,
      data: history,
    });
  } catch (error) {
    logger.error('History endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve sync history',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/backups
 * Get available backup versions for a server
 */
router.get('/:serverId/backups', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;

    const syncService = createNimbleSyncService(serverId);
    const backups = await syncService.getBackupVersions();

    res.status(200).json({
      success: true,
      data: backups,
    });
  } catch (error) {
    logger.error('Backups endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve backup versions',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/config
 * Get current active configuration for a server
 */
router.get('/:serverId/config', async (req: Request, res: Response): Promise<void> => {
  try {
    const { serverId } = req.params;

    const syncService = createNimbleSyncService(serverId);
    const config = await syncService.getCurrentConfig();

    if (!config) {
      res.status(404).json({
        success: false,
        message: 'No configuration found for this server',
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    logger.error('Config endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve configuration',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/status
 * Get Nimble server status and statistics
 */
router.get('/:serverId/status', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;

    const httpClient = createNimbleHttpClient(serverId);
    const status = await httpClient.getComprehensiveStats();

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    logger.error('Status endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve server status',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/connectivity
 * Test connectivity to Nimble server (SSH + HTTP)
 */
router.get('/:serverId/connectivity', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;

    const syncService = createNimbleSyncService(serverId);
    const connectivity = await syncService.testConnectivity();

    res.status(200).json({
      success: true,
      data: connectivity,
    });
  } catch (error) {
    logger.error('Connectivity endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to test connectivity',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/streams/:appName
 * Get stream statistics for a specific application
 */
router.get('/:serverId/streams/:appName', async (req: Request, res: Response) => {
  try {
    const { serverId, appName } = req.params;

    const httpClient = createNimbleHttpClient(serverId);
    const streams = await httpClient.getStreamStats(appName);

    res.status(200).json({
      success: true,
      data: streams,
    });
  } catch (error) {
    logger.error('Streams endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve stream statistics',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/nimble/:serverId/disconnect/:clientId
 * Disconnect a specific RTMP client
 */
router.post('/:serverId/disconnect/:clientId', async (req: Request, res: Response) => {
  try {
    const { serverId, clientId } = req.params;

    logger.info('Client disconnect request', { serverId, clientId });

    const httpClient = createNimbleHttpClient(serverId);
    const result = await httpClient.disconnectClient(clientId);

    if (result.success) {
      res.status(200).json({
        success: true,
        message: result.output,
      });
    } else {
      res.status(500).json({
        success: false,
        message: 'Failed to disconnect client',
        error: result.error,
      });
    }
  } catch (error) {
    logger.error('Disconnect endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Internal server error during disconnect',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * GET /api/nimble/:serverId/connections
 * Get all active RTMP connections
 */
router.get('/:serverId/connections', async (req: Request, res: Response) => {
  try {
    const { serverId } = req.params;

    const httpClient = createNimbleHttpClient(serverId);
    const connections = await httpClient.getRTMPConnections();

    res.status(200).json({
      success: true,
      data: connections,
    });
  } catch (error) {
    logger.error('Connections endpoint error', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve connections',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

export default router;
