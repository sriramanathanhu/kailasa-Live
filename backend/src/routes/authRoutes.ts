import { Router } from 'express';
import { body } from 'express-validator';
import {
  login,
  logout,
  register,
  getCurrentUser,
  changePassword,
  verifyToken,
} from '../controllers/authController';
import { authenticate, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validator';
import { asyncHandler } from '../middleware/errorHandler';

/**
 * Authentication Routes
 * /api/auth
 */

const router = Router();

/**
 * POST /api/auth/login
 * Public: Login with username and password
 */
router.post(
  '/login',
  validate([
    body('username')
      .trim()
      .notEmpty()
      .withMessage('Username is required')
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be 3-50 characters'),
    body('password')
      .notEmpty()
      .withMessage('Password is required'),
  ]),
  asyncHandler(login)
);

/**
 * POST /api/auth/logout
 * Protected: Logout current user
 */
router.post(
  '/logout',
  authenticate,
  asyncHandler(logout)
);

/**
 * POST /api/auth/register
 * Protected (Admin only): Register new user
 */
router.post(
  '/register',
  authenticate,
  requireAdmin,
  validate([
    body('username')
      .trim()
      .notEmpty()
      .withMessage('Username is required')
      .isLength({ min: 3, max: 50 })
      .withMessage('Username must be 3-50 characters')
      .matches(/^[a-zA-Z0-9_-]+$/)
      .withMessage('Username can only contain letters, numbers, hyphens, and underscores'),
    body('email')
      .trim()
      .notEmpty()
      .withMessage('Email is required')
      .isEmail()
      .withMessage('Invalid email format')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be 8-128 characters'),
    body('role')
      .optional()
      .isIn(['ADMIN', 'OPERATOR'])
      .withMessage('Role must be ADMIN or OPERATOR'),
  ]),
  asyncHandler(register)
);

/**
 * GET /api/auth/me
 * Protected: Get current authenticated user
 */
router.get(
  '/me',
  authenticate,
  asyncHandler(getCurrentUser)
);

/**
 * POST /api/auth/change-password
 * Protected: Change current user's password
 */
router.post(
  '/change-password',
  authenticate,
  validate([
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .notEmpty()
      .withMessage('New password is required')
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be 8-128 characters'),
  ]),
  asyncHandler(changePassword)
);

/**
 * GET /api/auth/verify
 * Protected: Verify JWT token validity
 */
router.get(
  '/verify',
  authenticate,
  asyncHandler(verifyToken)
);

export default router;
