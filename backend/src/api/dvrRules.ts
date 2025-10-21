import { Router, Request, Response } from 'express';
import { body, query } from 'express-validator';
import {
  listDVRRules,
  getDVRRule,
  createDVRRule,
  updateDVRRule,
  deleteDVRRule,
} from '../services/dvrRuleService';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';
import { createAuditLog } from '../services/auditService';
import { AuditAction, EntityType } from '../shared/types';

/**
 * DVR Rules API Routes
 * /api/servers/:serverId/dvr-rules
 * /api/dvr-rules/:id
 */

const router = Router();

// All routes require authentication and operator role
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers/:serverId/dvr-rules?application_id=xxx
 * List all DVR rules for a server with optional application filter
 */
router.get(
  '/servers/:serverId/dvr-rules',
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

    const rules = await listDVRRules(serverId, application_id as string | undefined);

    res.json({
      success: true,
      data: rules,
    });
  })
);

/**
 * POST /api/servers/:serverId/dvr-rules
 * Create new DVR rule for a server
 */
router.post(
  '/servers/:serverId/dvr-rules',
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
    body('stream_name')
      .trim()
      .notEmpty()
      .withMessage('Stream name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Stream name must be 1-100 characters'),
    body('storage_path')
      .trim()
      .notEmpty()
      .withMessage('Storage path is required')
      .isLength({ min: 1, max: 500 })
      .withMessage('Storage path must be 1-500 characters'),
    body('retention_hours')
      .optional()
      .isInt({ min: 1, max: 8760 })
      .withMessage('Retention hours must be between 1 and 8760 (1 year)'),
    body('segment_duration')
      .optional()
      .isInt({ min: 60, max: 86400 })
      .withMessage('Segment duration must be between 60 and 86400 seconds'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    const rule = await createDVRRule(serverId, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.CREATE,
      entityType: EntityType.DVR_RULE,
      
      entityId: rule.id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.status(201).json({
      success: true,
      data: rule,
      message: 'DVR rule created successfully',
    });
  })
);

/**
 * GET /api/dvr-rules/:id
 * Get DVR rule by ID
 */
router.get(
  '/dvr-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const rule = await getDVRRule(id);

    res.json({
      success: true,
      data: rule,
    });
  })
);

/**
 * PUT /api/dvr-rules/:id
 * Update DVR rule
 */
router.put(
  '/dvr-rules/:id',
  validateUuidParam('id'),
  validate([
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('stream_name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Stream name must be 1-100 characters'),
    body('storage_path')
      .optional()
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('Storage path must be 1-500 characters'),
    body('retention_hours')
      .optional()
      .isInt({ min: 1, max: 8760 })
      .withMessage('Retention hours must be between 1 and 8760 (1 year)'),
    body('segment_duration')
      .optional()
      .isInt({ min: 60, max: 86400 })
      .withMessage('Segment duration must be between 60 and 86400 seconds'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    const rule = await updateDVRRule(id, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: EntityType.DVR_RULE,
      
      entityId: id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      data: rule,
      message: 'DVR rule updated successfully',
    });
  })
);

/**
 * DELETE /api/dvr-rules/:id
 * Delete DVR rule
 */
router.delete(
  '/dvr-rules/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    await deleteDVRRule(id);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: EntityType.DVR_RULE,
      
      entityId: id,
      changesAfter: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      message: 'DVR rule deleted successfully',
    });
  })
);

export default router;
