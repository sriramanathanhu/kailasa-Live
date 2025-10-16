import { Router } from 'express';
import { body } from 'express-validator';
import {
  list,
  stats,
  getById,
  create,
  update,
  remove,
  testConnection,
} from '../controllers/serverController';
import { authenticate, requireOperator } from '../middleware/auth';
import { validate, validateUuidParam } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';

/**
 * Server Routes
 * /api/servers
 */

const router = Router();

// All server routes require authentication
router.use(authenticate);
router.use(requireOperator);

/**
 * GET /api/servers
 * List all servers
 */
router.get('/', asyncHandler(list));

/**
 * GET /api/servers/stats
 * Get server statistics
 */
router.get('/stats', asyncHandler(stats));

/**
 * GET /api/servers/:id
 * Get server by ID
 */
router.get(
  '/:id',
  validateUuidParam('id'),
  asyncHandler(getById)
);

/**
 * POST /api/servers
 * Create new server
 */
router.post(
  '/',
  validate([
    body('name')
      .trim()
      .notEmpty()
      .withMessage('Name is required')
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('hostname')
      .trim()
      .notEmpty()
      .withMessage('Hostname is required')
      .isLength({ min: 1, max: 255 })
      .withMessage('Hostname must be 1-255 characters'),
    body('port')
      .isInt({ min: 1, max: 65535 })
      .withMessage('Port must be between 1 and 65535'),
    body('username')
      .trim()
      .notEmpty()
      .withMessage('Username is required'),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ]),
  asyncHandler(create)
);

/**
 * PUT /api/servers/:id
 * Update server
 */
router.put(
  '/:id',
  validateUuidParam('id'),
  validate([
    body('name')
      .optional()
      .trim()
      .isLength({ min: 1, max: 100 })
      .withMessage('Name must be 1-100 characters'),
    body('hostname')
      .optional()
      .trim()
      .isLength({ min: 1, max: 255 })
      .withMessage('Hostname must be 1-255 characters'),
    body('port')
      .optional()
      .isInt({ min: 1, max: 65535 })
      .withMessage('Port must be between 1 and 65535'),
    body('username')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Username cannot be empty'),
    body('password')
      .optional()
      .notEmpty()
      .withMessage('Password cannot be empty'),
  ]),
  asyncHandler(update)
);

/**
 * DELETE /api/servers/:id
 * Delete server
 */
router.delete(
  '/:id',
  validateUuidParam('id'),
  asyncHandler(remove)
);

/**
 * POST /api/servers/:id/test-connection
 * Test server connection
 */
router.post(
  '/:id/test-connection',
  validateUuidParam('id'),
  asyncHandler(testConnection)
);

export default router;
