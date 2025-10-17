import axios, { AxiosInstance, AxiosError } from 'axios';
import logger from '../utils/logger';
import {
  NimbleServerStatus,
  NimbleConnectionStats,
  NimbleStreamStats,
  SSHOperationResult,
} from '../shared/types/nimble';

/**
 * Nimble Streamer HTTP API Client
 *
 * Interacts with Nimble's native HTTP API for:
 * - Server status monitoring
 * - Configuration hot-reload
 * - Active session management
 * - Real-time statistics
 *
 * API Documentation: http://nimble-streamer-ip:8082/
 */
export class NimbleHttpClient {
  private client: AxiosInstance;
  private baseUrl: string;

  constructor(host: string, port: number, apiToken?: string) {
    this.baseUrl = `http://${host}:${port}`;

    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        ...(apiToken && { 'X-API-Token': apiToken }),
      },
    });

    // Request interceptor for logging
    this.client.interceptors.request.use(
      (config) => {
        logger.debug('Nimble API Request', {
          method: config.method?.toUpperCase(),
          url: config.url,
          baseURL: config.baseURL,
        });
        return config;
      },
      (error) => {
        logger.error('Nimble API Request Error', { error: error.message });
        return Promise.reject(error);
      }
    );

    // Response interceptor for logging
    this.client.interceptors.response.use(
      (response) => {
        logger.debug('Nimble API Response', {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error: AxiosError) => {
        logger.error('Nimble API Response Error', {
          status: error.response?.status,
          message: error.message,
          url: error.config?.url,
        });
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get server status and health information
   * Endpoint: /manage/server_status
   */
  async getServerStatus(): Promise<NimbleServerStatus> {
    try {
      const response = await this.client.get<NimbleServerStatus>('/manage/server_status');
      return response.data;
    } catch (error) {
      logger.error('Failed to get Nimble server status', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      throw new Error(
        `Failed to get server status: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Reload server configuration without restart
   * Endpoint: /manage/reload
   *
   * This triggers Nimble to re-read rules.conf from disk
   * Zero-downtime operation - active streams continue
   */
  async reloadConfiguration(): Promise<SSHOperationResult> {
    try {
      const response = await this.client.post('/manage/reload');

      if (response.status === 200) {
        logger.info('Nimble configuration reloaded successfully');
        return {
          success: true,
          output: 'Configuration reloaded successfully',
        };
      } else {
        return {
          success: false,
          error: `Unexpected status code: ${response.status}`,
        };
      }
    } catch (error) {
      logger.error('Failed to reload Nimble configuration', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return {
        success: false,
        error: `Failed to reload configuration: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Get active RTMP connections statistics
   * Endpoint: /manage/rtmp_status
   */
  async getRTMPConnections(): Promise<NimbleConnectionStats[]> {
    try {
      const response = await this.client.get<{ connections: NimbleConnectionStats[] }>(
        '/manage/rtmp_status'
      );
      return response.data.connections || [];
    } catch (error) {
      logger.error('Failed to get RTMP connections', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return [];
    }
  }

  /**
   * Get stream statistics for specific app
   * Endpoint: /manage/rtmp_stats?app={appName}
   */
  async getStreamStats(appName: string): Promise<NimbleStreamStats[]> {
    try {
      const response = await this.client.get<{ streams: NimbleStreamStats[] }>(
        '/manage/rtmp_stats',
        {
          params: { app: appName },
        }
      );
      return response.data.streams || [];
    } catch (error) {
      logger.error('Failed to get stream stats', {
        appName,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return [];
    }
  }

  /**
   * Disconnect a specific RTMP client session
   * Endpoint: /manage/disconnect_client
   *
   * @param clientId - Client connection ID from getRTMPConnections()
   */
  async disconnectClient(clientId: string): Promise<SSHOperationResult> {
    try {
      const response = await this.client.post('/manage/disconnect_client', {
        client_id: clientId,
      });

      if (response.status === 200) {
        logger.info('Client disconnected successfully', { clientId });
        return {
          success: true,
          output: `Client ${clientId} disconnected`,
        };
      } else {
        return {
          success: false,
          error: `Unexpected status code: ${response.status}`,
        };
      }
    } catch (error) {
      logger.error('Failed to disconnect client', {
        clientId,
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return {
        success: false,
        error: `Failed to disconnect client: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
    }
  }

  /**
   * Test connection to Nimble HTTP API
   */
  async testConnection(): Promise<boolean> {
    try {
      const status = await this.getServerStatus();
      return status.ok === true;
    } catch (error) {
      logger.error('Nimble HTTP API connection test failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }

  /**
   * Get comprehensive server statistics
   */
  async getComprehensiveStats(): Promise<{
    status: NimbleServerStatus;
    connections: NimbleConnectionStats[];
    totalStreams: number;
  }> {
    const [status, connections] = await Promise.all([
      this.getServerStatus(),
      this.getRTMPConnections(),
    ]);

    return {
      status,
      connections,
      totalStreams: connections.length,
    };
  }
}

/**
 * Factory function to create Nimble HTTP client from environment variables
 */
export function createNimbleHttpClient(serverId?: string): NimbleHttpClient {
  const host = process.env.NIMBLE_HTTP_HOST || 'localhost';
  const port = parseInt(process.env.NIMBLE_HTTP_PORT || '8082');
  const apiToken = process.env.NIMBLE_API_TOKEN;

  return new NimbleHttpClient(host, port, apiToken);
}

/**
 * Global singleton instance
 */
export const nimbleHttpClient = createNimbleHttpClient();
