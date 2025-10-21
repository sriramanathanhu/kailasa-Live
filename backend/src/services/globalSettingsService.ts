import prisma from '../config/database';
import { encrypt, decrypt } from '../utils/encryption';
import { notFoundError, validationError } from '../middleware/errorHandler';
import logger from '../utils/logger';

/**
 * Global Settings Service
 * Handles server-wide streaming configuration management
 */

interface GlobalSettings {
  id: string;
  server_id: string;
  push_login?: string | null;
  push_password?: string | null;
  protocols: string[];
  chunk_duration: number;
  chunk_count: number;
  dash_template: string;
  dvb_subtitles: boolean;
  low_latency_hls: boolean;
  hls_part_duration?: number | null;
  applied_server_ids: string[];
  created_at: string;
  updated_at: string;
}

interface GlobalSettingsInput {
  push_login?: string | null;
  push_password?: string | null;
  protocols?: string[];
  chunk_duration?: number;
  chunk_count?: number;
  dash_template?: string;
  dvb_subtitles?: boolean;
  low_latency_hls?: boolean;
  hls_part_duration?: number | null;
  applied_server_ids?: string[];
}

/**
 * Transform database global settings to API response
 * Decrypts push_password if present
 */
function transformGlobalSettings(settings: any): GlobalSettings {
  return {
    id: settings.id,
    server_id: settings.serverId,
    push_login: settings.pushLogin,
    push_password: settings.pushPassword ? decrypt(settings.pushPassword) : null,
    protocols: settings.protocols,
    chunk_duration: settings.chunkDuration,
    chunk_count: settings.chunkCount,
    dash_template: settings.dashTemplate,
    dvb_subtitles: settings.dvbSubtitles,
    low_latency_hls: settings.lowLatencyHls,
    hls_part_duration: settings.hlsPartDuration,
    applied_server_ids: settings.appliedServerIds,
    created_at: settings.createdAt.toISOString(),
    updated_at: settings.updatedAt.toISOString(),
  };
}

/**
 * Validate chunk_duration and chunk_count ranges
 */
function validateSettings(input: GlobalSettingsInput): void {
  if (input.chunk_duration !== undefined) {
    if (input.chunk_duration < 1 || input.chunk_duration > 10) {
      throw validationError('chunk_duration must be between 1 and 10 seconds');
    }
  }

  if (input.chunk_count !== undefined) {
    if (input.chunk_count < 1 || input.chunk_count > 10) {
      throw validationError('chunk_count must be between 1 and 10');
    }
  }

  if (input.hls_part_duration !== undefined && input.hls_part_duration !== null) {
    if (input.hls_part_duration < 100 || input.hls_part_duration > 1000) {
      throw validationError('hls_part_duration must be between 100 and 1000 milliseconds');
    }
  }
}

/**
 * Get global settings for a server
 * Returns default settings if none exist
 */
export async function getGlobalSettings(serverId: string): Promise<GlobalSettings | null> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    const settings = await prisma.globalSettings.findUnique({
      where: { serverId },
    });

    if (!settings) {
      return null;
    }

    return transformGlobalSettings(settings);
  } catch (error) {
    logger.error('Error fetching global settings:', error);
    throw error;
  }
}

/**
 * Update (or create) global settings for a server
 * Encrypts push_password before storage
 */
export async function updateGlobalSettings(
  serverId: string,
  data: GlobalSettingsInput
): Promise<GlobalSettings> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    // Validate input
    validateSettings(data);

    // Prepare data for database (encrypt password if provided)
    const dbData: any = {
      pushLogin: data.push_login,
      pushPassword: data.push_password ? encrypt(data.push_password) : undefined,
      protocols: data.protocols,
      chunkDuration: data.chunk_duration,
      chunkCount: data.chunk_count,
      dashTemplate: data.dash_template,
      dvbSubtitles: data.dvb_subtitles,
      lowLatencyHls: data.low_latency_hls,
      hlsPartDuration: data.hls_part_duration,
      appliedServerIds: data.applied_server_ids,
    };

    // Remove undefined values
    Object.keys(dbData).forEach((key) => {
      if (dbData[key] === undefined) {
        delete dbData[key];
      }
    });

    // Upsert settings
    const settings = await prisma.globalSettings.upsert({
      where: { serverId },
      create: {
        serverId,
        ...dbData,
      },
      update: dbData,
    });

    logger.info(`Global settings updated for server ${serverId}`);
    return transformGlobalSettings(settings);
  } catch (error) {
    logger.error('Error updating global settings:', error);
    throw error;
  }
}

/**
 * Delete global settings for a server
 */
export async function deleteGlobalSettings(serverId: string): Promise<void> {
  try {
    await prisma.globalSettings.delete({
      where: { serverId },
    });

    logger.info(`Global settings deleted for server ${serverId}`);
  } catch (error) {
    if ((error as any).code === 'P2025') {
      throw notFoundError(`Global settings not found for server ${serverId}`);
    }
    logger.error('Error deleting global settings:', error);
    throw error;
  }
}
