import express, { Application, Request, Response } from 'express';
import { env } from './config/environment';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import {
  requestLogger,
  corsMiddleware,
  securityHeaders,
  requestSizeLimit,
} from './middleware/requestLogger';
import authRoutes from './routes/authRoutes';
import serverRoutes from './routes/serverRoutes';
import applicationRoutes from './routes/applicationRoutes';
import streamRoutes from './routes/streamRoutes';
import nimbleRoutes from './routes/nimbleRoutes';

/**
 * Express Application Setup
 * Configure middleware and routes
 */

export function createApp(): Application {
  const app = express();

  // Trust proxy (for deployment behind reverse proxy)
  app.set('trust proxy', true);

  // Body parsers
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Security middleware
  app.use(securityHeaders);
  app.use(requestSizeLimit());

  // CORS (using custom middleware for more control)
  app.use(corsMiddleware);

  // Alternative: Use cors package directly
  // app.use(cors({
  //   origin: env.CORS_ORIGIN.split(','),
  //   credentials: true,
  // }));

  // Request logging
  app.use(requestLogger);

  // Health check endpoint (no authentication required)
  app.get('/health', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        environment: env.NODE_ENV,
      },
    });
  });

  // API version endpoint
  app.get('/version', (_req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        version: '1.0.0',
        apiVersion: 'v1',
      },
    });
  });

  // Mount API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/servers', serverRoutes);
  app.use('/api/applications', applicationRoutes);
  app.use('/api/streams', streamRoutes);
  app.use('/api/nimble', nimbleRoutes);

  // 404 handler (must be after all routes)
  app.use(notFoundHandler);

  // Error handler (must be last)
  app.use(errorHandler);

  return app;
}

export default createApp;
