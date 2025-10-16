import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validator';
import { UserRole } from '../shared/types';
import * as streamController from '../controllers/streamController';

const router = Router();

/**
 * Stream Routes
 * All routes require authentication and operator role
 */

// Get statistics
router.get(
  '/stats',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  streamController.stats
);

// List streams for an application
router.get(
  '/applications/:applicationId',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  streamController.list
);

// Create new stream
router.post(
  '/applications/:applicationId',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  validateRequest({
    body: {
      name: { type: 'string', required: true, minLength: 1, maxLength: 100 },
      type: { type: 'string', required: true },
    },
  }),
  streamController.create
);

// Get stream by ID
router.get(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  streamController.getById
);

// Update stream
router.put(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  validateRequest({
    body: {
      name: { type: 'string', required: false, minLength: 1, maxLength: 100 },
      status: { type: 'string', required: false },
    },
  }),
  streamController.update
);

// Delete stream
router.delete(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  streamController.remove
);

export default router;
