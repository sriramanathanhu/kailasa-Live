import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Box,
  Typography,
  Paper,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  IconButton,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useServerContext } from '../hooks/useServerContext';
import { DynamicForm } from '../components/forms/DynamicForm';
import { useDynamicSchema } from '../hooks/useDynamicSchema';
import {
  fetchRepublishRules,
  createRepublishRule,
  updateRepublishRule,
  deleteRepublishRule,
} from '../services/api';

/**
 * Republishing Page Component
 * Displays stream republishing rules for the current server
 */
export function RepublishingPage() {
  const { serverId, serverName } = useServerContext();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch republish rules
  const {
    data: republishRules = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['server', serverId, 'republish-rules'],
    queryFn: () => fetchRepublishRules(serverId!),
    enabled: !!serverId,
  });

  // Fetch schema for form
  const { data: schema, isLoading: schemaLoading } = useDynamicSchema('republish-rule');

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => createRepublishRule(serverId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'republish-rules'] });
      setIsCreateModalOpen(false);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => updateRepublishRule(selectedId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'republish-rules'] });
      setIsEditModalOpen(false);
      setSelectedId(null);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteRepublishRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'republish-rules'] });
      setIsDeleteDialogOpen(false);
      setSelectedId(null);
    },
  });

  const handleCreate = () => {
    setIsCreateModalOpen(true);
  };

  const handleEdit = (id: string) => {
    setSelectedId(id);
    setIsEditModalOpen(true);
  };

  const handleDelete = (id: string) => {
    setSelectedId(id);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (selectedId) {
      deleteMutation.mutate(selectedId);
    }
  };

  const selectedRule = republishRules.find((rule: any) => rule.id === selectedId);

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    );
  }

  if (error) {
    return (
      <Box>
        <Alert severity="error">Failed to load republish rules</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Republishing {serverName && `- ${serverName}`}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
        >
          Add Republish Rule
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Stream Name</TableCell>
              <TableCell>Destination URL</TableCell>
              <TableCell>Protocol</TableCell>
              <TableCell>Enabled</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {republishRules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="textSecondary">
                    No republish rules configured
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              republishRules.map((rule: any) => (
                <TableRow key={rule.id}>
                  <TableCell>{rule.stream_name}</TableCell>
                  <TableCell>
                    <Typography variant="body2" noWrap sx={{ maxWidth: 300 }}>
                      {rule.destination_url}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={rule.protocol} size="small" color="primary" />
                  </TableCell>
                  <TableCell>{rule.enabled ? 'Yes' : 'No'}</TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(rule.id)}
                      title="Edit"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(rule.id)}
                      title="Delete"
                      color="error"
                    >
                      <DeleteIcon />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Create Modal */}
      <Dialog
        open={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Add Republish Rule</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="republish-rule"
              onSubmit={createMutation.mutateAsync}
              submitLabel="Create"
              onCancel={() => setIsCreateModalOpen(false)}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog
        open={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedId(null);
        }}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Edit Republish Rule</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="republish-rule"
              defaultValues={selectedRule}
              onSubmit={updateMutation.mutateAsync}
              submitLabel="Save"
              onCancel={() => {
                setIsEditModalOpen(false);
                setSelectedId(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={isDeleteDialogOpen}
        onClose={() => {
          setIsDeleteDialogOpen(false);
          setSelectedId(null);
        }}
      >
        <DialogTitle>Confirm Delete</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to delete this republish rule?
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setIsDeleteDialogOpen(false);
              setSelectedId(null);
            }}
          >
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
