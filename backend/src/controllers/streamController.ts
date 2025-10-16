import { Request, Response, NextFunction } from 'express';
import * as streamService from '../services/streamService';
import logger from '../utils/logger';
import type { ApiResponse } from '../shared/types';

/**
 * Stream Controller
 * Handles HTTP requests for stream operations
 */

/**
 * List streams by application
 */
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const { applicationId } = req.params;

    logger.info('List streams request', { applicationId });

    const streams = await streamService.listStreamsByApplication(applicationId);

    const response: ApiResponse = {
      success: true,
      data: streams,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Get stream by ID
 */
export async function getById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;

    logger.info('Get stream by ID request', { id });

    const stream = await streamService.getStreamById(id);

    const response: ApiResponse = {
      success: true,
      data: stream,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Create new stream
 */
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const { applicationId } = req.params;
    const data = {
      ...req.body,
      applicationId,
    };
    const userId = (req as any).user?.userId;

    logger.info('Create stream request', { data, userId });

    const stream = await streamService.createStream(data, userId, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: stream,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Update stream
 */
export async function update(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const data = req.body;
    const userId = (req as any).user?.userId;

    logger.info('Update stream request', { id, data, userId });

    const stream = await streamService.updateStream(id, data, userId, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: stream,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Delete stream
 */
export async function remove(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const userId = (req as any).user?.userId;

    logger.info('Delete stream request', { id, userId });

    await streamService.deleteStream(id, userId, {
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    const response: ApiResponse = {
      success: true,
      data: { message: 'Stream deleted successfully' },
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * Get stream statistics
 */
export async function stats(req: Request, res: Response, next: NextFunction) {
  try {
    const { applicationId } = req.query;

    logger.info('Get stream stats request', { applicationId });

    const statistics = await streamService.getStreamStats(applicationId as string | undefined);

    const response: ApiResponse = {
      success: true,
      data: statistics,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
