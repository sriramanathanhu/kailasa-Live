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
import type { Stream, StreamStatus, StreamType } from '@shared/types';

interface StreamDetailProps {
  open: boolean;
  stream: Stream | null;
  onClose: () => void;
  onEdit?: () => void;
}

function getStatusColor(status: StreamStatus): 'success' | 'warning' {
  return status === 'ACTIVE' ? 'success' : 'warning';
}

function getTypeColor(type: StreamType): 'primary' | 'secondary' {
  return type === 'INGEST' ? 'primary' : 'secondary';
}

export function StreamDetail({ open, stream, onClose, onEdit }: StreamDetailProps) {
  if (!stream) return null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Stream Details</DialogTitle>
      <DialogContent>
        <Grid container spacing={3}>
          <Grid item xs={12}>
            <Typography variant="h6" gutterBottom>
              {stream.name}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Chip label={stream.type} color={getTypeColor(stream.type)} size="small" />
              <Chip label={stream.status} color={getStatusColor(stream.status)} size="small" />
            </Box>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Stream ID
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
              {stream.id}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Application ID
            </Typography>
            <Typography variant="body1" sx={{ fontFamily: 'monospace', fontSize: '0.9rem' }}>
              {stream.applicationId}
            </Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Created
            </Typography>
            <Typography variant="body1">{new Date(stream.createdAt).toLocaleString()}</Typography>
          </Grid>

          <Grid item xs={12} sm={6}>
            <Typography variant="body2" color="text.secondary">
              Last Updated
            </Typography>
            <Typography variant="body1">{new Date(stream.updatedAt).toLocaleString()}</Typography>
          </Grid>

          <Grid item xs={12}>
            <Divider />
          </Grid>

          <Grid item xs={12}>
            <Box sx={{ bgcolor: 'info.light', p: 2, borderRadius: 1 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {stream.type === 'INGEST' ? 'RTMP Ingest URL' : 'Stream URL'}
              </Typography>
              <Typography variant="body1" sx={{ fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {stream.type === 'INGEST'
                  ? 'rtmp://[server-hostname]/[application-name]/[stream-name]'
                  : 'http://[server-hostname]/[application-name]/[stream-name]/playlist.m3u8'}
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
