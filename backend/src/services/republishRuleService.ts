import prisma from '../config/database';
import { notFoundError, validationError } from '../middleware/errorHandler';
import logger from '../utils/logger';

/**
 * Republish Rule Service
 * Handles stream republishing rule management
 */

interface RepublishRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_stream: string;
  destination_url: string;
  protocol: 'RTMP' | 'RTSP' | 'SRT' | 'HLS' | 'MPEG-DASH';
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface RepublishRuleInput {
  application_id: string;
  name: string;
  source_stream: string;
  destination_url: string;
  protocol: 'RTMP' | 'RTSP' | 'SRT' | 'HLS' | 'MPEG-DASH';
  enabled?: boolean;
}

/**
 * Transform database republish rule to API response
 */
function transformRepublishRule(rule: any): RepublishRule {
  return {
    id: rule.id,
    server_id: rule.serverId,
    application_id: rule.applicationId,
    name: rule.name,
    source_stream: rule.sourceStream,
    destination_url: rule.destinationUrl,
    protocol: rule.protocol,
    enabled: rule.enabled,
    created_at: rule.createdAt.toISOString(),
    updated_at: rule.updatedAt.toISOString(),
  };
}

/**
 * Validate destination URL format
 */
function validateDestinationUrl(url: string): boolean {
  const urlPattern = /^(rtmp|rtmps|rtsp|http|https|srt):\/\/.+/;
  return urlPattern.test(url);
}

/**
 * List republish rules for a server with optional application filter
 */
export async function listRepublishRules(
  serverId: string,
  applicationId?: string
): Promise<RepublishRule[]> {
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

    const rules = await prisma.republishRule.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return rules.map(transformRepublishRule);
  } catch (error) {
    logger.error('Error listing republish rules:', error);
    throw error;
  }
}

/**
 * Get republish rule by ID
 */
export async function getRepublishRule(id: string): Promise<RepublishRule> {
  try {
    const rule = await prisma.republishRule.findUnique({
      where: { id },
    });

    if (!rule) {
      throw notFoundError(`Republish rule with ID ${id} not found`);
    }

    return transformRepublishRule(rule);
  } catch (error) {
    logger.error('Error fetching republish rule:', error);
    throw error;
  }
}

/**
 * Create new republish rule
 */
export async function createRepublishRule(
  serverId: string,
  data: RepublishRuleInput
): Promise<RepublishRule> {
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

    // Validate destination URL
    if (!validateDestinationUrl(data.destination_url)) {
      throw validationError('Invalid destination URL format. Must start with rtmp://, rtsp://, http://, https://, or srt://');
    }

    const rule = await prisma.republishRule.create({
      data: {
        serverId,
        applicationId: data.application_id,
        name: data.name,
        sourceStream: data.source_stream,
        destinationUrl: data.destination_url,
        protocol: data.protocol,
        enabled: data.enabled ?? true,
      },
    });

    logger.info(`Republish rule created: ${rule.id} for server ${serverId}`);
    return transformRepublishRule(rule);
  } catch (error) {
    logger.error('Error creating republish rule:', error);
    throw error;
  }
}

/**
 * Update republish rule
 */
export async function updateRepublishRule(
  id: string,
  data: Partial<Omit<RepublishRuleInput, 'application_id'>>
): Promise<RepublishRule> {
  try {
    // Check if rule exists
    const existing = await prisma.republishRule.findUnique({
      where: { id },
    });

    if (!existing) {
      throw notFoundError(`Republish rule with ID ${id} not found`);
    }

    // Validate destination URL if provided
    if (data.destination_url && !validateDestinationUrl(data.destination_url)) {
      throw validationError('Invalid destination URL format. Must start with rtmp://, rtsp://, http://, https://, or srt://');
    }

    const rule = await prisma.republishRule.update({
      where: { id },
      data: {
        name: data.name,
        sourceStream: data.source_stream,
        destinationUrl: data.destination_url,
        protocol: data.protocol,
        enabled: data.enabled,
      },
    });

    logger.info(`Republish rule updated: ${id}`);
    return transformRepublishRule(rule);
  } catch (error) {
    logger.error('Error updating republish rule:', error);
    throw error;
  }
}

/**
 * Delete republish rule
 */
export async function deleteRepublishRule(id: string): Promise<void> {
  try {
    await prisma.republishRule.delete({
      where: { id },
    });

    logger.info(`Republish rule deleted: ${id}`);
  } catch (error) {
    if ((error as any).code === 'P2025') {
      throw notFoundError(`Republish rule with ID ${id} not found`);
    }
    logger.error('Error deleting republish rule:', error);
    throw error;
  }
}
