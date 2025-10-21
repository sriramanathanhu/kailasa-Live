import { useServerContext } from '../hooks/useServerContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Box, Typography, Paper, CircularProgress, Alert } from '@mui/material';
import { DynamicForm } from '../components/forms/DynamicForm';
import { fetchGlobalSettings, updateGlobalSettings } from '../services/api';

/**
 * Global Settings Page
 * Configure server-wide streaming settings
 */
export function GlobalSettingsPage() {
  const { serverId, serverName } = useServerContext();
  const queryClient = useQueryClient();

  const { data: settings, isLoading, error } = useQuery({
    queryKey: ['server', serverId, 'global-settings'],
    queryFn: () => fetchGlobalSettings(serverId!),
    enabled: !!serverId,
  });

  const mutation = useMutation({
    mutationFn: (data: any) => updateGlobalSettings(serverId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'global-settings'] });
    },
  });

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ m: 2 }}>
        Failed to load global settings: {(error as Error).message}
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Global Settings {serverName && `- ${serverName}`}
      </Typography>
      <Typography variant="body2" color="text.secondary" gutterBottom sx={{ mb: 3 }}>
        Configure server-wide streaming protocols, chunk settings, and advanced options
      </Typography>
      <Paper sx={{ p: 3 }}>
        <DynamicForm
          entityType="global-settings"
          defaultValues={settings}
          onSubmit={mutation.mutateAsync}
          submitLabel="Save Settings"
        />
      </Paper>
    </Box>
  );
}
