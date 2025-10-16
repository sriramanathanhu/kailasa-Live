import dotenv from 'dotenv';
import path from 'path';

/**
 * Environment Configuration
 * Loads and validates environment variables
 */

// Load environment variables from .env file
dotenv.config({ path: path.join(process.cwd(), '.env') });

/**
 * Environment variable interface
 */
interface Environment {
  // Server
  NODE_ENV: string;
  PORT: number;
  HOST: string;

  // Database
  DATABASE_URL: string;

  // JWT
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;

  // Encryption
  ENCRYPTION_KEY: string;

  // CORS
  CORS_ORIGIN: string;

  // Logging
  LOG_LEVEL: string;
  LOG_FILE: string;

  // Nimble
  DEFAULT_NIMBLE_PORT: number;
  NIMBLE_API_TIMEOUT: number;
}

/**
 * Get environment variable with validation
 */
function getEnvVar(key: string, defaultValue?: string): string {
  const value = process.env[key] || defaultValue;

  if (!value) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }

  return value;
}

/**
 * Get numeric environment variable
 */
function getEnvNumber(key: string, defaultValue?: number): number {
  const value = process.env[key];

  if (!value && defaultValue === undefined) {
    throw new Error(`Environment variable ${key} is required but not set`);
  }

  const num = Number(value || defaultValue);

  if (isNaN(num)) {
    throw new Error(`Environment variable ${key} must be a valid number`);
  }

  return num;
}

/**
 * Validate environment configuration
 */
function validateEnvironment(): void {
  const errors: string[] = [];

  // Required variables
  const required = [
    'DATABASE_URL',
    'JWT_SECRET',
    'ENCRYPTION_KEY',
  ];

  for (const key of required) {
    if (!process.env[key]) {
      errors.push(`Missing required environment variable: ${key}`);
    }
  }

  // JWT Secret length validation
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  // Encryption Key length validation
  if (process.env.ENCRYPTION_KEY && process.env.ENCRYPTION_KEY.length !== 32) {
    errors.push('ENCRYPTION_KEY must be exactly 32 characters long');
  }

  // Database URL format validation
  if (process.env.DATABASE_URL && !process.env.DATABASE_URL.startsWith('postgresql://')) {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection string');
  }

  if (errors.length > 0) {
    throw new Error(`Environment validation failed:\n${errors.join('\n')}`);
  }
}

// Validate environment on module load (except in test environment)
if (process.env.NODE_ENV !== 'test') {
  validateEnvironment();
}

/**
 * Environment configuration object
 */
export const env: Environment = {
  // Server
  NODE_ENV: getEnvVar('NODE_ENV', 'development'),
  PORT: getEnvNumber('PORT', 3000),
  HOST: getEnvVar('HOST', 'localhost'),

  // Database
  DATABASE_URL: getEnvVar('DATABASE_URL'),

  // JWT
  JWT_SECRET: getEnvVar('JWT_SECRET'),
  JWT_EXPIRES_IN: getEnvVar('JWT_EXPIRES_IN', '24h'),

  // Encryption
  ENCRYPTION_KEY: getEnvVar('ENCRYPTION_KEY'),

  // CORS
  CORS_ORIGIN: getEnvVar('CORS_ORIGIN', 'http://localhost:5173'),

  // Logging
  LOG_LEVEL: getEnvVar('LOG_LEVEL', 'info'),
  LOG_FILE: getEnvVar('LOG_FILE', 'logs/app.log'),

  // Nimble
  DEFAULT_NIMBLE_PORT: getEnvNumber('DEFAULT_NIMBLE_PORT', 8082),
  NIMBLE_API_TIMEOUT: getEnvNumber('NIMBLE_API_TIMEOUT', 5000),
};

/**
 * Check if running in production
 */
export function isProduction(): boolean {
  return env.NODE_ENV === 'production';
}

/**
 * Check if running in development
 */
export function isDevelopment(): boolean {
  return env.NODE_ENV === 'development';
}

/**
 * Check if running in test
 */
export function isTest(): boolean {
  return env.NODE_ENV === 'test';
}

export default env;
