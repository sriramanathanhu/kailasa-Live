import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { applicationApi } from '../services/api';
import type { Application, ApplicationCreateInput, ApplicationUpdateInput } from '@shared/types';

/**
 * useApplications Hook
 * React Query hooks for application management
 */

const APPLICATIONS_QUERY_KEY = ['applications'];

/**
 * Fetch applications for a specific server
 */
export function useApplicationsByServer(serverId: string | undefined) {
  return useQuery({
    queryKey: [...APPLICATIONS_QUERY_KEY, 'server', serverId],
    queryFn: () => applicationApi.listByServer(serverId!),
    enabled: !!serverId,
    staleTime: 30000, // 30 seconds
  });
}

/**
 * Fetch single application by ID
 */
export function useApplication(id: string | undefined) {
  return useQuery({
    queryKey: [...APPLICATIONS_QUERY_KEY, id],
    queryFn: () => applicationApi.getById(id!),
    enabled: !!id,
  });
}

/**
 * Fetch application statistics
 */
export function useApplicationStats(serverId?: string) {
  return useQuery({
    queryKey: [...APPLICATIONS_QUERY_KEY, 'stats', serverId],
    queryFn: () => applicationApi.getStats(serverId),
    staleTime: 60000, // 1 minute
  });
}

/**
 * Create application mutation
 */
export function useCreateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ serverId, data }: { serverId: string; data: ApplicationCreateInput }) =>
      applicationApi.create(serverId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'server', variables.serverId] });
      queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'stats'] });
    },
  });
}

/**
 * Update application mutation
 */
export function useUpdateApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: ApplicationUpdateInput }) =>
      applicationApi.update(id, data),
    onSuccess: (updatedApp, variables) => {
      queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'server', updatedApp.serverId] });
      queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, variables.id] });
      queryClient.invalidateQueries({ queryKey: [...APPLICATIONS_QUERY_KEY, 'stats'] });
    },
  });
}

/**
 * Delete application mutation
 */
export function useDeleteApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => applicationApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: APPLICATIONS_QUERY_KEY });
    },
  });
}
