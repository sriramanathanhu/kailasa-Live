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
import type { Application, ApplicationStatus } from '@shared/types';

/**
 * ApplicationDetail Component
 * Displays detailed application information
 */

interface ApplicationDetailProps {
  open: boolean;
  application: Application | null;
  onClose: () => void;
  onEdit?: () => void;
}

function getStatusColor(status: ApplicationStatus): 'success' | 'error' | 'warning' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'ERROR':
      return 'error';
    case 'INACTIVE':
      return 'warning';
    default:
      return 'warning';
  }
}

export function ApplicationDetail({
  open,
  application,
  onClose,
  onEdit,
}: ApplicationDetailProps) {
  if (!application) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Application Details</DialogTitle>
      <DialogContent>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              {application.name}
            </Typography>
            <Chip label={application.status} color={getStatusColor(application.status)} size="small" />
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12}>
            <Typography variant="body2" color="text.secondary">
              Description
            </Typography>
            <Typography variant="body1">{application.description || 'No description'}</Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Application ID
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
              {application.id}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Server ID
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
              {application.serverId}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Created
            </Typography>
            <Typography variant="body1">
              {new Date(application.createdAt).toLocaleString()}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Last Updated
            </Typography>
            <Typography variant="body1">
              {new Date(application.updatedAt).toLocaleString()}
            </Typography>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ bgcolor: 'primary.light', p: 2, borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                RTMP Publish URL
              </Typography>
              <Typography variant="body1" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                rtmp://[server-hostname]/[application-name]/[stream-name]
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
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
