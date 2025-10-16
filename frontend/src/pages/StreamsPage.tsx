import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  DialogContentText,
  Alert,
  CircularProgress,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { StreamList } from '../components/streams/StreamList';
import { StreamForm } from '../components/streams/StreamForm';
import { StreamDetail } from '../components/streams/StreamDetail';
import {
  useStreamsByApplication,
  useCreateStream,
  useUpdateStream,
  useDeleteStream,
} from '../hooks/useStreams';
import { useApplicationsByServer } from '../hooks/useApplications';
import { useServers } from '../hooks/useServers';
import { getErrorMessage } from '../services/api';
import type { Stream } from '@shared/types';

export function StreamsPage() {
  const [selectedServerId, setSelectedServerId] = useState<string>('');
  const [selectedApplicationId, setSelectedApplicationId] = useState<string>('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedStream, setSelectedStream] = useState<Stream | null>(null);
  const [actionError, setActionError] = useState('');

  // React Query hooks
  const { data: servers = [], isLoading: serversLoading } = useServers();
  const { data: applications = [], isLoading: applicationsLoading } =
    useApplicationsByServer(selectedServerId);
  const {
    data: streams = [],
    isLoading: streamsLoading,
    error,
  } = useStreamsByApplication(selectedApplicationId);
  const createMutation = useCreateStream();
  const updateMutation = useUpdateStream();
  const deleteMutation = useDeleteStream();

  // Handlers
  const handleServerChange = (serverId: string) => {
    setSelectedServerId(serverId);
    setSelectedApplicationId('');
    setActionError('');
  };

  const handleApplicationChange = (applicationId: string) => {
    setSelectedApplicationId(applicationId);
    setActionError('');
  };

  const handleAddStream = () => {
    if (!selectedApplicationId) {
      setActionError('Please select an application first');
      return;
    }
    setSelectedStream(null);
    setFormOpen(true);
    setActionError('');
  };

  const handleEditStream = (stream: Stream) => {
    setSelectedStream(stream);
    setFormOpen(true);
    setActionError('');
  };

  const handleViewStream = (stream: Stream) => {
    setSelectedStream(stream);
    setDetailOpen(true);
  };

  const handleDeleteClick = (stream: Stream) => {
    setSelectedStream(stream);
    setDeleteDialogOpen(true);
    setActionError('');
  };

  const handleDeleteConfirm = async () => {
    if (!selectedStream) return;

    try {
      await deleteMutation.mutateAsync(selectedStream.id);
      setDeleteDialogOpen(false);
      setSelectedStream(null);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleFormSubmit = async (data: any) => {
    try {
      if (selectedStream) {
        await updateMutation.mutateAsync({ id: selectedStream.id, data });
      } else {
        await createMutation.mutateAsync({ applicationId: selectedApplicationId, data });
      }
    } catch (err) {
      throw err;
    }
  };

  if (serversLoading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Streams
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage streams within your applications
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddStream}
          disabled={!selectedApplicationId}
        >
          Add Stream
        </Button>
      </Box>

      {/* Server and Application Selection */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2 }}>
        <FormControl fullWidth>
          <InputLabel>Select Server</InputLabel>
          <Select
            value={selectedServerId}
            label="Select Server"
            onChange={(e) => handleServerChange(e.target.value)}
          >
            {servers.map((server) => (
              <MenuItem key={server.id} value={server.id}>
                {server.name} ({server.hostname}:{server.port})
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl fullWidth disabled={!selectedServerId || applicationsLoading}>
          <InputLabel>Select Application</InputLabel>
          <Select
            value={selectedApplicationId}
            label="Select Application"
            onChange={(e) => handleApplicationChange(e.target.value)}
          >
            {applications.map((app) => (
              <MenuItem key={app.id} value={app.id}>
                {app.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {getErrorMessage(error)}
        </Alert>
      )}

      {actionError && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError('')}>
          {actionError}
        </Alert>
      )}

      {!selectedApplicationId ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body1" color="text.secondary">
            Please select a server and application to view streams
          </Typography>
        </Box>
      ) : streamsLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <StreamList
          streams={streams}
          onEdit={handleEditStream}
          onDelete={handleDeleteClick}
          onView={handleViewStream}
        />
      )}

      <StreamForm
        open={formOpen}
        stream={selectedStream}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <StreamDetail
        open={detailOpen}
        stream={selectedStream}
        onClose={() => setDetailOpen(false)}
        onEdit={() => {
          setDetailOpen(false);
          handleEditStream(selectedStream!);
        }}
      />

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Stream</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete stream "{selectedStream?.name}"? This will also delete
            all associated routes and configurations. This action cannot be undone.
          </DialogContentText>
          {actionError && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {actionError}
            </Alert>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={deleteMutation.isPending}>
            Cancel
          </Button>
          <Button
            onClick={handleDeleteConfirm}
            color="error"
            variant="contained"
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
