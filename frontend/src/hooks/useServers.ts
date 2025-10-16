import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { serverApi } from '../services/api';
import type { Server, ServerCreateInput, ServerUpdateInput } from '@shared/types';

/**
 * useServers Hook
 * React Query hooks for server management
 */

const SERVERS_QUERY_KEY = ['servers'];

/**
 * Fetch all servers
 */
export function useServers() {
  return useQuery({
    queryKey: SERVERS_QUERY_KEY,
    queryFn: () => serverApi.list(),
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Fetch single server by ID
 */
export function useServer(id: string | undefined) {
  return useQuery({
    queryKey: [...SERVERS_QUERY_KEY, id],
    queryFn: () => serverApi.getById(id!),
    enabled: !!id,
  });
}

/**
 * Create server mutation
 */
export function useCreateServer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ServerCreateInput) => serverApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVERS_QUERY_KEY });
    },
  });
}

/**
 * Update server mutation
 */
export function useUpdateServer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ServerUpdateInput }) =>
      serverApi.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: SERVERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...SERVERS_QUERY_KEY, variables.id] });
    },
  });
}

/**
 * Delete server mutation
 */
export function useDeleteServer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => serverApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: SERVERS_QUERY_KEY });
    },
  });
}

/**
 * Test server connection mutation
 */
export function useTestServerConnection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => serverApi.testConnection(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: SERVERS_QUERY_KEY });
      queryClient.invalidateQueries({ queryKey: [...SERVERS_QUERY_KEY, id] });
    },
  });
}
