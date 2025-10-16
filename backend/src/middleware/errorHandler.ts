import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import logger from '../utils/logger';
import { ApiResponse } from '../shared/types';

/**
 * Error Handling Middleware
 * Centralized error handling for Express application
 */

/**
 * Custom application error class
 */
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code?: string,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'AppError';
    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * Error response interface
 */
interface ErrorResponse extends ApiResponse {
  success: false;
  error: {
    message: string;
    code?: string;
    details?: Record<string, unknown>;
    stack?: string;
  };
}

/**
 * Handle Prisma database errors
 */
function handlePrismaError(error: Prisma.PrismaClientKnownRequestError): AppError {
  switch (error.code) {
    case 'P2002':
      // Unique constraint violation
      return new AppError(
        409,
        'A record with this value already exists',
        'DUPLICATE_ENTRY',
        { field: error.meta?.target }
      );

    case 'P2025':
      // Record not found
      return new AppError(404, 'Record not found', 'NOT_FOUND');

    case 'P2003':
      // Foreign key constraint violation
      return new AppError(
        400,
        'Related record not found or constraint violation',
        'FK_CONSTRAINT_VIOLATION',
        { field: error.meta?.field_name }
      );

    case 'P2014':
      // Required relation violation
      return new AppError(
        400,
        'Cannot delete record due to existing relationships',
        'RELATION_CONSTRAINT',
        { relation: error.meta?.relation_name }
      );

    default:
      return new AppError(500, 'Database operation failed', 'DB_ERROR', {
        code: error.code,
      });
  }
}

/**
 * Main error handler middleware
 */
export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void {
  let appError: AppError;

  // Handle known error types
  if (error instanceof AppError) {
    appError = error;
  } else if (error instanceof Prisma.PrismaClientKnownRequestError) {
    appError = handlePrismaError(error);
  } else if (error instanceof Prisma.PrismaClientValidationError) {
    appError = new AppError(400, 'Invalid data provided', 'VALIDATION_ERROR');
  } else {
    // Unknown error - treat as internal server error
    appError = new AppError(500, 'Internal server error', 'INTERNAL_ERROR');
  }

  // Log error with appropriate level
  if (appError.statusCode >= 500) {
    logger.error('Server error', {
      error: error.message,
      stack: error.stack,
      code: appError.code,
      details: appError.details,
      path: req.path,
      method: req.method,
      ip: req.ip,
      userId: req.user?.userId,
    });
  } else if (appError.statusCode >= 400) {
    logger.warn('Client error', {
      error: error.message,
      code: appError.code,
      details: appError.details,
      path: req.path,
      method: req.method,
      ip: req.ip,
      userId: req.user?.userId,
    });
  }

  // Build error response
  const response: ErrorResponse = {
    success: false,
    error: {
      message: appError.message,
      code: appError.code,
      details: appError.details,
    },
  };

  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.error.stack = error.stack;
  }

  res.status(appError.statusCode).json(response);
}

/**
 * 404 Not Found handler
 */
export function notFoundHandler(req: Request, res: Response): void {
  logger.warn('Route not found', {
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  const response: ErrorResponse = {
    success: false,
    error: {
      message: `Route ${req.method} ${req.path} not found`,
      code: 'ROUTE_NOT_FOUND',
    },
  };

  res.status(404).json(response);
}

/**
 * Async route handler wrapper
 * Catches errors in async route handlers and passes to error middleware
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Validation error helper
 */
export function validationError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError(400, message, 'VALIDATION_ERROR', details);
}

/**
 * Not found error helper
 */
export function notFoundError(resource: string): AppError {
  return new AppError(404, `${resource} not found`, 'NOT_FOUND');
}

/**
 * Unauthorized error helper
 */
export function unauthorizedError(message: string = 'Unauthorized'): AppError {
  return new AppError(401, message, 'UNAUTHORIZED');
}

/**
 * Forbidden error helper
 */
export function forbiddenError(message: string = 'Forbidden'): AppError {
  return new AppError(403, message, 'FORBIDDEN');
}

/**
 * Conflict error helper
 */
export function conflictError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError(409, message, 'CONFLICT', details);
}
