import prisma from '../config/database';
import { EntityType, AuditAction } from '../shared/types';
import { Prisma } from '@prisma/client';
import logger from '../utils/logger';

/**
 * Audit Logging Service
 * Records all significant actions for compliance and troubleshooting
 */

export interface AuditLogData {
  userId: string;
  entityType: EntityType;
  entityId: string;
  action: AuditAction;
  changesBefore?: Prisma.InputJsonValue;
  changesAfter?: Prisma.InputJsonValue;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Create audit log entry
 */
export async function createAuditLog(data: AuditLogData): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: data.userId,
        entityType: data.entityType,
        entityId: data.entityId,
        action: data.action,
        changesBefore: data.changesBefore,
        changesAfter: data.changesAfter,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
      },
    });

    logger.info('Audit log created', {
      userId: data.userId,
      entityType: data.entityType,
      entityId: data.entityId,
      action: data.action,
    });
  } catch (error) {
    logger.error('Failed to create audit log', {
      error: error instanceof Error ? error.message : 'Unknown error',
      data,
    });
    // Don't throw error - audit logging should not break application flow
  }
}

/**
 * Get audit logs for specific entity
 */
export async function getEntityAuditLogs(
  entityType: EntityType,
  entityId: string,
  limit: number = 50
) {
  return prisma.auditLog.findMany({
    where: {
      entityType,
      entityId,
    },
    include: {
      user: {
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
        },
      },
    },
    orderBy: {
      timestamp: 'desc',
    },
    take: limit,
  });
}

/**
 * Get audit logs for specific user
 */
export async function getUserAuditLogs(userId: string, limit: number = 50) {
  return prisma.auditLog.findMany({
    where: {
      userId,
    },
    orderBy: {
      timestamp: 'desc',
    },
    take: limit,
  });
}

/**
 * Get recent audit logs with filters
 */
export async function getRecentAuditLogs(options: {
  userId?: string;
  entityType?: EntityType;
  action?: AuditAction;
  startDate?: Date;
  endDate?: Date;
  limit?: number;
  offset?: number;
}) {
  const { userId, entityType, action, startDate, endDate, limit = 50, offset = 0 } = options;

  const where: Record<string, unknown> = {};

  if (userId) {
    where.userId = userId;
  }

  if (entityType) {
    where.entityType = entityType;
  }

  if (action) {
    where.action = action;
  }

  if (startDate || endDate) {
    where.timestamp = {};
    if (startDate) {
      (where.timestamp as Record<string, Date>).gte = startDate;
    }
    if (endDate) {
      (where.timestamp as Record<string, Date>).lte = endDate;
    }
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
          },
        },
      },
      orderBy: {
        timestamp: 'desc',
      },
      take: limit,
      skip: offset,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return {
    logs,
    total,
    page: Math.floor(offset / limit) + 1,
    pageSize: limit,
    hasMore: offset + limit < total,
  };
}

/**
 * Helper: Log server creation
 */
export async function auditServerCreate(
  userId: string,
  serverId: string,
  serverData: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.SERVER,
    entityId: serverId,
    action: AuditAction.CREATE,
    changesAfter: serverData as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log server update
 */
export async function auditServerUpdate(
  userId: string,
  serverId: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.SERVER,
    entityId: serverId,
    action: AuditAction.UPDATE,
    changesBefore: before as Prisma.InputJsonValue,
    changesAfter: after as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log server deletion
 */
export async function auditServerDelete(
  userId: string,
  serverId: string,
  serverData: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.SERVER,
    entityId: serverId,
    action: AuditAction.DELETE,
    changesBefore: serverData as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log application creation
 */
export async function auditApplicationCreate(
  userId: string,
  applicationId: string,
  applicationData: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.APPLICATION,
    entityId: applicationId,
    action: AuditAction.CREATE,
    changesAfter: applicationData as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log application update
 */
export async function auditApplicationUpdate(
  userId: string,
  applicationId: string,
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.APPLICATION,
    entityId: applicationId,
    action: AuditAction.UPDATE,
    changesBefore: before as Prisma.InputJsonValue,
    changesAfter: after as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log application deletion
 */
export async function auditApplicationDelete(
  userId: string,
  applicationId: string,
  applicationData: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.APPLICATION,
    entityId: applicationId,
    action: AuditAction.DELETE,
    changesBefore: applicationData as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log stream creation
 */
export async function auditStreamCreate(
  userId: string,
  streamId: string,
  streamData: Record<string, unknown>,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.STREAM,
    entityId: streamId,
    action: AuditAction.CREATE,
    changesAfter: streamData as Prisma.InputJsonValue,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log user login
 */
export async function auditUserLogin(
  userId: string,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.USER,
    entityId: userId,
    action: AuditAction.LOGIN,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}

/**
 * Helper: Log user logout
 */
export async function auditUserLogout(
  userId: string,
  req?: { ip?: string; headers?: { 'user-agent'?: string } }
) {
  await createAuditLog({
    userId,
    entityType: EntityType.USER,
    entityId: userId,
    action: AuditAction.LOGOUT,
    ipAddress: req?.ip,
    userAgent: req?.headers?.['user-agent'],
  });
}
