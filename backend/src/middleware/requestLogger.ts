import { Request, Response, NextFunction } from 'express';
import { logHttpRequest } from '../utils/logger';

/**
 * Request Logging Middleware
 * Logs all HTTP requests with timing and status information
 */

/**
 * Generate unique request ID
 */
function generateRequestId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Log HTTP requests with timing
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  // Generate request ID for tracking
  const requestId = generateRequestId();
  req.headers['x-request-id'] = requestId;

  // Record start time
  const startTime = Date.now();

  // Log request received
  logHttpRequest({
    method: req.method,
    url: req.url,
    ip: req.ip || 'unknown',
  });

  // Capture original res.json to log response
  const originalJson = res.json.bind(res);
  res.json = function (body: unknown) {
    const duration = Date.now() - startTime;

    // Log response
    logHttpRequest({
      method: req.method,
      url: req.url,
      ip: req.ip || 'unknown',
      statusCode: res.statusCode,
    });

    // Add response headers
    res.setHeader('X-Request-Id', requestId);
    res.setHeader('X-Response-Time', `${duration}ms`);

    return originalJson(body);
  };

  next();
}

/**
 * CORS middleware
 */
export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',') || ['http://localhost:5173'];

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }

  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Request-Id'
  );
  res.setHeader('Access-Control-Expose-Headers', 'X-Request-Id, X-Response-Time');
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}

/**
 * Security headers middleware
 */
export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  // Prevent clickjacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Prevent MIME sniffing
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // XSS Protection
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Referrer Policy
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Content Security Policy (basic)
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';"
  );

  next();
}

/**
 * Request size limit middleware
 */
export function requestSizeLimit(maxSizeBytes: number = 10 * 1024 * 1024) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const contentLength = parseInt(req.headers['content-length'] || '0', 10);

    if (contentLength > maxSizeBytes) {
      res.status(413).json({
        success: false,
        error: {
          message: 'Request entity too large',
          code: 'PAYLOAD_TOO_LARGE',
          details: {
            maxSize: maxSizeBytes,
            receivedSize: contentLength,
          },
        },
      });
      return;
    }

    next();
  };
}
