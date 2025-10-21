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
  fetchPullRules,
  createPullRule,
  updatePullRule,
  deletePullRule,
} from '../services/api';

/**
 * Pull Settings Page Component
 * Displays stream ingestion rules for the current server
 */
export function PullSettingsPage() {
  const { serverId, serverName } = useServerContext();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch pull rules
  const {
    data: pullRules = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['server', serverId, 'pull-rules'],
    queryFn: () => fetchPullRules(serverId!),
    enabled: !!serverId,
  });

  // Fetch schema for form
  const { data: schema, isLoading: schemaLoading } = useDynamicSchema('pull-rule');

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => createPullRule(serverId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'pull-rules'] });
      setIsCreateModalOpen(false);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => updatePullRule(selectedId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'pull-rules'] });
      setIsEditModalOpen(false);
      setSelectedId(null);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deletePullRule(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'pull-rules'] });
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

  const selectedRule = pullRules.find((rule: any) => rule.id === selectedId);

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
        <Alert severity="error">Failed to load pull rules</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Pull Settings {serverName && `- ${serverName}`}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
        >
          Add Pull Rule
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Stream Name</TableCell>
              <TableCell>Source URL</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Enabled</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {pullRules.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography color="textSecondary">
                    No pull rules configured
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              pullRules.map((rule: any) => (
                <TableRow key={rule.id}>
                  <TableCell>{rule.stream_name}</TableCell>
                  <TableCell>
                    <Typography variant="body2" noWrap sx={{ maxWidth: 300 }}>
                      {rule.source_url}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Chip label={rule.priority} size="small" />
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
        <DialogTitle>Add Pull Rule</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="pull-rule"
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
        <DialogTitle>Edit Pull Rule</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="pull-rule"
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
            Are you sure you want to delete this pull rule?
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
