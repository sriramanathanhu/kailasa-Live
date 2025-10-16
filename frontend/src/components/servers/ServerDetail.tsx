import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Grid,
  Typography,
  Chip,
  Box,
  Divider,
} from '@mui/material';
import type { Server, ConnectionStatus } from '@shared/types';

/**
 * ServerDetail Component
 * Displays detailed server information
 */

interface ServerDetailProps {
  open: boolean;
  server: Server | null;
  onClose: () => void;
  onEdit?: () => void;
  onTestConnection?: () => void;
}

function getStatusColor(status: ConnectionStatus): 'success' | 'error' | 'warning' | 'default' {
  switch (status) {
    case 'CONNECTED':
      return 'success';
    case 'ERROR':
    case 'DISCONNECTED':
      return 'error';
    case 'PENDING':
      return 'warning';
    default:
      return 'default';
  }
}

export function ServerDetail({ open, server, onClose, onEdit, onTestConnection }: ServerDetailProps) {
  if (!server) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Server Details</DialogTitle>
      <DialogContent>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              {server.name}
            </Typography>
            <Chip
              label={server.connectionStatus}
              color={getStatusColor(server.connectionStatus)}
              size="small"
            />
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Hostname
            </Typography>
            <Typography variant="body1">{server.hostname}</Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Port
            </Typography>
            <Typography variant="body1">{server.port}</Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Last Health Check
            </Typography>
            <Typography variant="body1">
              {server.lastHealthCheck
                ? new Date(server.lastHealthCheck).toLocaleString()
                : 'Never'}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Created
            </Typography>
            <Typography variant="body1">
              {new Date(server.createdAt).toLocaleString()}
            </Typography>
          </Grid>

          {server.healthCheckError && (
            <Grid item xs={12}>
              <Typography variant="body2" color="text.secondary">
                Error Message
              </Typography>
              <Box
                sx={{
                  p: 2,
                  bgcolor: 'error.light',
                  color: 'error.contrastText',
                  borderRadius: 1,
                  mt: 1,
                }}
              >
                <Typography variant="body2">{server.healthCheckError}</Typography>
              </Box>
            </Grid>
          )}

          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary">
              Connection URL
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
              http://{server.hostname}:{server.port}
            </Typography>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        {onTestConnection && (
          <Button onClick={onTestConnection} color="primary">
            Test Connection
          </Button>
        )}
        {onEdit && (
          <Button onClick={onEdit} variant="contained" color="primary">
            Edit
          </Button>
        )}
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
}
