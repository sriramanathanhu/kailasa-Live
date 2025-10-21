import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from 'axios';
import type {
  ApiResponse,
  AuthResponse,
  User,
  UserCredentials,
  Server,
  ServerCreateInput,
  ServerUpdateInput,
  Application,
  ApplicationCreateInput,
  ApplicationUpdateInput,
  Stream,
  StreamCreateInput,
  StreamUpdateInput,
} from '@shared/types';
import type {
  NimbleSyncResult,
  NimbleSyncLog,
  NimbleBackupVersion,
  NimbleConfig,
  NimbleServerStatus,
  NimbleConnectionStats,
  NimbleStreamStats,
  NimbleConnectivityStatus,
  NimbleComprehensiveStats,
} from '@shared/types/nimble';
import type { FormSchema } from '../types/forms';

/**
 * API Client Service
 * Handles all HTTP requests to backend API
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

// Create axios instance
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add auth token
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('authToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse>) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

/**
 * API error helper
 */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const apiError = error.response?.data as ApiResponse;
    return apiError?.error?.message || error.message || 'An error occurred';
  }
  return error instanceof Error ? error.message : 'An unknown error occurred';
}

// ============================================================================
// Authentication API
// ============================================================================

export const authApi = {
  /**
   * Login with username and password
   */
  async login(credentials: UserCredentials): Promise<AuthResponse> {
    const response = await apiClient.post<ApiResponse<AuthResponse>>(
      '/api/auth/login',
      credentials
    );
    return response.data.data!;
  },

  /**
   * Logout current user
   */
  async logout(): Promise<void> {
    await apiClient.post('/api/auth/logout');
  },

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<User> {
    const response = await apiClient.get<ApiResponse<User>>('/api/auth/me');
    return response.data.data!;
  },

  /**
   * Verify token validity
   */
  async verifyToken(): Promise<{ valid: boolean; user: User }> {
    const response = await apiClient.get<ApiResponse<{ valid: boolean; user: User }>>(
      '/api/auth/verify'
    );
    return response.data.data!;
  },

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiClient.post('/api/auth/change-password', {
      currentPassword,
      newPassword,
    });
  },
};

// ============================================================================
// Server API
// ============================================================================

export const serverApi = {
  /**
   * Get all servers
   */
  async list(): Promise<Server[]> {
    const response = await apiClient.get<ApiResponse<Server[]>>('/api/servers');
    return response.data.data!;
  },

  /**
   * Get server by ID
   */
  async getById(id: string): Promise<Server> {
    const response = await apiClient.get<ApiResponse<Server>>(`/api/servers/${id}`);
    return response.data.data!;
  },

  /**
   * Create new server
   */
  async create(data: ServerCreateInput): Promise<Server> {
    const response = await apiClient.post<ApiResponse<Server>>('/api/servers', data);
    return response.data.data!;
  },

  /**
   * Update server
   */
  async update(id: string, data: ServerUpdateInput): Promise<Server> {
    const response = await apiClient.put<ApiResponse<Server>>(`/api/servers/${id}`, data);
    return response.data.data!;
  },

  /**
   * Delete server
   */
  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/servers/${id}`);
  },

  /**
   * Test server connection
   */
  async testConnection(id: string): Promise<{ success: boolean; message?: string }> {
    const response = await apiClient.post<
      ApiResponse<{ success: boolean; message?: string }>
    >(`/api/servers/${id}/test-connection`);
    return response.data.data!;
  },
};

// ============================================================================
// Application API
// ============================================================================

export const applicationApi = {
  /**
   * Get all applications for a server
   */
  async listByServer(serverId: string): Promise<Application[]> {
    const response = await apiClient.get<ApiResponse<Application[]>>(
      `/api/applications/servers/${serverId}`
    );
    return response.data.data!;
  },

  /**
   * Get application by ID
   */
  async getById(id: string): Promise<Application> {
    const response = await apiClient.get<ApiResponse<Application>>(
      `/api/applications/${id}`
    );
    return response.data.data!;
  },

  /**
   * Create new application
   */
  async create(serverId: string, data: ApplicationCreateInput): Promise<Application> {
    const response = await apiClient.post<ApiResponse<Application>>(
      `/api/applications/servers/${serverId}`,
      data
    );
    return response.data.data!;
  },

  /**
   * Update application
   */
  async update(id: string, data: ApplicationUpdateInput): Promise<Application> {
    const response = await apiClient.put<ApiResponse<Application>>(
      `/api/applications/${id}`,
      data
    );
    return response.data.data!;
  },

  /**
   * Delete application
   */
  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/applications/${id}`);
  },

  /**
   * Get application statistics
   */
  async getStats(serverId?: string): Promise<{
    total: number;
    byStatus: Record<string, number>;
  }> {
    const params = serverId ? { serverId } : {};
    const response = await apiClient.get<
      ApiResponse<{ total: number; byStatus: Record<string, number> }>
    >('/api/applications/stats', { params });
    return response.data.data!;
  },
};

// ============================================================================
// Stream API
// ============================================================================

export const streamApi = {
  /**
   * Get all streams for an application
   */
  async listByApplication(applicationId: string): Promise<Stream[]> {
    const response = await apiClient.get<ApiResponse<Stream[]>>(
      `/api/streams/applications/${applicationId}`
    );
    return response.data.data!;
  },

  /**
   * Get stream by ID
   */
  async getById(id: string): Promise<Stream> {
    const response = await apiClient.get<ApiResponse<Stream>>(`/api/streams/${id}`);
    return response.data.data!;
  },

  /**
   * Create new stream
   */
  async create(applicationId: string, data: StreamCreateInput): Promise<Stream> {
    const response = await apiClient.post<ApiResponse<Stream>>(
      `/api/streams/applications/${applicationId}`,
      data
    );
    return response.data.data!;
  },

  /**
   * Update stream
   */
  async update(id: string, data: StreamUpdateInput): Promise<Stream> {
    const response = await apiClient.put<ApiResponse<Stream>>(`/api/streams/${id}`, data);
    return response.data.data!;
  },

  /**
   * Delete stream
   */
  async delete(id: string): Promise<void> {
    await apiClient.delete(`/api/streams/${id}`);
  },

  /**
   * Get stream statistics
   */
  async getStats(applicationId?: string): Promise<{
    total: number;
    byStatus: Record<string, number>;
    byType: Record<string, number>;
  }> {
    const params = applicationId ? { applicationId } : {};
    const response = await apiClient.get<
      ApiResponse<{
        total: number;
        byStatus: Record<string, number>;
        byType: Record<string, number>;
      }>
    >('/api/streams/stats', { params });
    return response.data.data!;
  },
};

// ============================================================================
// Nimble Streamer Integration API
// ============================================================================

export const nimbleApi = {
  /**
   * Trigger configuration sync for a server
   */
  async sync(serverId: string): Promise<NimbleSyncResult> {
    const response = await apiClient.post<NimbleSyncResult>(
      `/api/nimble/${serverId}/sync`
    );
    return response.data;
  },

  /**
   * Rollback to a previous configuration version
   */
  async rollback(serverId: string, version: number): Promise<NimbleSyncResult> {
    const response = await apiClient.post<NimbleSyncResult>(
      `/api/nimble/${serverId}/rollback`,
      { version }
    );
    return response.data;
  },

  /**
   * Get sync history for a server
   */
  async getSyncHistory(serverId: string, limit?: number): Promise<NimbleSyncLog[]> {
    const params = limit ? { limit } : {};
    const response = await apiClient.get<ApiResponse<NimbleSyncLog[]>>(
      `/api/nimble/${serverId}/history`,
      { params }
    );
    return response.data.data!;
  },

  /**
   * Get available backup versions
   */
  async getBackups(serverId: string): Promise<NimbleBackupVersion[]> {
    const response = await apiClient.get<ApiResponse<NimbleBackupVersion[]>>(
      `/api/nimble/${serverId}/backups`
    );
    return response.data.data!;
  },

  /**
   * Get current active configuration
   */
  async getConfig(serverId: string): Promise<NimbleConfig> {
    const response = await apiClient.get<ApiResponse<NimbleConfig>>(
      `/api/nimble/${serverId}/config`
    );
    return response.data.data!;
  },

  /**
   * Get server status and statistics
   */
  async getStatus(serverId: string): Promise<NimbleComprehensiveStats> {
    const response = await apiClient.get<ApiResponse<NimbleComprehensiveStats>>(
      `/api/nimble/${serverId}/status`
    );
    return response.data.data!;
  },

  /**
   * Test connectivity to Nimble server
   */
  async testConnectivity(serverId: string): Promise<NimbleConnectivityStatus> {
    const response = await apiClient.get<ApiResponse<NimbleConnectivityStatus>>(
      `/api/nimble/${serverId}/connectivity`
    );
    return response.data.data!;
  },

  /**
   * Get stream statistics for a specific application
   */
  async getStreamStats(serverId: string, appName: string): Promise<NimbleStreamStats[]> {
    const response = await apiClient.get<ApiResponse<NimbleStreamStats[]>>(
      `/api/nimble/${serverId}/streams/${appName}`
    );
    return response.data.data!;
  },

  /**
   * Get all active RTMP connections
   */
  async getConnections(serverId: string): Promise<NimbleConnectionStats[]> {
    const response = await apiClient.get<ApiResponse<NimbleConnectionStats[]>>(
      `/api/nimble/${serverId}/connections`
    );
    return response.data.data!;
  },

  /**
   * Disconnect a specific RTMP client
   */
  async disconnectClient(serverId: string, clientId: string): Promise<void> {
    await apiClient.post(`/api/nimble/${serverId}/disconnect/${clientId}`);
  },
};

// ============================================================================
// Health Check
// ============================================================================

export const healthApi = {
  /**
   * Check API health
   */
  async check(): Promise<{ status: string; timestamp: string }> {
    const response = await apiClient.get<
      ApiResponse<{ status: string; timestamp: string }>
    >('/health');
    return response.data.data!;
  },
};

// ============================================================================
// Form Schemas API
// ============================================================================

/**
 * Fetch form schema for a specific entity type
 */
export async function fetchFormSchema(entityType: string): Promise<FormSchema> {
  const response = await apiClient.get<ApiResponse<FormSchema>>(
    `/api/form-schemas/${entityType}`
  );
  return response.data.data!;
}

/**
 * Fetch server details by ID
 */
export async function fetchServer(serverId: string): Promise<Server> {
  const response = await apiClient.get<ApiResponse<Server>>(
    `/api/servers/${serverId}`
  );
  return response.data.data!;
}

// ============================================================================
// Global Settings API
// ============================================================================

export async function fetchGlobalSettings(serverId: string): Promise<any> {
  const response = await apiClient.get<ApiResponse<any>>(
    `/api/servers/${serverId}/global-settings`
  );
  return response.data.data!;
}

export async function updateGlobalSettings(serverId: string, data: any): Promise<any> {
  const response = await apiClient.put<ApiResponse<any>>(
    `/api/servers/${serverId}/global-settings`,
    data
  );
  return response.data.data!;
}

// ============================================================================
// Interfaces API
// ============================================================================

export async function fetchInterfaces(serverId: string): Promise<any[]> {
  const response = await apiClient.get<ApiResponse<any[]>>(
    `/api/servers/${serverId}/interfaces`
  );
  return response.data.data!;
}

export async function fetchInterface(id: string): Promise<any> {
  const response = await apiClient.get<ApiResponse<any>>(`/api/interfaces/${id}`);
  return response.data.data!;
}

export async function createInterface(serverId: string, data: any): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    `/api/servers/${serverId}/interfaces`,
    data
  );
  return response.data.data!;
}

export async function updateInterface(id: string, data: any): Promise<any> {
  const response = await apiClient.put<ApiResponse<any>>(`/api/interfaces/${id}`, data);
  return response.data.data!;
}

export async function deleteInterface(id: string): Promise<void> {
  await apiClient.delete(`/api/interfaces/${id}`);
}

// ============================================================================
// Pull Rules API
// ============================================================================

export async function fetchPullRules(serverId: string, applicationId?: string): Promise<any[]> {
  const params = applicationId ? { application_id: applicationId } : {};
  const response = await apiClient.get<ApiResponse<any[]>>(
    `/api/servers/${serverId}/pull-rules`,
    { params }
  );
  return response.data.data!;
}

export async function createPullRule(serverId: string, data: any): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    `/api/servers/${serverId}/pull-rules`,
    data
  );
  return response.data.data!;
}

export async function updatePullRule(id: string, data: any): Promise<any> {
  const response = await apiClient.put<ApiResponse<any>>(`/api/pull-rules/${id}`, data);
  return response.data.data!;
}

export async function deletePullRule(id: string): Promise<void> {
  await apiClient.delete(`/api/pull-rules/${id}`);
}

// ============================================================================
// Republish Rules API
// ============================================================================

export async function fetchRepublishRules(serverId: string, applicationId?: string): Promise<any[]> {
  const params = applicationId ? { application_id: applicationId } : {};
  const response = await apiClient.get<ApiResponse<any[]>>(
    `/api/servers/${serverId}/republish-rules`,
    { params }
  );
  return response.data.data!;
}

export async function createRepublishRule(serverId: string, data: any): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    `/api/servers/${serverId}/republish-rules`,
    data
  );
  return response.data.data!;
}

export async function updateRepublishRule(id: string, data: any): Promise<any> {
  const response = await apiClient.put<ApiResponse<any>>(`/api/republish-rules/${id}`, data);
  return response.data.data!;
}

export async function deleteRepublishRule(id: string): Promise<void> {
  await apiClient.delete(`/api/republish-rules/${id}`);
}

// ============================================================================
// DVR Rules API
// ============================================================================

export async function fetchDVRRules(serverId: string, applicationId?: string): Promise<any[]> {
  const params = applicationId ? { application_id: applicationId } : {};
  const response = await apiClient.get<ApiResponse<any[]>>(
    `/api/servers/${serverId}/dvr-rules`,
    { params }
  );
  return response.data.data!;
}

export async function createDVRRule(serverId: string, data: any): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    `/api/servers/${serverId}/dvr-rules`,
    data
  );
  return response.data.data!;
}

export async function updateDVRRule(id: string, data: any): Promise<any> {
  const response = await apiClient.put<ApiResponse<any>>(`/api/dvr-rules/${id}`, data);
  return response.data.data!;
}

export async function deleteDVRRule(id: string): Promise<void> {
  await apiClient.delete(`/api/dvr-rules/${id}`);
}

export default apiClient;
