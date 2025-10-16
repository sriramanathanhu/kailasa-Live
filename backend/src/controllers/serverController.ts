import { Request, Response, NextFunction } from 'express';
import {
  listServers,
  getServerById,
  createServer,
  updateServer,
  deleteServer,
  testServerConnection,
  getServerStats,
} from '../services/serverService';
import {
  auditServerCreate,
  auditServerUpdate,
  auditServerDelete,
} from '../services/auditService';
import { validationError } from '../middleware/errorHandler';
import { ApiResponse, Server, ServerHealthStatus } from '../shared/types';
import logger from '../utils/logger';

/**
 * Server Controller
 * Handles server management endpoints
 */

/**
 * GET /api/servers
 * List all servers
 */
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const servers = await listServers();

    const response: ApiResponse<Server[]> = {
      success: true,
      data: servers,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/servers/stats
 * Get server statistics
 */
export async function stats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const statistics = await getServerStats();

    const response: ApiResponse<typeof statistics> = {
      success: true,
      data: statistics,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/servers/:id
 * Get server by ID
 */
export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const server = await getServerById(id);

    const response: ApiResponse<Server> = {
      success: true,
      data: server,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/servers
 * Create new server
 */
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, hostname, port, username, password } = req.body;

    // Validate required fields
    if (!name || !hostname || !port || !username || !password) {
      throw validationError('All fields are required: name, hostname, port, username, password');
    }

    const server = await createServer({
      name,
      hostname,
      port,
      username,
      password,
    });

    // Audit log
    if (req.user) {
      await auditServerCreate(
        req.user.userId,
        server.id,
        { name, hostname, port },
        req
      );
    }

    logger.info('Server created via API', {
      serverId: server.id,
      userId: req.user?.userId,
    });

    const response: ApiResponse<Server> = {
      success: true,
      data: server,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/servers/:id
 * Update server
 */
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const { name, hostname, port, username, password } = req.body;

    // Get original server for audit
    const originalServer = await getServerById(id);

    const server = await updateServer(id, {
      name,
      hostname,
      port,
      username,
      password,
    });

    // Audit log
    if (req.user) {
      await auditServerUpdate(
        req.user.userId,
        server.id,
        {
          name: originalServer.name,
          hostname: originalServer.hostname,
          port: originalServer.port,
        },
        { name, hostname, port },
        req
      );
    }

    logger.info('Server updated via API', {
      serverId: server.id,
      userId: req.user?.userId,
    });

    const response: ApiResponse<Server> = {
      success: true,
      data: server,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/servers/:id
 * Delete server
 */
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;

    // Get server for audit before deletion
    const server = await getServerById(id);

    await deleteServer(id);

    // Audit log
    if (req.user) {
      await auditServerDelete(
        req.user.userId,
        id,
        {
          name: server.name,
          hostname: server.hostname,
          port: server.port,
        },
        req
      );
    }

    logger.info('Server deleted via API', {
      serverId: id,
      userId: req.user?.userId,
    });

    const response: ApiResponse = {
      success: true,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/servers/:id/test-connection
 * Test server connection
 */
export async function testConnection(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { id } = req.params;

    const healthStatus = await testServerConnection(id);

    const response: ApiResponse<ServerHealthStatus> = {
      success: true,
      data: healthStatus,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
