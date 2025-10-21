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
import { ApplicationList } from '../components/applications/ApplicationList';
import { ApplicationDetail } from '../components/applications/ApplicationDetail';
import { DynamicForm } from '../components/forms/DynamicForm';
import {
  useApplicationsByServer,
  useCreateApplication,
  useUpdateApplication,
  useDeleteApplication,
} from '../hooks/useApplications';
import { useServers } from '../hooks/useServers';
import { getErrorMessage } from '../services/api';
import type { Application } from '@shared/types';

/**
 * ApplicationsPage Component
 * Application management page with full CRUD operations
 */

export function ApplicationsPage() {
  const [selectedServerId, setSelectedServerId] = useState<string>('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [actionError, setActionError] = useState('');

  // React Query hooks
  const { data: servers = [], isLoading: serversLoading } = useServers();
  const {
    data: applications = [],
    isLoading: applicationsLoading,
    error,
  } = useApplicationsByServer(selectedServerId);
  const createMutation = useCreateApplication();
  const updateMutation = useUpdateApplication();
  const deleteMutation = useDeleteApplication();

  // Handlers
  const handleServerChange = (serverId: string) => {
    setSelectedServerId(serverId);
    setActionError('');
  };

  const handleAddApplication = () => {
    if (!selectedServerId) {
      setActionError('Please select a server first');
      return;
    }
    setSelectedApplication(null);
    setFormOpen(true);
    setActionError('');
  };

  const handleEditApplication = (application: Application) => {
    setSelectedApplication(application);
    setFormOpen(true);
    setActionError('');
  };

  const handleViewApplication = (application: Application) => {
    setSelectedApplication(application);
    setDetailOpen(true);
  };

  const handleDeleteClick = (application: Application) => {
    setSelectedApplication(application);
    setDeleteDialogOpen(true);
    setActionError('');
  };

  const handleDeleteConfirm = async () => {
    if (!selectedApplication) return;

    try {
      await deleteMutation.mutateAsync(selectedApplication.id);
      setDeleteDialogOpen(false);
      setSelectedApplication(null);
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleFormSubmit = async (data: any) => {
    try {
      if (selectedApplication) {
        await updateMutation.mutateAsync({ id: selectedApplication.id, data });
      } else {
        await createMutation.mutateAsync({ serverId: selectedServerId, data });
      }
      setFormOpen(false);
      setSelectedApplication(null);
      setActionError('');
    } catch (err) {
      setActionError(getErrorMessage(err));
      throw err; // Let the form also handle the error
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
            Applications
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage applications on your Nimble Streamer servers
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleAddApplication}
          disabled={!selectedServerId}
        >
          Add Application
        </Button>
      </Box>

      {/* Server Selection */}
      <Box sx={{ mb: 3 }}>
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

      {!selectedServerId ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <Typography variant="body1" color="text.secondary">
            Please select a server to view its applications
          </Typography>
        </Box>
      ) : applicationsLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <ApplicationList
          applications={applications}
          onEdit={handleEditApplication}
          onDelete={handleDeleteClick}
          onView={handleViewApplication}
        />
      )}

      <Dialog open={formOpen} onClose={() => setFormOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          {selectedApplication ? 'Edit Application' : 'Add New Application'}
        </DialogTitle>
        <DialogContent>
          {actionError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {actionError}
            </Alert>
          )}
          <DynamicForm
            entityType="application"
            defaultValues={selectedApplication || undefined}
            onSubmit={handleFormSubmit}
            submitLabel={selectedApplication ? 'Update' : 'Create'}
            onCancel={() => setFormOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <ApplicationDetail
        open={detailOpen}
        application={selectedApplication}
        onClose={() => setDetailOpen(false)}
        onEdit={() => {
          setDetailOpen(false);
          handleEditApplication(selectedApplication!);
        }}
      />

      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete Application</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete application "{selectedApplication?.name}"? This will
            also delete all associated streams and routes. This action cannot be undone.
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
