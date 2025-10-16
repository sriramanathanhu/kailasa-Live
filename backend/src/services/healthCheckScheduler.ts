import { checkAllServersHealth } from './serverService';
import logger from '../utils/logger';

/**
 * Health Check Scheduler
 * Periodically checks all server connections
 */

const HEALTH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes
let schedulerInterval: NodeJS.Timeout | null = null;

/**
 * Start health check scheduler
 */
export function startHealthCheckScheduler(): void {
  if (schedulerInterval) {
    logger.warn('Health check scheduler already running');
    return;
  }

  logger.info('Starting health check scheduler', {
    intervalMinutes: HEALTH_CHECK_INTERVAL / 60000,
  });

  // Run initial check after 30 seconds
  setTimeout(() => {
    checkAllServersHealth().catch((error) => {
      logger.error('Health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    });
  }, 30000);

  // Schedule periodic checks
  schedulerInterval = setInterval(() => {
    checkAllServersHealth().catch((error) => {
      logger.error('Scheduled health check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    });
  }, HEALTH_CHECK_INTERVAL);
}

/**
 * Stop health check scheduler
 */
export function stopHealthCheckScheduler(): void {
  if (schedulerInterval) {
    clearInterval(schedulerInterval);
    schedulerInterval = null;
    logger.info('Health check scheduler stopped');
  }
}

/**
 * Trigger immediate health check
 */
export async function triggerImmediateHealthCheck(): Promise<void> {
  logger.info('Triggering immediate health check');
  await checkAllServersHealth();
}
