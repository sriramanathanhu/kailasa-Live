import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { streamApi } from '../services/api';
import type { Stream, StreamCreateInput, StreamUpdateInput } from '@shared/types';

const STREAMS_QUERY_KEY = ['streams'];

export function useStreamsByApplication(applicationId: string | undefined) {
  return useQuery({
    queryKey: [...STREAMS_QUERY_KEY, 'application', applicationId],
    queryFn: () => streamApi.listByApplication(applicationId!),
    enabled: !!applicationId,
    staleTime: 30000,
  });
}

export function useStream(id: string | undefined) {
  return useQuery({
    queryKey: [...STREAMS_QUERY_KEY, id],
    queryFn: () => streamApi.getById(id!),
    enabled: !!id,
  });
}

export function useStreamStats(applicationId?: string) {
  return useQuery({
    queryKey: [...STREAMS_QUERY_KEY, 'stats', applicationId],
    queryFn: () => streamApi.getStats(applicationId),
    staleTime: 60000,
  });
}

export function useCreateStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ applicationId, data }: { applicationId: string; data: StreamCreateInput }) =>
      streamApi.create(applicationId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...STREAMS_QUERY_KEY, 'application', variables.applicationId],
      });
      queryClient.invalidateQueries({ queryKey: [...STREAMS_QUERY_KEY, 'stats'] });
    },
  });
}

export function useUpdateStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: StreamUpdateInput }) =>
      streamApi.update(id, data),
    onSuccess: (updatedStream, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...STREAMS_QUERY_KEY, 'application', updatedStream.applicationId],
      });
      queryClient.invalidateQueries({ queryKey: [...STREAMS_QUERY_KEY, variables.id] });
      queryClient.invalidateQueries({ queryKey: [...STREAMS_QUERY_KEY, 'stats'] });
    },
  });
}

export function useDeleteStream() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => streamApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: STREAMS_QUERY_KEY });
    },
  });
}
