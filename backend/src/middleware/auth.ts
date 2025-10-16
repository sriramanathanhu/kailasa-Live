import { Request, Response, NextFunction } from 'express';
import { verifyToken, extractTokenFromHeader, TokenPayload } from '../utils/jwt';
import { logSecurityEvent } from '../utils/logger';
import { UserRole } from '../shared/types';

/**
 * Authentication Middleware
 * Verify JWT tokens and protect routes
 */

// Extend Express Request to include user information
declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload;
    }
  }
}

/**
 * Authenticate request using JWT token
 * Adds user information to request object
 */
export function authenticate(req: Request, res: Response, next: NextFunction): void {
  try {
    const token = extractTokenFromHeader(req.headers.authorization);

    if (!token) {
      logSecurityEvent('Authentication failed: No token provided', {
        ip: req.ip,
        path: req.path,
        method: req.method,
      });

      res.status(401).json({
        success: false,
        error: {
          message: 'Authentication required',
          code: 'AUTH_TOKEN_MISSING',
        },
      });
      return;
    }

    try {
      const payload = verifyToken(token);
      req.user = payload;
      next();
    } catch (error) {
      logSecurityEvent('Authentication failed: Invalid token', {
        ip: req.ip,
        path: req.path,
        method: req.method,
        error: error instanceof Error ? error.message : 'Unknown error',
      });

      res.status(401).json({
        success: false,
        error: {
          message: error instanceof Error ? error.message : 'Invalid token',
          code: 'AUTH_TOKEN_INVALID',
        },
      });
      return;
    }
  } catch (error) {
    logSecurityEvent('Authentication error', {
      ip: req.ip,
      path: req.path,
      method: req.method,
      error: error instanceof Error ? error.message : 'Unknown error',
    });

    res.status(500).json({
      success: false,
      error: {
        message: 'Authentication error',
        code: 'AUTH_ERROR',
      },
    });
  }
}

/**
 * Optional authentication - doesn't fail if no token provided
 * Useful for endpoints that work differently for authenticated vs anonymous users
 */
export function optionalAuthenticate(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const token = extractTokenFromHeader(req.headers.authorization);

  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyToken(token);
    req.user = payload;
    next();
  } catch {
    // Ignore token errors for optional authentication
    next();
  }
}

/**
 * Authorize based on user role
 * Must be used after authenticate middleware
 */
export function authorize(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      logSecurityEvent('Authorization failed: No user in request', {
        ip: req.ip,
        path: req.path,
        method: req.method,
      });

      res.status(401).json({
        success: false,
        error: {
          message: 'Authentication required',
          code: 'AUTH_REQUIRED',
        },
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      logSecurityEvent('Authorization failed: Insufficient permissions', {
        userId: req.user.userId,
        userRole: req.user.role,
        requiredRoles: allowedRoles,
        ip: req.ip,
        path: req.path,
        method: req.method,
      });

      res.status(403).json({
        success: false,
        error: {
          message: 'Insufficient permissions',
          code: 'AUTH_FORBIDDEN',
        },
      });
      return;
    }

    next();
  };
}

/**
 * Require admin role
 */
export const requireAdmin = authorize(UserRole.ADMIN);

/**
 * Require admin or operator role
 */
export const requireOperator = authorize(UserRole.ADMIN, UserRole.OPERATOR);

/**
 * Require specific roles
 * Alternative name for authorize function for convenience
 */
export function requireRole(allowedRoles: UserRole[]) {
  return authorize(...allowedRoles);
}
