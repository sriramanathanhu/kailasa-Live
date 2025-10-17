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
  Button,
  Box,
  CircularProgress,
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Chip,
} from '@mui/material';
import {
  Restore as RestoreIcon,
  History as HistoryIcon,
} from '@mui/icons-material';
import { nimbleApi } from '../../services/api';
import type { NimbleBackupVersion } from '@shared/types/nimble';

interface NimbleBackupRollbackProps {
  serverId: string;
  onRollbackSuccess?: () => void;
}

export const NimbleBackupRollback: React.FC<NimbleBackupRollbackProps> = ({
  serverId,
  onRollbackSuccess,
}) => {
  const [backups, setBackups] = useState<NimbleBackupVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [rolling, setRolling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    version: number | null;
  }>({
    open: false,
    version: null,
  });

  const loadBackups = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await nimbleApi.getBackups(serverId);
      setBackups(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load backups');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBackups();
  }, [serverId]);

  const handleRollbackClick = (version: number) => {
    setConfirmDialog({ open: true, version });
  };

  const handleConfirmRollback = async () => {
    const { version } = confirmDialog;
    if (version === null) return;

    try {
      setRolling(true);
      setError(null);
      setSuccess(null);
      const result = await nimbleApi.rollback(serverId, version);

      if (result.success) {
        setSuccess(result.message);
        await loadBackups();
        onRollbackSuccess?.();
      } else {
        setError(result.error || 'Rollback failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Rollback failed');
    } finally {
      setRolling(false);
      setConfirmDialog({ open: false, version: null });
    }
  };

  const handleCancelRollback = () => {
    setConfirmDialog({ open: false, version: null });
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
    <>
      <Card>
        <CardContent>
          <Box display="flex" alignItems="center" mb={2}>
            <HistoryIcon sx={{ mr: 1 }} />
            <Typography variant="h6" component="h2">
              Backup Versions & Rollback
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" onClose={() => setSuccess(null)} sx={{ mb: 2 }}>
              {success}
            </Alert>
          )}

          {backups.length === 0 ? (
            <Alert severity="info">No backup versions available</Alert>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Version</TableCell>
                    <TableCell>Reason</TableCell>
                    <TableCell>Created</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {backups.map((backup) => (
                    <TableRow key={backup.version}>
                      <TableCell>
                        <Chip size="small" label={`v${backup.version}`} color="primary" />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{backup.reason}</Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">
                          {new Date(backup.createdAt).toLocaleString()}
                        </Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<RestoreIcon />}
                          onClick={() => handleRollbackClick(backup.version)}
                          disabled={rolling}
                        >
                          Rollback
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      <Dialog
        open={confirmDialog.open}
        onClose={handleCancelRollback}
        aria-labelledby="rollback-dialog-title"
      >
        <DialogTitle id="rollback-dialog-title">Confirm Rollback</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to rollback to version {confirmDialog.version}? This will:
            <ul>
              <li>Replace the current configuration</li>
              <li>Upload the backup configuration to Nimble server</li>
              <li>Reload Nimble with zero downtime</li>
              <li>Create a backup of the current configuration</li>
            </ul>
            This operation can be reversed by rolling back again.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCancelRollback} disabled={rolling}>
            Cancel
          </Button>
          <Button
            onClick={handleConfirmRollback}
            variant="contained"
            color="warning"
            disabled={rolling}
            startIcon={rolling ? <CircularProgress size={20} /> : <RestoreIcon />}
          >
            {rolling ? 'Rolling back...' : 'Confirm Rollback'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};
