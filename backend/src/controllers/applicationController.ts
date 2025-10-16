import { Request, Response, NextFunction } from 'express';
import {
  listApplicationsByServer,
  getApplicationById,
  createApplication,
  updateApplication,
  deleteApplication,
  getApplicationStats,
  ApplicationCreateInput,
  ApplicationUpdateInput,
} from '../services/applicationService';
import { ApiResponse } from '../shared/types';
import logger from '../utils/logger';

/**
 * Application Controller
 * Handles HTTP requests for application management
 */

/**
 * GET /api/servers/:serverId/applications
 * List all applications for a server
 */
export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { serverId } = req.params;

    const applications = await listApplicationsByServer(serverId);

    const response: ApiResponse = {
      success: true,
      data: applications,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/applications/stats
 * Get application statistics
 */
export async function stats(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { serverId } = req.query;

    const statistics = await getApplicationStats(serverId as string | undefined);

    const response: ApiResponse = {
      success: true,
      data: statistics,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/applications/:id
 * Get application by ID
 */
export async function getById(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;

    const application = await getApplicationById(id);

    const response: ApiResponse = {
      success: true,
      data: application,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/servers/:serverId/applications
 * Create new application
 */
export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { serverId } = req.params;
    const userId = (req as any).user?.userId;

    const data: ApplicationCreateInput = {
      serverId,
      name: req.body.name,
      description: req.body.description,
      createdBy: userId,
    };

    const application = await createApplication(data, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: application,
    };

    res.status(201).json(response);

    logger.info('Application created via API', {
      applicationId: application.id,
      userId,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/applications/:id
 * Update application
 */
export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    const data: ApplicationUpdateInput = {
      name: req.body.name,
      description: req.body.description,
      status: req.body.status,
    };

    const application = await updateApplication(id, data, userId, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: application,
    };

    res.json(response);

    logger.info('Application updated via API', {
      applicationId: id,
      userId,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/applications/:id
 * Delete application
 */
export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    await deleteApplication(id, userId, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: { message: 'Application deleted successfully' },
    };

    res.json(response);

    logger.info('Application deleted via API', {
      applicationId: id,
      userId,
    });
  } catch (error) {
    next(error);
  }
}
