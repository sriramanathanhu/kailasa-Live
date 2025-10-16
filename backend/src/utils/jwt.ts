import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/environment';
import logger from './logger';

/**
 * JWT Token Utilities
 * Generate and verify JWT tokens for authentication
 */

export interface TokenPayload {
  userId: string;
  username: string;
  role: string;
  iat?: number;
  exp?: number;
}

/**
 * Generate JWT token for authenticated user
 */
export function generateToken(payload: Omit<TokenPayload, 'iat' | 'exp'>): string {
  try {
    const options: SignOptions = {
      expiresIn: env.JWT_EXPIRES_IN as any,
      issuer: 'kailasa-live',
      audience: 'kailasa-live-api',
    };
    const token = jwt.sign(payload, env.JWT_SECRET, options);

    return token;
  } catch (error) {
    logger.error('Failed to generate JWT token', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    throw new Error('Token generation failed');
  }
}

/**
 * Verify JWT token and return payload
 */
export function verifyToken(token: string): TokenPayload {
  try {
    const payload = jwt.verify(token, env.JWT_SECRET, {
      issuer: 'kailasa-live',
      audience: 'kailasa-live-api',
    }) as TokenPayload;

    return payload;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token has expired');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    } else {
      logger.error('Token verification failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new Error('Token verification failed');
    }
  }
}

/**
 * Decode JWT token without verification (for debugging)
 */
export function decodeToken(token: string): TokenPayload | null {
  try {
    return jwt.decode(token) as TokenPayload;
  } catch (error) {
    logger.error('Token decoding failed', {
      error: error instanceof Error ? error.message : 'Unknown error',
    });
    return null;
  }
}

/**
 * Extract token from Authorization header
 */
export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) {
    return null;
  }

  const parts = authHeader.split(' ');

  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }

  return parts[1];
}

/**
 * Check if token is expired without full verification
 */
export function isTokenExpired(token: string): boolean {
  try {
    const decoded = jwt.decode(token) as TokenPayload;

    if (!decoded || !decoded.exp) {
      return true;
    }

    const currentTime = Math.floor(Date.now() / 1000);
    return decoded.exp < currentTime;
  } catch {
    return true;
  }
}

/**
 * Refresh token (generate new token with same payload)
 */
export function refreshToken(oldToken: string): string {
  const payload = verifyToken(oldToken);

  // Generate new token with fresh expiration
  return generateToken({
    userId: payload.userId,
    username: payload.username,
    role: payload.role,
  });
}
