import prisma from '../config/database';
import { notFoundError, conflictError, validationError } from '../middleware/errorHandler';
import { StreamType, StreamStatus, EntityType, AuditAction } from '../shared/types';
import { createAuditLog } from './auditService';
import { triggerAutoSyncBackground, isAutoSyncEnabled } from './nimbleAutoSync';
import logger from '../utils/logger';

/**
 * Stream Service
 * Handles stream CRUD operations and business logic
 */

export interface StreamCreateInput {
  applicationId: string;
  name: string;
  type: StreamType;
}

export interface StreamUpdateInput {
  name?: string;
  status?: StreamStatus;
}

interface RequestContext {
  ip?: string;
  userAgent?: string;
}

/**
 * List streams by application
 */
export async function listStreamsByApplication(applicationId: string) {
  logger.info('Listing streams for application', { applicationId });

  const streams = await prisma.stream.findMany({
    where: { applicationId },
    include: {
      application: {
        select: {
          id: true,
          name: true,
          serverId: true,
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return streams.map((stream) => ({
    id: stream.id,
    applicationId: stream.applicationId,
    name: stream.name,
    type: stream.type,
    status: stream.status,
    createdAt: stream.createdAt.toISOString(),
    updatedAt: stream.updatedAt.toISOString(),
    application: stream.application,
  }));
}

/**
 * Get stream by ID with details
 */
export async function getStreamById(streamId: string) {
  logger.info('Getting stream by ID', { streamId });

  const stream = await prisma.stream.findUnique({
    where: { id: streamId },
    include: {
      application: {
        select: {
          id: true,
          name: true,
          serverId: true,
        },
      },
      ingestConfiguration: true,
      publishingCredentials: {
        select: {
          id: true,
          streamId: true,
          createdAt: true,
          updatedAt: true,
          // password excluded for security
        },
      },
      routes: true,
    },
  });

  if (!stream) {
    throw notFoundError('Stream not found');
  }

  return {
    id: stream.id,
    applicationId: stream.applicationId,
    name: stream.name,
    type: stream.type,
    status: stream.status,
    createdAt: stream.createdAt.toISOString(),
    updatedAt: stream.updatedAt.toISOString(),
    application: stream.application,
    ingestConfiguration: stream.ingestConfiguration,
    publishingCredentials: stream.publishingCredentials,
    routes: stream.routes,
  };
}

/**
 * Create new stream
 */
export async function createStream(
  data: StreamCreateInput,
  userId: string,
  request: RequestContext
) {
  logger.info('Creating stream', { data, userId });

  // Check if application exists
  const application = await prisma.application.findUnique({
    where: { id: data.applicationId },
  });

  if (!application) {
    throw notFoundError('Application not found');
  }

  // Check for duplicate stream name within application
  const existingStream = await prisma.stream.findUnique({
    where: {
      applicationId_name: {
        applicationId: data.applicationId,
        name: data.name,
      },
    },
  });

  if (existingStream) {
    throw conflictError(
      `Stream with name "${data.name}" already exists in this application`
    );
  }

  // Create stream
  const stream = await prisma.stream.create({
    data: {
      applicationId: data.applicationId,
      name: data.name,
      type: data.type,
      status: StreamStatus.INACTIVE,
    },
    include: {
      application: {
        select: {
          id: true,
          name: true,
          serverId: true,
        },
      },
    },
  });

  // Create audit log
  await createAuditLog({
    userId,
    entityType: EntityType.STREAM,
    entityId: stream.id,
    action: AuditAction.CREATE,
    changesBefore: undefined,
    changesAfter: {
      applicationId: stream.applicationId,
      name: stream.name,
      type: stream.type,
      status: stream.status,
    },
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Stream created successfully', { streamId: stream.id });

  // Trigger auto-sync to Nimble
  const serverId = stream.application.serverId;
  if (isAutoSyncEnabled(serverId)) {
    triggerAutoSyncBackground(serverId, `Stream created: ${stream.name}`);
  }

  return {
    id: stream.id,
    applicationId: stream.applicationId,
    name: stream.name,
    type: stream.type,
    status: stream.status,
    createdAt: stream.createdAt.toISOString(),
    updatedAt: stream.updatedAt.toISOString(),
    application: stream.application,
  };
}

/**
 * Update stream
 */
export async function updateStream(
  streamId: string,
  data: StreamUpdateInput,
  userId: string,
  request: RequestContext
) {
  logger.info('Updating stream', { streamId, data, userId });

  // Get existing stream
  const existingStream = await prisma.stream.findUnique({
    where: { id: streamId },
  });

  if (!existingStream) {
    throw notFoundError('Stream not found');
  }

  // Check for name conflict if name is being updated
  if (data.name && data.name !== existingStream.name) {
    const conflictingStream = await prisma.stream.findUnique({
      where: {
        applicationId_name: {
          applicationId: existingStream.applicationId,
          name: data.name,
        },
      },
    });

    if (conflictingStream) {
      throw conflictError(
        `Stream with name "${data.name}" already exists in this application`
      );
    }
  }

  // Update stream
  const updatedStream = await prisma.stream.update({
    where: { id: streamId },
    data: {
      name: data.name,
      status: data.status,
    },
    include: {
      application: {
        select: {
          id: true,
          name: true,
          serverId: true,
        },
      },
    },
  });

  // Create audit log
  await createAuditLog({
    userId,
    entityType: EntityType.STREAM,
    entityId: streamId,
    action: AuditAction.UPDATE,
    changesBefore: {
      name: existingStream.name,
      status: existingStream.status,
    },
    changesAfter: {
      name: updatedStream.name,
      status: updatedStream.status,
    },
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Stream updated successfully', { streamId });

  // Trigger auto-sync to Nimble
  const serverId = updatedStream.application.serverId;
  if (isAutoSyncEnabled(serverId)) {
    triggerAutoSyncBackground(serverId, `Stream updated: ${updatedStream.name}`);
  }

  return {
    id: updatedStream.id,
    applicationId: updatedStream.applicationId,
    name: updatedStream.name,
    type: updatedStream.type,
    status: updatedStream.status,
    createdAt: updatedStream.createdAt.toISOString(),
    updatedAt: updatedStream.updatedAt.toISOString(),
    application: updatedStream.application,
  };
}

/**
 * Delete stream
 */
export async function deleteStream(
  streamId: string,
  userId: string,
  request: RequestContext
) {
  logger.info('Deleting stream', { streamId, userId });

  // Get stream with relations to check
  const stream = await prisma.stream.findUnique({
    where: { id: streamId },
    include: {
      routes: true,
      ingestConfiguration: true,
      publishingCredentials: true,
      application: true,
    },
  });

  if (!stream) {
    throw notFoundError('Stream not found');
  }

  // Check if stream is active
  if (stream.status === StreamStatus.ACTIVE) {
    throw validationError(
      'Cannot delete active stream. Please set status to INACTIVE first.'
    );
  }

  // Delete stream (cascade will delete related records)
  await prisma.stream.delete({
    where: { id: streamId },
  });

  // Create audit log
  await createAuditLog({
    userId,
    entityType: EntityType.STREAM,
    entityId: streamId,
    action: AuditAction.DELETE,
    changesBefore: {
      applicationId: stream.applicationId,
      name: stream.name,
      type: stream.type,
      status: stream.status,
    },
    changesAfter: undefined,
    ipAddress: request.ip,
    userAgent: request.userAgent,
  });

  logger.info('Stream deleted successfully', { streamId });

  // Trigger auto-sync to Nimble
  const serverId = stream.application.serverId;
  if (isAutoSyncEnabled(serverId)) {
    triggerAutoSyncBackground(serverId, `Stream deleted: ${stream.name}`);
  }
}

/**
 * Get stream statistics
 */
export async function getStreamStats(applicationId?: string) {
  logger.info('Getting stream statistics', { applicationId });

  const where = applicationId ? { applicationId } : {};

  const [total, byStatus, byType] = await Promise.all([
    prisma.stream.count({ where }),
    prisma.stream.groupBy({
      by: ['status'],
      where,
      _count: true,
    }),
    prisma.stream.groupBy({
      by: ['type'],
      where,
      _count: true,
    }),
  ]);

  return {
    total,
    byStatus: byStatus.reduce(
      (acc, item) => {
        acc[item.status] = item._count;
        return acc;
      },
      {} as Record<string, number>
    ),
    byType: byType.reduce(
      (acc, item) => {
        acc[item.type] = item._count;
        return acc;
      },
      {} as Record<string, number>
    ),
  };
}
