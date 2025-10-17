import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Box,
  CircularProgress,
  Alert,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Error as ErrorIcon,
  Schedule as ScheduleIcon,
  Undo as UndoIcon,
} from '@mui/icons-material';
import { nimbleApi } from '../../services/api';
import type { NimbleSyncLog } from '@shared/types/nimble';

interface NimbleSyncHistoryProps {
  serverId: string;
  limit?: number;
}

const getStatusColor = (status: string) => {
  switch (status) {
    case 'SUCCESS':
      return 'success';
    case 'FAILED':
      return 'error';
    case 'IN_PROGRESS':
      return 'info';
    case 'ROLLED_BACK':
      return 'warning';
    default:
      return 'default';
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'SUCCESS':
      return <CheckCircleIcon />;
    case 'FAILED':
      return <ErrorIcon />;
    case 'IN_PROGRESS':
      return <ScheduleIcon />;
    case 'ROLLED_BACK':
      return <UndoIcon />;
    default:
      return null;
  }
};

const formatDuration = (startedAt: string, completedAt?: string) => {
  if (!completedAt) return 'In progress';
  const start = new Date(startedAt).getTime();
  const end = new Date(completedAt).getTime();
  const durationMs = end - start;
  if (durationMs < 1000) return `${durationMs}ms`;
  return `${(durationMs / 1000).toFixed(1)}s`;
};

export const NimbleSyncHistory: React.FC<NimbleSyncHistoryProps> = ({
  serverId,
  limit = 20,
}) => {
  const [history, setHistory] = useState<NimbleSyncLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await nimbleApi.getSyncHistory(serverId, limit);
      setHistory(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load sync history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [serverId, limit]);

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
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6" component="h2">
            Sync History
          </Typography>
          <Tooltip title="Refresh">
            <IconButton onClick={loadHistory} size="small">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {history.length === 0 ? (
          <Alert severity="info">No sync history available</Alert>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Action</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Started</TableCell>
                  <TableCell>Duration</TableCell>
                  <TableCell>Details</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {history.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {log.action}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={log.status}
                        color={getStatusColor(log.status) as any}
                        icon={getStatusIcon(log.status) || undefined}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {new Date(log.startedAt).toLocaleString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {formatDuration(log.startedAt, log.completedAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {log.error && (
                        <Tooltip title={log.error}>
                          <Chip size="small" label="Error" color="error" />
                        </Tooltip>
                      )}
                      {log.details && typeof log.details === 'object' && (
                        <Typography variant="caption" color="text.secondary">
                          {log.details.version && `v${log.details.version}`}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
};
