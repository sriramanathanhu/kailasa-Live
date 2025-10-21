import { Router, Request, Response } from 'express';
import { body } from 'express-validator';
import {
  listInterfaces,
  getInterface,
  createInterface,
  updateInterface,
  deleteInterface,
} from '../services/interfaceService';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';
import { createAuditLog } from '../services/auditService';
import { AuditAction, EntityType } from '../shared/types';

/**
 * Network Interfaces API Routes
 * /api/servers/:serverId/interfaces
 * /api/interfaces/:id
 */

const router = Router();

// All routes require authentication and operator role
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers/:serverId/interfaces
 * List all interfaces for a server
 */
router.get(
  '/servers/:serverId/interfaces',
  validateUuidParam('serverId'),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;

    const interfaces = await listInterfaces(serverId);

    res.json({
      success: true,
      data: interfaces,
    });
  })
);

/**
 * POST /api/servers/:serverId/interfaces
 * Create new interface for a server
 */
router.post(
  '/servers/:serverId/interfaces',
  validateUuidParam('serverId'),
  validate([
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description must be at most 500 characters'),
    body('type')
      .isIn(['NETWORK', 'MANAGEMENT', 'STORAGE'])
      .withMessage('Type must be NETWORK, MANAGEMENT, or STORAGE'),
    body('ip_address')
      .trim()
      .notEmpty()
      .withMessage('IP address is required')
      .matches(/^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$|^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/)
      .withMessage('Invalid IP address format'),
    body('port')
      .isInt({ min: 1, max: 65535 })
      .withMessage('Port must be between 1 and 65535'),
    body('protocol')
      .trim()
      .notEmpty()
      .withMessage('Protocol is required')
      .isIn(['TCP', 'UDP', 'HTTP', 'HTTPS'])
      .withMessage('Protocol must be TCP, UDP, HTTP, or HTTPS'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { serverId } = req.params;
    const userId = (req as any).user?.id;

    const iface = await createInterface(serverId, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.CREATE,
      entityType: EntityType.INTERFACE,
      
      entityId: iface.id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.status(201).json({
      success: true,
      data: iface,
      message: 'Interface created successfully',
    });
  })
);

/**
 * GET /api/interfaces/:id
 * Get interface by ID
 */
router.get(
  '/interfaces/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const iface = await getInterface(id);

    res.json({
      success: true,
      data: iface,
    });
  })
);

/**
 * PUT /api/interfaces/:id
 * Update interface
 */
router.put(
  '/interfaces/:id',
  validateUuidParam('id'),
  validate([
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('description')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Description must be at most 500 characters'),
    body('type')
      .optional()
      .isIn(['NETWORK', 'MANAGEMENT', 'STORAGE'])
      .withMessage('Type must be NETWORK, MANAGEMENT, or STORAGE'),
    body('ip_address')
      .optional()
      .trim()
      .matches(/^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$|^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/)
      .withMessage('Invalid IP address format'),
    body('port')
      .optional()
      .isInt({ min: 1, max: 65535 })
      .withMessage('Port must be between 1 and 65535'),
    body('protocol')
      .optional()
      .trim()
      .isIn(['TCP', 'UDP', 'HTTP', 'HTTPS'])
      .withMessage('Protocol must be TCP, UDP, HTTP, or HTTPS'),
    body('enabled')
      .optional()
      .isBoolean()
      .withMessage('Enabled must be a boolean'),
  ]),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    const iface = await updateInterface(id, req.body);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.UPDATE,
      entityType: EntityType.INTERFACE,
      
      entityId: id,
      changesAfter: req.body,
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      data: iface,
      message: 'Interface updated successfully',
    });
  })
);

/**
 * DELETE /api/interfaces/:id
 * Delete interface
 */
router.delete(
  '/interfaces/:id',
  validateUuidParam('id'),
  asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = (req as any).user?.id;

    await deleteInterface(id);

    // Log audit event
    await createAuditLog({
      userId,
      action: AuditAction.DELETE,
      entityType: EntityType.INTERFACE,
      
      entityId: id,
      changesAfter: {},
      ipAddress: req.ip || '',
      userAgent: req.get('user-agent') || '',
    });

    res.json({
      success: true,
      message: 'Interface deleted successfully',
    });
  })
);

export default router;
