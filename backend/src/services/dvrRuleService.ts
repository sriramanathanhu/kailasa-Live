import prisma from '../config/database';
import { notFoundError, validationError } from '../middleware/errorHandler';
import logger from '../utils/logger';

/**
 * DVR Rule Service
 * Handles digital video recording rule management
 */

interface DVRRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  stream_name: string;
  storage_path: string;
  retention_hours: number;
  segment_duration: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface DVRRuleInput {
  application_id: string;
  name: string;
  stream_name: string;
  storage_path: string;
  retention_hours?: number;
  segment_duration?: number;
  enabled?: boolean;
}

/**
 * Transform database DVR rule to API response
 */
function transformDVRRule(rule: any): DVRRule {
  return {
    id: rule.id,
    server_id: rule.serverId,
    application_id: rule.applicationId,
    name: rule.name,
    stream_name: rule.streamName,
    storage_path: rule.storagePath,
    retention_hours: rule.retentionHours,
    segment_duration: rule.segmentDuration,
    enabled: rule.enabled,
    created_at: rule.createdAt.toISOString(),
    updated_at: rule.updatedAt.toISOString(),
  };
}

/**
 * List DVR rules for a server with optional application filter
 */
export async function listDVRRules(
  serverId: string,
  applicationId?: string
): Promise<DVRRule[]> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    const where: any = { serverId };
    if (applicationId) {
      where.applicationId = applicationId;
    }

    const rules = await prisma.dVRRule.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return rules.map(transformDVRRule);
  } catch (error) {
    logger.error('Error listing DVR rules:', error);
    throw error;
  }
}

/**
 * Get DVR rule by ID
 */
export async function getDVRRule(id: string): Promise<DVRRule> {
  try {
    const rule = await prisma.dVRRule.findUnique({
      where: { id },
    });

    if (!rule) {
      throw notFoundError(`DVR rule with ID ${id} not found`);
    }

    return transformDVRRule(rule);
  } catch (error) {
    logger.error('Error fetching DVR rule:', error);
    throw error;
  }
}

/**
 * Create new DVR rule
 */
export async function createDVRRule(
  serverId: string,
  data: DVRRuleInput
): Promise<DVRRule> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    // Verify application exists
    const application = await prisma.application.findUnique({
      where: { id: data.application_id },
    });

    if (!application) {
      throw notFoundError(`Application with ID ${data.application_id} not found`);
    }

    // Validate retention hours (1 hour to 1 year)
    if (data.retention_hours && (data.retention_hours < 1 || data.retention_hours > 8760)) {
      throw validationError('Retention hours must be between 1 and 8760 (1 year)');
    }

    // Validate segment duration (1 minute to 1 day)
    if (data.segment_duration && (data.segment_duration < 60 || data.segment_duration > 86400)) {
      throw validationError('Segment duration must be between 60 and 86400 seconds (1 minute to 1 day)');
    }

    const rule = await prisma.dVRRule.create({
      data: {
        serverId,
        applicationId: data.application_id,
        name: data.name,
        streamName: data.stream_name,
        storagePath: data.storage_path,
        retentionHours: data.retention_hours ?? 168, // Default 7 days
        segmentDuration: data.segment_duration ?? 3600, // Default 1 hour
        enabled: data.enabled ?? true,
      },
    });

    logger.info(`DVR rule created: ${rule.id} for server ${serverId}`);
    return transformDVRRule(rule);
  } catch (error) {
    logger.error('Error creating DVR rule:', error);
    throw error;
  }
}

/**
 * Update DVR rule
 */
export async function updateDVRRule(
  id: string,
  data: Partial<Omit<DVRRuleInput, 'application_id'>>
): Promise<DVRRule> {
  try {
    // Check if rule exists
    const existing = await prisma.dVRRule.findUnique({
      where: { id },
    });

    if (!existing) {
      throw notFoundError(`DVR rule with ID ${id} not found`);
    }

    // Validate retention hours if provided
    if (data.retention_hours && (data.retention_hours < 1 || data.retention_hours > 8760)) {
      throw validationError('Retention hours must be between 1 and 8760 (1 year)');
    }

    // Validate segment duration if provided
    if (data.segment_duration && (data.segment_duration < 60 || data.segment_duration > 86400)) {
      throw validationError('Segment duration must be between 60 and 86400 seconds (1 minute to 1 day)');
    }

    const rule = await prisma.dVRRule.update({
      where: { id },
      data: {
        name: data.name,
        streamName: data.stream_name,
        storagePath: data.storage_path,
        retentionHours: data.retention_hours,
        segmentDuration: data.segment_duration,
        enabled: data.enabled,
      },
    });

    logger.info(`DVR rule updated: ${id}`);
    return transformDVRRule(rule);
  } catch (error) {
    logger.error('Error updating DVR rule:', error);
    throw error;
  }
}

/**
 * Delete DVR rule
 */
export async function deleteDVRRule(id: string): Promise<void> {
  try {
    await prisma.dVRRule.delete({
      where: { id },
    });

    logger.info(`DVR rule deleted: ${id}`);
  } catch (error) {
    if ((error as any).code === 'P2025') {
      throw notFoundError(`DVR rule with ID ${id} not found`);
    }
    logger.error('Error deleting DVR rule:', error);
    throw error;
  }
}
