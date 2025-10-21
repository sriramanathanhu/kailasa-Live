import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import {
  getGlobalSettings,
  updateGlobalSettings,
  deleteGlobalSettings,
} from '../services/globalSettingsService';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';
import { createAuditLog } from '../services/auditService';
import { AuditAction, EntityType } from '../shared/types';

/**
 * Global Settings API Routes
 * /api/servers/:serverId/global-settings
 */

const router = Router();

// All routes require authentication and operator role
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers/:serverId/global-settings
 * Get global settings for a server
 */
router.get(
  '/servers/:serverId/global-settings',
  validateUuidParam('serverId'),
  asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { serverId } = req.params;

    const settings = await getGlobalSettings(serverId);

    if (!settings) {
      res.status(404).json({
        success: false,
        error: 'Global settings not found',
        message: `No global settings exist for server ${serverId}`,
      });
      return;
    }

    res.json({
      success: true,
      data: settings,
    });
  })
);

/**
 * PUT /api/servers/:serverId/global-settings
 * Update (or create) global settings for a server
 */
router.put(
  '/servers/:serverId/global-settings',
  validateUuidParam('serverId'),
  validate([
    body('push_login')
      .optional()
      .isString()
      .trim()
      .isLength({ max: 100 })
      .withMessage('Push login must be at most 100 characters'),
    body('push_password')
      .optional()
      .isString()
      .isLength({ max: 255 })
      .withMessage('Push password must be at most 255 characters'),
    body('protocols')
      .optional()
      .isArray()
      .withMessage('Protocols must be an array'),
    body('protocols.*')
      .optional()
      .isIn(['HLS', 'MPEG-DASH', 'RTMP', 'RTSP', 'SRT'])
      .withMessage('Invalid protocol'),
    body('chunk_duration')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Chunk duration must be between 1 and 10 seconds'),
    body('chunk_count')
      .optional()
      .isInt({ min: 1, max: 10 })
      .withMessage('Chunk count must be between 1 and 10'),
    body('dash_template')
      .optional()
      .isIn(['time-based', 'number-based'])
      .withMessage('DASH template must be time-based or number-based'),
    body('dvb_subtitles')
      .optional()
      .isBoolean()
      .withMessage('DVB subtitles must be a boolean'),
    body('low_latency_hls')
      .optional()
      .isBoolean()
      .withMessage('Low latency HLS must be a boolean'),
    body('hls_part_duration')
      .optional()
      .isInt({ min: 100, max: 1000 })
      .withMessage('HLS part duration must be between 100 and 1000 milliseconds'),
    body('applied_server_ids')
      .optional()
      .isArray()
      .withMessage('Applied server IDs must be an array'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    const settings = await updateGlobalSettings(serverId, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: EntityType.GLOBAL_SETTINGS,
      
      entityId: settings.id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      data: settings,
      message: 'Global settings updated successfully',
    });
  })
);

/**
 * DELETE /api/servers/:serverId/global-settings
 * Delete global settings for a server
 */
router.delete(
  '/servers/:serverId/global-settings',
  validateUuidParam('serverId'),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    await deleteGlobalSettings(serverId);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: EntityType.GLOBAL_SETTINGS,
      
      entityId: serverId,
      changesAfter: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      message: 'Global settings deleted successfully',
    });
  })
);

export default router;
