import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Chip,
  Box,
  CircularProgress,
  Alert,
  Stack,
} from '@mui/material';
import {
  Sync as SyncIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  CloudSync as CloudSyncIcon,
} from '@mui/icons-material';
import { nimbleApi } from '../../services/api';
import type {
  NimbleConfig,
  NimbleConnectivityStatus,
  NimbleSyncResult,
} from '@shared/types/nimble';

interface NimbleSyncStatusProps {
  serverId: string;
}

export const NimbleSyncStatus: React.FC<NimbleSyncStatusProps> = ({ serverId }) => {
  const [config, setConfig] = useState<NimbleConfig | null>(null);
  const [connectivity, setConnectivity] = useState<NimbleConnectivityStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<NimbleSyncResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [configData, connectivityData] = await Promise.all([
        nimbleApi.getConfig(serverId).catch(() => null),
        nimbleApi.testConnectivity(serverId),
      ]);
      setConfig(configData);
      setConnectivity(connectivityData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Nimble status');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [serverId]);

  const handleSync = async () => {
    try {
      setSyncing(true);
      setSyncResult(null);
      setError(null);
      const result = await nimbleApi.sync(serverId);
      setSyncResult(result);
      if (result.success) {
        // Reload config after successful sync
        await loadData();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" py={4}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Stack spacing={2}>
          {/* Header */}
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6" component="h2">
              <CloudSyncIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
              Nimble Configuration
            </Typography>
            <Button
              variant="contained"
              startIcon={syncing ? <CircularProgress size={20} /> : <SyncIcon />}
              onClick={handleSync}
              disabled={syncing || !connectivity?.overall}
            >
              {syncing ? 'Syncing...' : 'Sync Now'}
            </Button>
          </Box>

          {/* Connectivity Status */}
          {connectivity && (
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Connectivity Status
              </Typography>
              <Stack direction="row" spacing={1}>
                <Chip
                  size="small"
                  label="SSH"
                  color={connectivity.ssh ? 'success' : 'error'}
                  icon={connectivity.ssh ? <CheckCircleIcon /> : <ErrorIcon />}
                />
                <Chip
                  size="small"
                  label="HTTP API"
                  color={connectivity.http ? 'success' : 'error'}
                  icon={connectivity.http ? <CheckCircleIcon /> : <ErrorIcon />}
                />
              </Stack>
            </Box>
          )}

          {/* Current Config */}
          {config && (
            <Box>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Current Configuration
              </Typography>
              <Stack direction="row" spacing={2}>
                <Typography variant="body2">
                  <strong>Version:</strong> {config.version}
                </Typography>
                <Typography variant="body2">
                  <strong>Last Updated:</strong>{' '}
                  {new Date(config.updatedAt).toLocaleString()}
                </Typography>
                <Chip
                  size="small"
                  label={config.isActive ? 'Active' : 'Inactive'}
                  color={config.isActive ? 'success' : 'default'}
                />
              </Stack>
            </Box>
          )}

          {/* Sync Result */}
          {syncResult && (
            <Alert severity={syncResult.success ? 'success' : 'error'}>
              {syncResult.message}
              {syncResult.data && (
                <Typography variant="caption" display="block" mt={1}>
                  Version: {syncResult.data.version} | Rollback Available:{' '}
                  {syncResult.data.rollbackAvailable ? 'Yes' : 'No'}
                </Typography>
              )}
            </Alert>
          )}

          {/* Error */}
          {error && (
            <Alert severity="error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* No Config Warning */}
          {!config && !loading && (
            <Alert severity="info">
              No configuration found. Click "Sync Now" to create initial configuration.
            </Alert>
          )}
        </Stack>
      </CardContent>
    </Card>
  );
};
