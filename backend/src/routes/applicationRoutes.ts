import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { validateRequest } from '../middleware/validator';
import { UserRole } from '../shared/types';
import * as applicationController from '../controllers/applicationController';

const router = Router();

/**
 * Application Routes
 * All routes require authentication and operator role
 */

// Get statistics
router.get(
  '/stats',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  applicationController.stats
);

// List applications for a server
router.get(
  '/servers/:serverId',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  applicationController.list
);

// Create new application
router.post(
  '/servers/:serverId',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  validateRequest({
    body: {
      name: { type: 'string', required: true, minLength: 1, maxLength: 100 },
      description: { type: 'string', required: false, maxLength: 500 },
    },
  }),
  applicationController.create
);

// Get application by ID
router.get(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  applicationController.getById
);

// Update application
router.put(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  validateRequest({
    body: {
      name: { type: 'string', required: false, minLength: 1, maxLength: 100 },
      description: { type: 'string', required: false, maxLength: 500 },
      status: {
        type: 'string',
        required: false,
        enum: ['ACTIVE', 'INACTIVE', 'ERROR'],
      },
    },
  }),
  applicationController.update
);

// Delete application
router.delete(
  '/:id',
  authenticate,
  requireRole([UserRole.ADMIN, UserRole.OPERATOR]),
  applicationController.remove
);

export default router;
