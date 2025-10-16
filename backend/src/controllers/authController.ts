import { Request, Response, NextFunction } from 'express';
import { authenticateUser, createUser, getUserById, changeUserPassword } from '../services/userService';
import { generateToken } from '../utils/jwt';
import { auditUserLogin, auditUserLogout } from '../services/auditService';
import { validationError, unauthorizedError } from '../middleware/errorHandler';
import { validatePasswordStrength } from '../utils/password';
import { UserCredentials, AuthResponse, ApiResponse, User } from '../shared/types';
import logger from '../utils/logger';

/**
 * Authentication Controller
 * Handles authentication and user management endpoints
 */

/**
 * POST /api/auth/login
 * Authenticate user and return JWT token
 */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { username, password } = req.body as UserCredentials;

    // Validate input
    if (!username || !password) {
      throw validationError('Username and password are required');
    }

    // Authenticate user
    const user = await authenticateUser(username, password);

    if (!user) {
      throw unauthorizedError('Invalid username or password');
    }

    // Generate JWT token
    const token = generateToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    });

    // Log login
    await auditUserLogin(user.id, req);

    logger.info('User logged in', {
      userId: user.id,
      username: user.username,
      ip: req.ip,
    });

    const response: ApiResponse<AuthResponse> = {
      success: true,
      data: {
        token,
        user,
      },
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 * Logout user (audit log only, JWT invalidation handled client-side)
 */
export async function logout(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorizedError('Not authenticated');
    }

    // Log logout
    await auditUserLogout(req.user.userId, req);

    logger.info('User logged out', {
      userId: req.user.userId,
      username: req.user.username,
      ip: req.ip,
    });

    const response: ApiResponse = {
      success: true,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/register
 * Register new user (admin only)
 */
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { username, email, password, role } = req.body;

    // Validate input
    if (!username || !email || !password) {
      throw validationError('Username, email, and password are required');
    }

    // Validate password strength
    const passwordErrors = validatePasswordStrength(password);
    if (passwordErrors.length > 0) {
      throw validationError('Password does not meet requirements', {
        errors: passwordErrors,
      });
    }

    // Create user
    const user = await createUser({
      username,
      email,
      password,
      role,
    });

    logger.info('User registered', {
      userId: user.id,
      username: user.username,
      registeredBy: req.user?.userId,
    });

    const response: ApiResponse<User> = {
      success: true,
      data: user,
    };

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/me
 * Get current authenticated user
 */
export async function getCurrentUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorizedError('Not authenticated');
    }

    const user = await getUserById(req.user.userId);

    const response: ApiResponse<User> = {
      success: true,
      data: user,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/change-password
 * Change current user's password
 */
export async function changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorizedError('Not authenticated');
    }

    const { currentPassword, newPassword } = req.body;

    // Validate input
    if (!currentPassword || !newPassword) {
      throw validationError('Current password and new password are required');
    }

    // Validate new password strength
    const passwordErrors = validatePasswordStrength(newPassword);
    if (passwordErrors.length > 0) {
      throw validationError('New password does not meet requirements', {
        errors: passwordErrors,
      });
    }

    // Change password
    await changeUserPassword(req.user.userId, currentPassword, newPassword);

    logger.info('User password changed', {
      userId: req.user.userId,
      username: req.user.username,
    });

    const response: ApiResponse = {
      success: true,
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/auth/verify
 * Verify JWT token validity
 */
export async function verifyToken(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorizedError('Invalid token');
    }

    // Token is valid if we reach here (authentication middleware passed)
    const response: ApiResponse<{ valid: boolean; user: User }> = {
      success: true,
      data: {
        valid: true,
        user: await getUserById(req.user.userId),
      },
    };

    res.json(response);
  } catch (error) {
    next(error);
  }
}
