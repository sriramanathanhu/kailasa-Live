import prisma from '../config/database';
import { notFoundError, conflictError, validationError } from '../middleware/errorHandler';
import { ApplicationStatus, EntityType, AuditAction, StreamStatus } from '../shared/types';
import { createAuditLog } from './auditService';
import { triggerAutoSyncBackground, isAutoSyncEnabled } from './nimbleAutoSync';
import logger from '../utils/logger';

/**
 * Application Service
 * Handles application CRUD operations and business logic
 */

export interface ApplicationCreateInput {
  serverId: string;
  name: string;
  description?: string;
  createdBy: string;
}

export interface ApplicationUpdateInput {
  name?: string;
  description?: string;
  status?: ApplicationStatus;
}

export interface Application {
  id: string;
  serverId: string;
  name: string;
  description: string | null;
  status: ApplicationStatus;
  createdAt: string;
  updatedAt: string;
}

/**
 * List all applications for a server
 */
export async function listApplicationsByServer(serverId: string): Promise<Application[]> {
  const applications = await prisma.application.findMany({
    where: { serverId },
    orderBy: { createdAt: 'desc' },
  });

  return applications.map(app => ({
    id: app.id,
    serverId: app.serverId,
    name: app.name,
    description: app.description,
    status: app.status as ApplicationStatus,
    createdAt: app.createdAt.toISOString(),
    updatedAt: app.updatedAt.toISOString(),
  }));
}

/**
 * Get application by ID
 */
export async function getApplicationById(applicationId: string): Promise<Application> {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
  });

  if (!application) {
    throw notFoundError('Application not found');
  }

  return {
    id: application.id,
    serverId: application.serverId,
    name: application.name,
    description: application.description,
    status: application.status as ApplicationStatus,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

/**
 * Create new application
 */
export async function createApplication(
  data: ApplicationCreateInput,
  request: { ip?: string; userAgent?: string }
): Promise<Application> {
  // Verify server exists
  const server = await prisma.server.findUnique({
    where: { id: data.serverId },
  });

  if (!server) {
    throw notFoundError('Server not found');
  }

  // Check for duplicate application name on this server
  const existing = await prisma.application.findFirst({
    where: {
      serverId: data.serverId,
      name: data.name,
    },
  });

  if (existing) {
    throw conflictError('Application with this name already exists on this server');
  }

  // Create application
  const application = await prisma.application.create({
    data: {
      serverId: data.serverId,
      name: data.name,
      description: data.description || null,
      status: 'INACTIVE',
    },
  });

  // Audit log
  await createAuditLog({
    userId: data.createdBy,
    entityType: EntityType.APPLICATION,
    entityId: application.id,
    action: AuditAction.CREATE,
    changesAfter: {
      name: application.name,
      serverId: application.serverId,
      status: application.status,
    },
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Application created', {
    applicationId: application.id,
    name: application.name,
    serverId: data.serverId,
    createdBy: data.createdBy,
  });

  // Trigger auto-sync to Nimble
  if (isAutoSyncEnabled(data.serverId)) {
    triggerAutoSyncBackground(data.serverId, `Application created: ${application.name}`);
  }

  return {
    id: application.id,
    serverId: application.serverId,
    name: application.name,
    description: application.description,
    status: application.status as ApplicationStatus,
    createdAt: application.createdAt.toISOString(),
    updatedAt: application.updatedAt.toISOString(),
  };
}

/**
 * Update application
 */
export async function updateApplication(
  applicationId: string,
  data: ApplicationUpdateInput,
  userId: string,
  request: { ip?: string; userAgent?: string }
): Promise<Application> {
  // Get current state
  const current = await prisma.application.findUnique({
    where: { id: applicationId },
  });

  if (!current) {
    throw notFoundError('Application not found');
  }

  // Check for name conflict if name is being changed
  if (data.name && data.name !== current.name) {
    const existing = await prisma.application.findFirst({
      where: {
        serverId: current.serverId,
        name: data.name,
        id: { not: applicationId },
      },
    });

    if (existing) {
      throw conflictError('Application with this name already exists on this server');
    }
  }

  // Update application
  const updated = await prisma.application.update({
    where: { id: applicationId },
    data: {
      name: data.name,
      description: data.description,
      status: data.status,
      updatedAt: new Date(),
    },
  });

  // Audit log
  await createAuditLog({
    userId,
    entityType: EntityType.APPLICATION,
    entityId: applicationId,
    action: AuditAction.UPDATE,
    changesBefore: {
      name: current.name,
      description: current.description,
      status: current.status,
    },
    changesAfter: {
      name: updated.name,
      description: updated.description,
      status: updated.status,
    },
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Application updated', {
    applicationId,
    userId,
    changes: data,
  });

  // Trigger auto-sync to Nimble
  if (isAutoSyncEnabled(updated.serverId)) {
    triggerAutoSyncBackground(updated.serverId, `Application updated: ${updated.name}`);
  }

  return {
    id: updated.id,
    serverId: updated.serverId,
    name: updated.name,
    description: updated.description,
    status: updated.status as ApplicationStatus,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
  };
}

/**
 * Delete application
 */
export async function deleteApplication(
  applicationId: string,
  userId: string,
  request: { ip?: string; userAgent?: string }
): Promise<void> {
  // Check if application exists
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    include: {
      streams: true,
    },
  });

  if (!application) {
    throw notFoundError('Application not found');
  }

  // Check for active streams
  const activeStreams = application.streams.filter(s => s.status === StreamStatus.ACTIVE);
  if (activeStreams.length > 0) {
    throw validationError(
      `Cannot delete application with ${activeStreams.length} active stream(s). Please terminate streams first.`
    );
  }

  // Store data for audit log before deletion
  const appData = {
    name: application.name,
    serverId: application.serverId,
    status: application.status,
  };

  // Delete application (cascades to streams and routes)
  await prisma.application.delete({
    where: { id: applicationId },
  });

  // Audit log
  await createAuditLog({
    userId,
    entityType: EntityType.APPLICATION,
    entityId: applicationId,
    action: AuditAction.DELETE,
    changesBefore: appData,
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Application deleted', {
    applicationId,
    userId,
  });

  // Trigger auto-sync to Nimble
  if (isAutoSyncEnabled(appData.serverId)) {
    triggerAutoSyncBackground(appData.serverId, `Application deleted: ${appData.name}`);
  }
}

/**
 * Get application statistics
 */
export async function getApplicationStats(serverId?: string) {
  const where = serverId ? { serverId } : {};

  const [total, byStatus] = await Promise.all([
    prisma.application.count({ where }),
    prisma.application.groupBy({
      by: ['status'],
      where,
      _count: true,
    }),
  ]);

  const statusCounts = byStatus.reduce((acc, item) => {
    acc[item.status] = item._count;
    return acc;
  }, {} as Record<string, number>);

  return {
    total,
    active: statusCounts.ACTIVE || 0,
    inactive: statusCounts.INACTIVE || 0,
    error: statusCounts.ERROR || 0,
  };
}
