import prisma from '../config/database';
import { encryptCredentials, decryptCredentials } from '../utils/encryption';
import { createNimbleClient } from './nimbleClient';
import { notFoundError, conflictError, validationError } from '../middleware/errorHandler';
import {
  Server,
  ServerCreateInput,
  ServerUpdateInput,
  ServerHealthStatus,
  ConnectionStatus,
} from '../shared/types';
import logger from '../utils/logger';

/**
 * Server Service
 * Handles Nimble server management
 */

/**
 * Transform database server to API response
 */
function transformServer(server: {
  id: string;
  name: string;
  hostname: string;
  port: number;
  connectionStatus: string;
  lastHealthCheck: Date | null;
  healthCheckError: string | null;
  createdAt: Date;
  updatedAt: Date;
}): Server {
  return {
    id: server.id,
    name: server.name,
    hostname: server.hostname,
    port: server.port,
    connectionStatus: server.connectionStatus as ConnectionStatus,
    lastHealthCheck: server.lastHealthCheck?.toISOString() || null,
    healthCheckError: server.healthCheckError,
    createdAt: server.createdAt.toISOString(),
    updatedAt: server.updatedAt.toISOString(),
  };
}

/**
 * List all servers
 */
export async function listServers(): Promise<Server[]> {
  const servers = await prisma.server.findMany({
    orderBy: {
      createdAt: 'desc',
    },
  });

  return servers.map(transformServer);
}

/**
 * Get server by ID
 */
export async function getServerById(serverId: string): Promise<Server> {
  const server = await prisma.server.findUnique({
    where: { id: serverId },
  });

  if (!server) {
    throw notFoundError('Server');
  }

  return transformServer(server);
}

/**
 * Create new server
 */
export async function createServer(data: ServerCreateInput): Promise<Server> {
  // Check if server with same hostname:port already exists
  const existing = await prisma.server.findFirst({
    where: {
      hostname: data.hostname,
      port: data.port,
    },
  });

  if (existing) {
    throw conflictError('Server with this hostname and port already exists');
  }

  // Encrypt credentials
  const encrypted = encryptCredentials({
    username: data.username,
    password: data.password,
  });

  // Create server
  const server = await prisma.server.create({
    data: {
      name: data.name,
      hostname: data.hostname,
      port: data.port,
      credentialsEncrypted: JSON.stringify(encrypted),
      connectionStatus: ConnectionStatus.PENDING,
    },
  });

  logger.info('Server created', {
    serverId: server.id,
    name: server.name,
    hostname: server.hostname,
  });

  // Test connection asynchronously (don't wait)
  testServerConnection(server.id).catch((error) => {
    logger.error('Initial connection test failed', {
      serverId: server.id,
      error: error.message,
    });
  });

  return transformServer(server);
}

/**
 * Update server
 */
export async function updateServer(
  serverId: string,
  data: ServerUpdateInput
): Promise<Server> {
  // Check if server exists
  const existing = await prisma.server.findUnique({
    where: { id: serverId },
  });

  if (!existing) {
    throw notFoundError('Server');
  }

  // Check for hostname:port conflict if updating
  if (data.hostname || data.port) {
    const conflict = await prisma.server.findFirst({
      where: {
        AND: [
          { id: { not: serverId } },
          { hostname: data.hostname || existing.hostname },
          { port: data.port || existing.port },
        ],
      },
    });

    if (conflict) {
      throw conflictError('Server with this hostname and port already exists');
    }
  }

  // Encrypt credentials if provided
  let credentialsEncrypted = existing.credentialsEncrypted;
  if (data.username || data.password) {
    const oldCredentials = JSON.parse(existing.credentialsEncrypted);
    const decrypted = decryptCredentials(oldCredentials);

    const encrypted = encryptCredentials({
      username: data.username || decrypted.username,
      password: data.password || decrypted.password,
    });

    credentialsEncrypted = JSON.stringify(encrypted);
  }

  // Update server
  const server = await prisma.server.update({
    where: { id: serverId },
    data: {
      name: data.name,
      hostname: data.hostname,
      port: data.port,
      credentialsEncrypted,
    },
  });

  logger.info('Server updated', {
    serverId: server.id,
    name: server.name,
  });

  // Test connection if credentials changed
  if (data.username || data.password || data.hostname || data.port) {
    testServerConnection(server.id).catch((error) => {
      logger.error('Connection test after update failed', {
        serverId: server.id,
        error: error.message,
      });
    });
  }

  return transformServer(server);
}

/**
 * Delete server
 */
export async function deleteServer(serverId: string): Promise<void> {
  // Check if server exists
  const server = await prisma.server.findUnique({
    where: { id: serverId },
    include: {
      applications: true,
    },
  });

  if (!server) {
    throw notFoundError('Server');
  }

  // Check for dependent applications (enforce cascade policy from spec)
  if (server.applications.length > 0) {
    throw validationError(
      'Cannot delete server with existing applications',
      {
        applicationCount: server.applications.length,
      }
    );
  }

  // Delete server (cascade will handle audit logs)
  await prisma.server.delete({
    where: { id: serverId },
  });

  logger.info('Server deleted', {
    serverId,
    name: server.name,
  });
}

/**
 * Test server connection
 */
export async function testServerConnection(serverId: string): Promise<ServerHealthStatus> {
  const server = await prisma.server.findUnique({
    where: { id: serverId },
  });

  if (!server) {
    throw notFoundError('Server');
  }

  try {
    // Decrypt credentials and create Nimble client
    const credentials = JSON.parse(server.credentialsEncrypted);
    const nimbleClient = createNimbleClient({
      hostname: server.hostname,
      port: server.port,
      usernameEncrypted: credentials.usernameEncrypted,
      passwordEncrypted: credentials.passwordEncrypted,
    });

    // Perform health check
    const health = await nimbleClient.healthCheck();

    // Update server status
    await prisma.server.update({
      where: { id: serverId },
      data: {
        connectionStatus:
          health.status === 'ok' ? ConnectionStatus.CONNECTED : ConnectionStatus.ERROR,
        lastHealthCheck: new Date(),
        healthCheckError: health.message || null,
      },
    });

    logger.info('Server connection test successful', {
      serverId,
      status: health.status,
    });

    return {
      serverId,
      status:
        health.status === 'ok' ? ConnectionStatus.CONNECTED : ConnectionStatus.ERROR,
      lastCheck: new Date().toISOString(),
      error: health.message || null,
      nimbleVersion: health.version,
      uptime: health.uptime,
    };
  } catch (error) {
    // Update server status to error
    await prisma.server.update({
      where: { id: serverId },
      data: {
        connectionStatus: ConnectionStatus.ERROR,
        lastHealthCheck: new Date(),
        healthCheckError: error instanceof Error ? error.message : 'Connection failed',
      },
    });

    logger.error('Server connection test failed', {
      serverId,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    return {
      serverId,
      status: ConnectionStatus.ERROR,
      lastCheck: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Connection failed',
    };
  }
}

/**
 * Get server statistics
 */
export async function getServerStats(): Promise<{
  total: number;
  connected: number;
  disconnected: number;
  error: number;
  pending: number;
}> {
  const [total, connected, disconnected, error, pending] = await Promise.all([
    prisma.server.count(),
    prisma.server.count({ where: { connectionStatus: ConnectionStatus.CONNECTED } }),
    prisma.server.count({ where: { connectionStatus: ConnectionStatus.DISCONNECTED } }),
    prisma.server.count({ where: { connectionStatus: ConnectionStatus.ERROR } }),
    prisma.server.count({ where: { connectionStatus: ConnectionStatus.PENDING } }),
  ]);

  return {
    total,
    connected,
    disconnected,
    error,
    pending,
  };
}

/**
 * Perform health check on all servers
 */
export async function checkAllServersHealth(): Promise<void> {
  const servers = await prisma.server.findMany();

  logger.info('Starting health check for all servers', { count: servers.length });

  // Test connections in parallel (max 5 at a time)
  const batchSize = 5;
  for (let i = 0; i < servers.length; i += batchSize) {
    const batch = servers.slice(i, i + batchSize);
    await Promise.allSettled(
      batch.map((server) => testServerConnection(server.id))
    );
  }

  logger.info('Completed health check for all servers');
}
