import { createNimbleSyncService } from './nimbleSyncService';
import logger from '../utils/logger';

/**
 * Nimble Auto-Sync Helper
 *
 * Provides automatic Nimble configuration sync after CRUD operations
 * on Applications and Streams.
 *
 * Usage: Call triggerAutoSync() after any database change that affects
 * Nimble configuration (create/update/delete applications or streams).
 */

/**
 * Trigger automatic Nimble configuration sync for a server
 *
 * This function is designed to be called after CRUD operations on
 * Applications or Streams. It runs asynchronously and logs errors
 * without throwing (fire-and-forget pattern).
 *
 * @param serverId - The server ID to sync
 * @param operation - Description of the operation that triggered sync
 */
export async function triggerAutoSync(
  serverId: string,
  operation: string
): Promise<void> {
  try {
    logger.info('Auto-sync triggered', { serverId, operation });

    const syncService = createNimbleSyncService(serverId);
    const result = await syncService.syncConfiguration();

    if (result.success) {
      logger.info('Auto-sync completed successfully', {
        serverId,
        operation,
        version: result.version,
      });
    } else {
      logger.error('Auto-sync failed', {
        serverId,
        operation,
        error: result.error,
        rollbackAvailable: result.rollbackAvailable,
      });
    }
  } catch (error) {
    // Log error but don't throw - we don't want to break the main operation
    // if Nimble sync fails
    logger.error('Auto-sync exception', {
      serverId,
      operation,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
}

/**
 * Trigger automatic Nimble configuration sync in background
 *
 * Fire-and-forget version that doesn't block the caller.
 * Use this when you want immediate response to the user while
 * sync happens in the background.
 *
 * @param serverId - The server ID to sync
 * @param operation - Description of the operation that triggered sync
 */
export function triggerAutoSyncBackground(
  serverId: string,
  operation: string
): void {
  // Run async function without awaiting
  triggerAutoSync(serverId, operation).catch((error) => {
    logger.error('Background auto-sync error', {
      serverId,
      operation,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  });
}

/**
 * Check if auto-sync is enabled for a server
 *
 * This can be extended to read from server settings in the future
 * to allow per-server auto-sync configuration.
 *
 * @param serverId - The server ID to check
 * @returns true if auto-sync is enabled
 */
export function isAutoSyncEnabled(serverId: string): boolean {
  // For now, always return true
  // In the future, this could check server-specific settings:
  // const server = await prisma.server.findUnique({ where: { id: serverId } });
  // return server?.autoSyncEnabled ?? false;
  return true;
}
