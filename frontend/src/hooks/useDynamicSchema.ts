import { useQuery } from '@tanstack/react-query';
import { fetchFormSchema } from '../services/api';
import type { FormSchema } from '../types/forms';

/**
 * useDynamicSchema Hook
 * Fetches form schema for a specific entity type with caching
 *
 * @param entityType - The type of entity (e.g., 'globalSettings', 'interface', 'pullRule')
 * @returns React Query result with form schema data
 */
export function useDynamicSchema(entityType: string) {
  return useQuery<FormSchema>({
    queryKey: ['form-schema', entityType],
    queryFn: () => fetchFormSchema(entityType),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
    gcTime: 10 * 60 * 1000, // Keep in cache for 10 minutes
  });
}
