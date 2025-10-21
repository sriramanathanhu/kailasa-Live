import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import {
  listPullRules,
  getPullRule,
  createPullRule,
  updatePullRule,
  deletePullRule,
} from '../services/pullRuleService';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';
import { createAuditLog } from '../services/auditService';
import { AuditAction, EntityType } from '../shared/types';

/**
 * Pull Rules API Routes
 * /api/servers/:serverId/pull-rules
 * /api/pull-rules/:id
 */

const router = Router();

// All routes require authentication and operator role
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers/:serverId/pull-rules?application_id=xxx
 * List all pull rules for a server with optional application filter
 */
router.get(
  '/servers/:serverId/pull-rules',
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

    const rules = await listPullRules(serverId, application_id as string | undefined);

    res.json({
      success: true,
      data: rules,
    });
  })
);

/**
 * POST /api/servers/:serverId/pull-rules
 * Create new pull rule for a server
 */
router.post(
  '/servers/:serverId/pull-rules',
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
    body('source_url')
      .trim()
      .notEmpty()
      .withMessage('Source URL is required')
      .matches(/^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/)
      .withMessage('Source URL must start with rtmp://, rtsp://, http://, https://, or srt://'),
    body('protocols')
      .optional()
      .isArray()
      .withMessage('Protocols must be an array'),
    body('protocols.*')
      .optional()
      .isIn(['RTMP', 'RTSP', 'SRT', 'HLS'])
      .withMessage('Invalid protocol'),
    body('priority')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Priority must be between 1 and 100'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    const rule = await createPullRule(serverId, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.CREATE,
      entityType: EntityType.PULL_RULE,
      
      entityId: rule.id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.status(201).json({
      success: true,
      data: rule,
      message: 'Pull rule created successfully',
    });
  })
);

/**
 * GET /api/pull-rules/:id
 * Get pull rule by ID
 */
router.get(
  '/pull-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const rule = await getPullRule(id);

    res.json({
      success: true,
      data: rule,
    });
  })
);

/**
 * PUT /api/pull-rules/:id
 * Update pull rule
 */
router.put(
  '/pull-rules/:id',
  validateUuidParam('id'),
  validate([
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('source_url')
      .optional()
      .trim()
      .matches(/^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/)
      .withMessage('Source URL must start with rtmp://, rtsp://, http://, https://, or srt://'),
    body('protocols')
      .optional()
      .isArray()
      .withMessage('Protocols must be an array'),
    body('protocols.*')
      .optional()
      .isIn(['RTMP', 'RTSP', 'SRT', 'HLS'])
      .withMessage('Invalid protocol'),
    body('priority')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('Priority must be between 1 and 100'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    const rule = await updatePullRule(id, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: EntityType.PULL_RULE,
      
      entityId: id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      data: rule,
      message: 'Pull rule updated successfully',
    });
  })
);

/**
 * DELETE /api/pull-rules/:id
 * Delete pull rule
 */
router.delete(
  '/pull-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    await deletePullRule(id);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: EntityType.PULL_RULE,
      
      entityId: id,
      changesAfter: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      message: 'Pull rule deleted successfully',
    });
  })
);

export default router;
