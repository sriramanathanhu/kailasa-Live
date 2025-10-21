import prisma from '../config/database';
import { notFoundError, validationError } from '../middleware/errorHandler';
import logger from '../utils/logger';

/**
 * Interface Service
 * Handles network interface management for servers
 */

interface NetworkInterface {
  id: string;
  server_id: string;
  name: string;
  description?: string | null;
  type: 'NETWORK' | 'MANAGEMENT' | 'STORAGE';
  ip_address: string;
  port: number;
  protocol: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

interface InterfaceInput {
  name: string;
  description?: string | null;
  type: 'NETWORK' | 'MANAGEMENT' | 'STORAGE';
  ip_address: string;
  port: number;
  protocol: string;
  enabled?: boolean;
}

/**
 * Transform database interface to API response
 */
function transformInterface(iface: any): NetworkInterface {
  return {
    id: iface.id,
    server_id: iface.serverId,
    name: iface.name,
    description: iface.description,
    type: iface.type,
    ip_address: iface.ipAddress,
    port: iface.port,
    protocol: iface.protocol,
    enabled: iface.enabled,
    created_at: iface.createdAt.toISOString(),
    updated_at: iface.updatedAt.toISOString(),
  };
}

/**
 * Validate IP address format
 */
function validateIpAddress(ip: string): boolean {
  // IPv4 regex
  const ipv4Pattern = /^((25[0-5]|(2[0-4]|1\d|[1-9]|)\d)\.?\b){4}$/;
  // IPv6 regex
  const ipv6Pattern = /^([0-9a-fA-F]{1,4}:){7}[0-9a-fA-F]{1,4}$/;

  return ipv4Pattern.test(ip) || ipv6Pattern.test(ip);
}

/**
 * List all interfaces for a server
 */
export async function listInterfaces(serverId: string): Promise<NetworkInterface[]> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    const interfaces = await prisma.interface.findMany({
      where: { serverId },
      orderBy: { createdAt: 'desc' },
    });

    return interfaces.map(transformInterface);
  } catch (error) {
    logger.error('Error listing interfaces:', error);
    throw error;
  }
}

/**
 * Get interface by ID
 */
export async function getInterface(id: string): Promise<NetworkInterface> {
  try {
    const iface = await prisma.interface.findUnique({
      where: { id },
    });

    if (!iface) {
      throw notFoundError(`Interface with ID ${id} not found`);
    }

    return transformInterface(iface);
  } catch (error) {
    logger.error('Error fetching interface:', error);
    throw error;
  }
}

/**
 * Create new interface
 */
export async function createInterface(
  serverId: string,
  data: InterfaceInput
): Promise<NetworkInterface> {
  try {
    // Verify server exists
    const server = await prisma.server.findUnique({
      where: { id: serverId },
    });

    if (!server) {
      throw notFoundError(`Server with ID ${serverId} not found`);
    }

    // Validate IP address
    if (!validateIpAddress(data.ip_address)) {
      throw validationError('Invalid IP address format');
    }

    const iface = await prisma.interface.create({
      data: {
        serverId,
        name: data.name,
        description: data.description,
        type: data.type,
        ipAddress: data.ip_address,
        port: data.port,
        protocol: data.protocol,
        enabled: data.enabled ?? true,
      },
    });

    logger.info(`Interface created: ${iface.id} for server ${serverId}`);
    return transformInterface(iface);
  } catch (error) {
    logger.error('Error creating interface:', error);
    throw error;
  }
}

/**
 * Update interface
 */
export async function updateInterface(
  id: string,
  data: Partial<InterfaceInput>
): Promise<NetworkInterface> {
  try {
    // Check if interface exists
    const existing = await prisma.interface.findUnique({
      where: { id },
    });

    if (!existing) {
      throw notFoundError(`Interface with ID ${id} not found`);
    }

    // Validate IP address if provided
    if (data.ip_address && !validateIpAddress(data.ip_address)) {
      throw validationError('Invalid IP address format');
    }

    const iface = await prisma.interface.update({
      where: { id },
      data: {
        name: data.name,
        description: data.description,
        type: data.type,
        ipAddress: data.ip_address,
        port: data.port,
        protocol: data.protocol,
        enabled: data.enabled,
      },
    });

    logger.info(`Interface updated: ${id}`);
    return transformInterface(iface);
  } catch (error) {
    logger.error('Error updating interface:', error);
    throw error;
  }
}

/**
 * Delete interface
 */
export async function deleteInterface(id: string): Promise<void> {
  try {
    await prisma.interface.delete({
      where: { id },
    });

    logger.info(`Interface deleted: ${id}`);
  } catch (error) {
    if ((error as any).code === 'P2025') {
      throw notFoundError(`Interface with ID ${id} not found`);
    }
    logger.error('Error deleting interface:', error);
    throw error;
  }
}
