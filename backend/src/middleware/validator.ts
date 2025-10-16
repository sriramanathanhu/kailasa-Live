import { Request, Response, NextFunction } from 'express';
import { validationResult, ValidationChain } from 'express-validator';
import { validationError } from './errorHandler';

/**
 * Request Validation Middleware
 * Uses express-validator for input validation
 */

/**
 * Validate request and return errors if any
 */
export function validate(validations: ValidationChain[]) {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    // Run all validations
    for (const validation of validations) {
      await validation.run(req);
    }

    // Check for validation errors
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map((error) => ({
        field: 'field' in error ? error.field : 'unknown',
        message: error.msg,
      }));

      const error = validationError('Validation failed', {
        errors: formattedErrors,
      });

      next(error);
      return;
    }

    next();
  };
}

/**
 * Sanitize string input
 */
export function sanitizeString(value: string): string {
  return value.trim().replace(/[<>]/g, '');
}

/**
 * Validate UUID format
 */
export function isValidUuid(uuid: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Validate hostname format
 */
export function isValidHostname(hostname: string): boolean {
  const hostnameRegex =
    /^(([a-zA-Z0-9]|[a-zA-Z0-9][a-zA-Z0-9-]*[a-zA-Z0-9])\.)*([A-Za-z0-9]|[A-Za-z0-9][A-Za-z0-9-]*[A-Za-z0-9])$/;
  return hostnameRegex.test(hostname);
}

/**
 * Validate IP address format (IPv4 or IPv6)
 */
export function isValidIpAddress(ip: string): boolean {
  const ipv4Regex =
    /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  const ipv6Regex = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;

  return ipv4Regex.test(ip) || ipv6Regex.test(ip);
}

/**
 * Validate port number
 */
export function isValidPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate stream name format
 * Allows alphanumeric, hyphens, underscores
 */
export function isValidStreamName(name: string): boolean {
  const streamNameRegex = /^[a-zA-Z0-9_-]+$/;
  return streamNameRegex.test(name) && name.length >= 1 && name.length <= 100;
}

/**
 * Validate application name format
 */
export function isValidApplicationName(name: string): boolean {
  const appNameRegex = /^[a-zA-Z0-9_-]+$/;
  return appNameRegex.test(name) && name.length >= 1 && name.length <= 100;
}

/**
 * Validate server name format
 */
export function isValidServerName(name: string): boolean {
  return name.length >= 1 && name.length <= 100;
}

/**
 * Validate bitrate value (kbps)
 */
export function isValidBitrate(bitrate: number): boolean {
  return Number.isInteger(bitrate) && bitrate > 0 && bitrate <= 100000;
}

/**
 * Validate resolution format (e.g., "1920x1080")
 */
export function isValidResolution(resolution: string): boolean {
  const resolutionRegex = /^[0-9]{2,5}x[0-9]{2,5}$/;
  return resolutionRegex.test(resolution);
}

/**
 * Validate protocol format
 */
export function isValidProtocol(protocol: string): boolean {
  const validProtocols = ['rtmp', 'rtmps', 'srt', 'hls', 'dash', 'webrtc', 'http', 'https'];
  return validProtocols.includes(protocol.toLowerCase());
}

/**
 * Pagination parameters validation
 */
export function validatePagination(req: Request, res: Response, next: NextFunction): void {
  const page = parseInt(req.query.page as string, 10) || 1;
  const pageSize = parseInt(req.query.pageSize as string, 10) || 20;

  if (page < 1) {
    next(validationError('Page number must be >= 1'));
    return;
  }

  if (pageSize < 1 || pageSize > 100) {
    next(validationError('Page size must be between 1 and 100'));
    return;
  }

  req.query.page = page.toString();
  req.query.pageSize = pageSize.toString();

  next();
}

/**
 * UUID parameter validation
 */
export function validateUuidParam(paramName: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const uuid = req.params[paramName];

    if (!uuid || !isValidUuid(uuid)) {
      next(validationError(`Invalid ${paramName} format`));
      return;
    }

    next();
  };
}

/**
 * Simple request validation based on schema
 * Alternative interface for validation
 */
export function validateRequest(schema: {
  body?: Record<string, any>;
  query?: Record<string, any>;
  params?: Record<string, any>;
}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const errors: Array<{ field: string; message: string }> = [];

    // Validate body
    if (schema.body) {
      for (const [field, rules] of Object.entries(schema.body)) {
        const value = req.body[field];

        if (rules.required && (value === undefined || value === null || value === '')) {
          errors.push({ field, message: `${field} is required` });
          continue;
        }

        if (value !== undefined && value !== null) {
          if (rules.type === 'string' && typeof value !== 'string') {
            errors.push({ field, message: `${field} must be a string` });
          }
          if (rules.type === 'number' && typeof value !== 'number') {
            errors.push({ field, message: `${field} must be a number` });
          }
          if (rules.type === 'boolean' && typeof value !== 'boolean') {
            errors.push({ field, message: `${field} must be a boolean` });
          }
          if (rules.minLength && typeof value === 'string' && value.length < rules.minLength) {
            errors.push({ field, message: `${field} must be at least ${rules.minLength} characters` });
          }
          if (rules.maxLength && typeof value === 'string' && value.length > rules.maxLength) {
            errors.push({ field, message: `${field} must be at most ${rules.maxLength} characters` });
          }
        }
      }
    }

    if (errors.length > 0) {
      next(validationError('Validation failed', { errors }));
      return;
    }

    next();
  };
}
