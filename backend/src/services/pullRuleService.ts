import prisma from '../config/database';
import { notFoundError, validationError } from '../middleware/errorHandler';
import logger from '../utils/logger';

/**
 * Pull Rule Service
 * Handles stream ingestion rule management
 */

interface PullRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_url: string;
  protocols: string[];
  priority: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface PullRuleInput {
  application_id: string;
  name: string;
  source_url: string;
  protocols?: string[];
  priority?: number;
  enabled?: boolean;
}

/**
 * Transform database pull rule to API response
 */
function transformPullRule(rule: any): PullRule {
  return {
    id: rule.id,
    server_id: rule.serverId,
    application_id: rule.applicationId,
    name: rule.name,
    source_url: rule.sourceUrl,
    protocols: rule.protocols,
    priority: rule.priority,
    enabled: rule.enabled,
    created_at: rule.createdAt.toISOString(),
    updated_at: rule.updatedAt.toISOString(),
  };
}

/**
 * Validate source URL format
 */
function validateSourceUrl(url: string): boolean {
  const urlPattern = /^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/;
  return urlPattern.test(url);
}

/**
 * List pull rules for a server with optional application filter
 */
export async function listPullRules(
  serverId: string,
  applicationId?: string
): Promise<PullRule[]> {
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

    const rules = await prisma.pullRule.findMany({
      where,
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });

    return rules.map(transformPullRule);
  } catch (error) {
    logger.error('Error listing pull rules:', error);
    throw error;
  }
}

/**
 * Get pull rule by ID
 */
export async function getPullRule(id: string): Promise<PullRule> {
  try {
    const rule = await prisma.pullRule.findUnique({
      where: { id },
    });

    if (!rule) {
      throw notFoundError(`Pull rule with ID ${id} not found`);
    }

    return transformPullRule(rule);
  } catch (error) {
    logger.error('Error fetching pull rule:', error);
    throw error;
  }
}

/**
 * Create new pull rule
 */
export async function createPullRule(
  serverId: string,
  data: PullRuleInput
): Promise<PullRule> {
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

    // Validate source URL
    if (!validateSourceUrl(data.source_url)) {
      throw validationError('Invalid source URL format. Must start with rtmp://, rtsp://, http://, https://, or srt://');
    }

    const rule = await prisma.pullRule.create({
      data: {
        serverId,
        applicationId: data.application_id,
        name: data.name,
        sourceUrl: data.source_url,
        protocols: data.protocols || [],
        priority: data.priority ?? 1,
        enabled: data.enabled ?? true,
      },
    });

    logger.info(`Pull rule created: ${rule.id} for server ${serverId}`);
    return transformPullRule(rule);
  } catch (error) {
    logger.error('Error creating pull rule:', error);
    throw error;
  }
}

/**
 * Update pull rule
 */
export async function updatePullRule(
  id: string,
  data: Partial<Omit<PullRuleInput, 'application_id'>>
): Promise<PullRule> {
  try {
    // Check if rule exists
    const existing = await prisma.pullRule.findUnique({
      where: { id },
    });

    if (!existing) {
      throw notFoundError(`Pull rule with ID ${id} not found`);
    }

    // Validate source URL if provided
    if (data.source_url && !validateSourceUrl(data.source_url)) {
      throw validationError('Invalid source URL format. Must start with rtmp://, rtsp://, http://, https://, or srt://');
    }

    const rule = await prisma.pullRule.update({
      where: { id },
      data: {
        name: data.name,
        sourceUrl: data.source_url,
        protocols: data.protocols,
        priority: data.priority,
        enabled: data.enabled,
      },
    });

    logger.info(`Pull rule updated: ${id}`);
    return transformPullRule(rule);
  } catch (error) {
    logger.error('Error updating pull rule:', error);
    throw error;
  }
}

/**
 * Delete pull rule
 */
export async function deletePullRule(id: string): Promise<void> {
  try {
    await prisma.pullRule.delete({
      where: { id },
    });

    logger.info(`Pull rule deleted: ${id}`);
  } catch (error) {
    if ((error as any).code === 'P2025') {
      throw notFoundError(`Pull rule with ID ${id} not found`);
    }
    logger.error('Error deleting pull rule:', error);
    throw error;
  }
}
