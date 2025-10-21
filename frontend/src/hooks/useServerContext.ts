import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Server } from '../types/entities';

// API function to fetch server details
async function fetchServer(serverId: string): Promise<Server> {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const response = await fetch(`${apiUrl}/api/servers/${serverId}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch server: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Hook to access server context from URL parameters
 * Extracts serverId from URL and fetches server details
 *
 * Usage:
 * ```tsx
 * const { serverId, serverName, connectionStatus, server } = useServerContext();
 * ```
 */
export function useServerContext() {
  const { serverId } = useParams<{ serverId: string }>();

  const { data: server, isLoading, error } = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => fetchServer(serverId!),
    enabled: !!serverId,
    staleTime: 30000, // 30 seconds
  });

  return {
    serverId: serverId || null,
    serverName: server?.name || null,
    connectionStatus: server?.connection_status || 'unknown',
    server,
    isLoading,
    error,
  };
}
