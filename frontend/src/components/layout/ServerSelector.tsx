import { useNavigate, useLocation } from 'react-router-dom';
import { Select, MenuItem, FormControl, InputLabel, CircularProgress, Box } from '@mui/material';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerContext } from '../../hooks/useServerContext';
import { Server } from '../../types/entities';

// API function to fetch all servers
async function fetchServers(): Promise<Server[]> {
  const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
  const response = await fetch(`${apiUrl}/api/servers`);

  if (!response.ok) {
    throw new Error(`Failed to fetch servers: ${response.statusText}`);
  }

  const data = await response.json();
  return data;
}

/**
 * ServerSelector Component
 * Dropdown for selecting active server context
 * Navigates to same page under new server context when selection changes
 */
export function ServerSelector() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { serverId } = useServerContext();

  const { data: servers, isLoading } = useQuery({
    queryKey: ['servers'],
    queryFn: fetchServers,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const handleServerChange = (newServerId: string) => {
    // Extract current page path (e.g., 'settings', 'applications')
    const pathParts = location.pathname.split('/');
    const currentPage = pathParts[pathParts.length - 1];

    // Invalidate all server-context queries to force refetch with new server
    queryClient.invalidateQueries({
      queryKey: ['server', serverId],
      exact: false, // Invalidate all queries starting with ['server', serverId]
    });

    // Also invalidate entity-specific queries that depend on server context
    queryClient.invalidateQueries({ queryKey: ['globalSettings'] });
    queryClient.invalidateQueries({ queryKey: ['applications'] });
    queryClient.invalidateQueries({ queryKey: ['interfaces'] });
    queryClient.invalidateQueries({ queryKey: ['pullRules'] });
    queryClient.invalidateQueries({ queryKey: ['republishRules'] });
    queryClient.invalidateQueries({ queryKey: ['dvrRules'] });

    // Navigate to same page under new server context
    navigate(`/servers/${newServerId}/${currentPage}`);
  };

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 200 }}>
        <CircularProgress size={20} />
      </Box>
    );
  }

  if (!servers || servers.length === 0) {
    return null; // Hide selector if no servers
  }

  return (
    <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
      <InputLabel>Server</InputLabel>
      <Select
        value={serverId || ''}
        onChange={(e) => handleServerChange(e.target.value)}
        label="Server"
      >
        {servers.map((server) => (
          <MenuItem key={server.id} value={server.id}>
            {server.name} ({server.connection_status})
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
