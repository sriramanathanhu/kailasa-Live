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
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { ServerList } from '../components/servers/ServerList';
import { ServerForm } from '../components/servers/ServerForm';
import { ServerDetail } from '../components/servers/ServerDetail';
import {
  useServers,
  useCreateServer,
  useUpdateServer,
  useDeleteServer,
  useTestServerConnection,
} from '../hooks/useServers';
import { getErrorMessage } from '../services/api';
import type { Server } from '@shared/types';

/**
 * ServersPage Component
 * Server management page with full CRUD operations
 */

export function ServersPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<Server | null>(null);
  const [actionError, setActionError] = useState('');

  // React Query hooks
  const { data: servers = [], isLoading, error } = useServers();
  const createMutation = useCreateServer();
  const updateMutation = useUpdateServer();
  const deleteMutation = useDeleteServer();
  const testConnectionMutation = useTestServerConnection();

  // Handlers
  const handleAddServer = () => {
    setSelectedServer(null);
    setFormOpen(true);
    setActionError('');
  };

  const handleEditServer = (server: Server) => {
    setSelectedServer(server);
    setFormOpen(true);
    setActionError('');
  };

  const handleViewServer = (server: Server) => {
    setSelectedServer(server);
    setDetailOpen(true);
  };

  const handleDeleteClick = (server: Server) => {
    setSelectedServer(server);
    setDeleteDialogOpen(true);
    setActionError('');
  };

  const handleDeleteConfirm = async () => {
    if (!selectedServer) return;

    try {
      await deleteMutation.mutateAsync(selectedServer.id);
      setDeleteDialogOpen(false);
      setSelectedServer(null);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleTestConnection = async (server: Server) => {
    setActionError('');
    try {
      await testConnectionMutation.mutateAsync(server.id);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleFormSubmit = async (data: any) => {
    if (selectedServer) {
      await updateMutation.mutateAsync({ id: selectedServer.id, data });
    } else {
      await createMutation.mutateAsync(data);
    }
  };

  if (isLoading) {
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
            Servers
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage your Nimble Streamer servers
          </Typography>
        </Box>
        <Button variant="contained" startIcon={<AddIcon />} onClick={handleAddServer}>
          Add Server
        </Button>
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

      <ServerList
        servers={servers}
        onEdit={handleEditServer}
        onDelete={handleDeleteClick}
        onTestConnection={handleTestConnection}
      />

      <ServerForm
        open={formOpen}
        server={selectedServer}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
      />

      <ServerDetail
        open={detailOpen}
        server={selectedServer}
        onClose={() => setDetailOpen(false)}
        onEdit={() => {
          setDetailOpen(false);
          handleEditServer(selectedServer!);
        }}
        onTestConnection={() => selectedServer && handleTestConnection(selectedServer)}
      />

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Server</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete server "{selectedServer?.name}"? This action cannot be undone.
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
