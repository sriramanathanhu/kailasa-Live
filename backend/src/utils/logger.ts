import winston from 'winston';
import path from 'path';
import fs from 'fs';

/**
 * Logger utility using Winston
 * Provides structured logging with different levels and transports
 */

// Ensure logs directory exists
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

// Define log colors for console output
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'blue',
};

winston.addColors(colors);

// Define log format
const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.splat(),
  winston.format.json()
);

// Console format with colors
const consoleFormat = winston.format.combine(
  winston.format.colorize({ all: true }),
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.printf((info) => {
    const { timestamp, level, message, ...meta } = info;
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} [${level}]: ${message} ${metaStr}`;
  })
);

// Define transports
const transports: winston.transport[] = [
  // Console transport
  new winston.transports.Console({
    format: consoleFormat,
  }),

  // Error log file
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    level: 'error',
    format,
  }),

  // Combined log file
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    format,
  }),
];

// Create logger instance
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format,
  transports,
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
    }),
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
    }),
  ],
});

// Suppress console logs in test environment
if (process.env.NODE_ENV === 'test') {
  logger.transports.forEach((transport) => {
    if (transport instanceof winston.transports.Console) {
      transport.silent = true;
    }
  });
}

/**
 * HTTP request logger middleware helper
 */
export function logHttpRequest(req: {
  method: string;
  url: string;
  ip: string;
  statusCode?: number;
}): void {
  logger.http(`${req.method} ${req.url}`, {
    ip: req.ip,
    statusCode: req.statusCode,
  });
}

/**
 * Security event logger
 */
export function logSecurityEvent(
  event: string,
  details: {
    userId?: string;
    ip?: string;
    action?: string;
    resource?: string;
    [key: string]: unknown;
  }
): void {
  logger.warn(`SECURITY: ${event}`, details);
}

/**
 * Audit logger for tracking important actions
 */
export function logAudit(
  action: string,
  details: {
    userId: string;
    entityType: string;
    entityId: string;
    [key: string]: unknown;
  }
): void {
  logger.info(`AUDIT: ${action}`, details);
}

/**
 * Database operation logger
 */
export function logDatabaseOperation(
  operation: string,
  model: string,
  duration?: number
): void {
  logger.debug(`DB: ${operation} on ${model}`, { duration });
}

/**
 * External API call logger
 */
export function logExternalApiCall(
  service: string,
  endpoint: string,
  method: string,
  statusCode?: number,
  duration?: number
): void {
  logger.debug(`API: ${method} ${service}${endpoint}`, {
    statusCode,
    duration,
  });
}

export default logger;
