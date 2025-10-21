import axios, { AxiosInstance, AxiosError } from 'axios';
import https from 'https';
import { env } from '../config/environment';
import logger, { logExternalApiCall } from '../utils/logger';
import { decryptCredentials } from '../utils/encryption';

/**
 * Nimble Streamer API Client
 * Handles communication with Nimble Streamer HTTP API
 */

export interface NimbleServerConfig {
  hostname: string;
  port: number;
  usernameEncrypted: string;
  passwordEncrypted: string;
  useHttps?: boolean;
}

export interface NimbleHealthResponse {
  version: string;
  uptime: number;
  status: 'ok' | 'error';
  message?: string;
}

export interface NimbleApplicationConfig {
  name: string;
  description?: string;
}

export interface NimbleStreamConfig {
  name: string;
  application: string;
  type: 'ingest' | 'publish';
}

export interface NimbleRouteConfig {
  name: string;
  stream: string;
  type: 'abr' | 'transmux';
  sourceStream?: string;
  outputFormat?: string;
  bitrateKbps?: number;
  resolution?: string;
}

export interface NimbleCredentialsConfig {
  stream: string;
  username: string;
  password: string;
}

/**
 * Nimble API Client class
 */
export class NimbleClient {
  private axiosInstance: AxiosInstance;
  private baseUrl: string;
  private hostname: string;

  constructor(config: NimbleServerConfig) {
    const { hostname, port, usernameEncrypted, passwordEncrypted, useHttps = false } = config;

    this.hostname = hostname;
    const protocol = useHttps ? 'https' : 'http';
    this.baseUrl = `${protocol}://${hostname}:${port}`;

    // Decrypt credentials
    const credentials = decryptCredentials({
      usernameEncrypted,
      passwordEncrypted,
    });

    // Determine authentication method
    // If username is empty, treat password as API token
    const useTokenAuth = !credentials.username || credentials.username === 'token';

    // Create axios instance with authentication
    this.axiosInstance = axios.create({
      baseURL: this.baseUrl,
      timeout: env.NIMBLE_API_TIMEOUT,
      auth: useTokenAuth ? undefined : {
        username: credentials.username,
        password: credentials.password,
      },
      headers: {
        'Content-Type': 'application/json',
        // Add token authentication header if using token
        ...(useTokenAuth && { 'Authorization': `Bearer ${credentials.password}` }),
      },
      // Allow self-signed certificates in development
      httpsAgent:
        process.env.NODE_ENV === 'development'
          ? new https.Agent({ rejectUnauthorized: false })
          : undefined,
    });

    // Add request interceptor for logging
    this.axiosInstance.interceptors.request.use((config) => {
      logger.debug(`Nimble API Request: ${config.method?.toUpperCase()} ${config.url}`);
      return config;
    });

    // Add response interceptor for logging
    this.axiosInstance.interceptors.response.use(
      (response) => {
        logExternalApiCall(
          'Nimble',
          response.config.url || '',
          response.config.method?.toUpperCase() || '',
          response.status
        );
        return response;
      },
      (error: AxiosError) => {
        logExternalApiCall(
          'Nimble',
          error.config?.url || '',
          error.config?.method?.toUpperCase() || '',
          error.response?.status
        );
        throw this.handleError(error);
      }
    );
  }

  /**
   * Handle API errors
   */
  private handleError(error: AxiosError): Error {
    if (error.response) {
      // Server responded with error
      logger.error(`Nimble API error: ${error.response.status}`, {
        hostname: this.hostname,
        endpoint: error.config?.url,
        data: error.response.data,
      });

      return new Error(
        `Nimble API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`
      );
    } else if (error.request) {
      // No response received
      logger.error('Nimble API no response', {
        hostname: this.hostname,
        endpoint: error.config?.url,
      });

      return new Error('Nimble server did not respond');
    } else {
      // Error setting up request
      logger.error('Nimble API request error', {
        hostname: this.hostname,
        error: error.message,
      });

      return new Error(`Nimble API request error: ${error.message}`);
    }
  }

  /**
   * Health check - verify connection to Nimble server
   */
  async healthCheck(): Promise<NimbleHealthResponse> {
    try {
      const response = await this.axiosInstance.get('/manage/status');

      return {
        version: response.data.version || 'unknown',
        uptime: response.data.uptime || 0,
        status: 'ok',
      };
    } catch (error) {
      return {
        version: 'unknown',
        uptime: 0,
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get server information
   */
  async getServerInfo(): Promise<Record<string, unknown>> {
    const response = await this.axiosInstance.get('/manage/info');
    return response.data;
  }

  /**
   * Create application
   */
  async createApplication(config: NimbleApplicationConfig): Promise<void> {
    await this.axiosInstance.post('/manage/applications', config);
  }

  /**
   * Update application
   */
  async updateApplication(name: string, config: Partial<NimbleApplicationConfig>): Promise<void> {
    await this.axiosInstance.put(`/manage/applications/${name}`, config);
  }

  /**
   * Delete application
   */
  async deleteApplication(name: string): Promise<void> {
    await this.axiosInstance.delete(`/manage/applications/${name}`);
  }

  /**
   * Get application details
   */
  async getApplication(name: string): Promise<Record<string, unknown>> {
    const response = await this.axiosInstance.get(`/manage/applications/${name}`);
    return response.data;
  }

  /**
   * List all applications
   */
  async listApplications(): Promise<Record<string, unknown>[]> {
    const response = await this.axiosInstance.get('/manage/applications');
    return response.data.applications || [];
  }

  /**
   * Create stream
   */
  async createStream(config: NimbleStreamConfig): Promise<void> {
    await this.axiosInstance.post(`/manage/applications/${config.application}/streams`, {
      name: config.name,
      type: config.type,
    });
  }

  /**
   * Update stream
   */
  async updateStream(
    application: string,
    streamName: string,
    config: Partial<NimbleStreamConfig>
  ): Promise<void> {
    await this.axiosInstance.put(
      `/manage/applications/${application}/streams/${streamName}`,
      config
    );
  }

  /**
   * Delete stream
   */
  async deleteStream(application: string, streamName: string): Promise<void> {
    await this.axiosInstance.delete(`/manage/applications/${application}/streams/${streamName}`);
  }

  /**
   * Get stream details
   */
  async getStream(application: string, streamName: string): Promise<Record<string, unknown>> {
    const response = await this.axiosInstance.get(
      `/manage/applications/${application}/streams/${streamName}`
    );
    return response.data;
  }

  /**
   * Create route
   */
  async createRoute(config: NimbleRouteConfig): Promise<void> {
    await this.axiosInstance.post('/manage/routes', config);
  }

  /**
   * Update route
   */
  async updateRoute(routeName: string, config: Partial<NimbleRouteConfig>): Promise<void> {
    await this.axiosInstance.put(`/manage/routes/${routeName}`, config);
  }

  /**
   * Delete route
   */
  async deleteRoute(routeName: string): Promise<void> {
    await this.axiosInstance.delete(`/manage/routes/${routeName}`);
  }

  /**
   * Set publishing credentials for stream
   */
  async setPublishingCredentials(config: NimbleCredentialsConfig): Promise<void> {
    await this.axiosInstance.post('/manage/credentials', config);
  }

  /**
   * Update publishing credentials
   */
  async updatePublishingCredentials(
    stream: string,
    config: Partial<NimbleCredentialsConfig>
  ): Promise<void> {
    await this.axiosInstance.put(`/manage/credentials/${stream}`, config);
  }

  /**
   * Delete publishing credentials
   */
  async deletePublishingCredentials(stream: string): Promise<void> {
    await this.axiosInstance.delete(`/manage/credentials/${stream}`);
  }

  /**
   * Get stream statistics
   */
  async getStreamStatistics(application: string, streamName: string): Promise<Record<string, unknown>> {
    const response = await this.axiosInstance.get(
      `/manage/applications/${application}/streams/${streamName}/stats`
    );
    return response.data;
  }
}

/**
 * Create Nimble client instance
 */
export function createNimbleClient(config: NimbleServerConfig): NimbleClient {
  return new NimbleClient(config);
}
