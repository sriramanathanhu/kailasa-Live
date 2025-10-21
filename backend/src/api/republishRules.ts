import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import {
  listRepublishRules,
  getRepublishRule,
  createRepublishRule,
  updateRepublishRule,
  deleteRepublishRule,
} from '../services/republishRuleService';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';
import { createAuditLog } from '../services/auditService';
import { AuditAction, EntityType } from '../shared/types';

/**
 * Republish Rules API Routes
 * /api/servers/:serverId/republish-rules
 * /api/republish-rules/:id
 */

const router = Router();

// All routes require authentication and operator role
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers/:serverId/republish-rules?application_id=xxx
 * List all republish rules for a server with optional application filter
 */
router.get(
  '/servers/:serverId/republish-rules',
  validateUuidParam('serverId'),
  validate([
    query('application_id')
      .optional()
      .isUUID()
      .withMessage('Application ID must be a valid UUID'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const { application_id } = req.query;

    const rules = await listRepublishRules(serverId, application_id as string | undefined);

    res.json({
      success: true,
      data: rules,
    });
  })
);

/**
 * POST /api/servers/:serverId/republish-rules
 * Create new republish rule for a server
 */
router.post(
  '/servers/:serverId/republish-rules',
  validateUuidParam('serverId'),
  validate([
    body('application_id')
      .isUUID()
      .withMessage('Application ID must be a valid UUID'),
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('source_stream')
      .trim()
      .notEmpty()
      .withMessage('Source stream is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Source stream must be 1-100 characters'),
    body('destination_url')
      .trim()
      .notEmpty()
      .withMessage('Destination URL is required')
      .matches(/^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/)
      .withMessage('Destination URL must start with rtmp://, rtsp://, http://, https://, or srt://'),
    body('protocol')
      .isIn(['RTMP', 'RTSP', 'SRT', 'HLS', 'MPEG-DASH'])
      .withMessage('Protocol must be RTMP, RTSP, SRT, HLS, or MPEG-DASH'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    const rule = await createRepublishRule(serverId, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.CREATE,
      entityType: EntityType.REPUBLISH_RULE,
      
      entityId: rule.id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.status(201).json({
      success: true,
      data: rule,
      message: 'Republish rule created successfully',
    });
  })
);

/**
 * GET /api/republish-rules/:id
 * Get republish rule by ID
 */
router.get(
  '/republish-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const rule = await getRepublishRule(id);

    res.json({
      success: true,
      data: rule,
    });
  })
);

/**
 * PUT /api/republish-rules/:id
 * Update republish rule
 */
router.put(
  '/republish-rules/:id',
  validateUuidParam('id'),
  validate([
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('source_stream')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Source stream must be 1-100 characters'),
    body('destination_url')
      .optional()
      .trim()
      .matches(/^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/)
      .withMessage('Destination URL must start with rtmp://, rtsp://, http://, https://, or srt://'),
    body('protocol')
      .optional()
      .isIn(['RTMP', 'RTSP', 'SRT', 'HLS', 'MPEG-DASH'])
      .withMessage('Protocol must be RTMP, RTSP, SRT, HLS, or MPEG-DASH'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    const rule = await updateRepublishRule(id, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: EntityType.REPUBLISH_RULE,
      
      entityId: id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      data: rule,
      message: 'Republish rule updated successfully',
    });
  })
);

/**
 * DELETE /api/republish-rules/:id
 * Delete republish rule
 */
router.delete(
  '/republish-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    await deleteRepublishRule(id);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: EntityType.REPUBLISH_RULE,
      
      entityId: id,
      changesAfter: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      message: 'Republish rule deleted successfully',
    });
  })
);

export default router;
