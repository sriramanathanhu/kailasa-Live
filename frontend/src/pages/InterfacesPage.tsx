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
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useServerContext } from '../hooks/useServerContext';
import { DynamicForm } from '../components/forms/DynamicForm';
import { useDynamicSchema } from '../hooks/useDynamicSchema';
import {
  fetchInterfaces,
  createInterface,
  updateInterface,
  deleteInterface,
} from '../services/api';

/**
 * Interfaces Page Component
 * Displays network interface configurations for the current server
 */
export function InterfacesPage() {
  const { serverId, serverName } = useServerContext();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  // Fetch interfaces
  const {
    data: interfaces = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['server', serverId, 'interfaces'],
    queryFn: () => fetchInterfaces(serverId!),
    enabled: !!serverId,
  });

  // Fetch schema for form
  const { data: schema, isLoading: schemaLoading } = useDynamicSchema('interface');

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: any) => createInterface(serverId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'interfaces'] });
      setIsCreateModalOpen(false);
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: any) => updateInterface(selectedId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'interfaces'] });
      setIsEditModalOpen(false);
      setSelectedId(null);
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInterface(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'interfaces'] });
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

  const selectedInterface = interfaces.find((iface: any) => iface.id === selectedId);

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
        <Alert severity="error">Failed to load interfaces</Alert>
      </Box>
    );
  }

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">
          Interfaces {serverName && `- ${serverName}`}
        </Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={handleCreate}
        >
          Add Interface
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>IP Address</TableCell>
              <TableCell>Enabled</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {interfaces.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} align="center">
                  <Typography color="textSecondary">
                    No interfaces configured
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              interfaces.map((iface: any) => (
                <TableRow key={iface.id}>
                  <TableCell>{iface.interface_name}</TableCell>
                  <TableCell>{iface.ip_address}</TableCell>
                  <TableCell>{iface.enabled ? 'Yes' : 'No'}</TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleEdit(iface.id)}
                      title="Edit"
                    >
                      <EditIcon />
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() => handleDelete(iface.id)}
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
        <DialogTitle>Add Interface</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="interface"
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
        <DialogTitle>Edit Interface</DialogTitle>
        <DialogContent>
          {schemaLoading ? (
            <Box display="flex" justifyContent="center" p={3}>
              <CircularProgress />
            </Box>
          ) : (
            <DynamicForm
              entityType="interface"
              defaultValues={selectedInterface}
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
            Are you sure you want to delete this interface?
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
