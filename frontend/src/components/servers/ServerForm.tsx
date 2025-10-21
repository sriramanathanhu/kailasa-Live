import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert,
} from '@mui/material';
import { getErrorMessage } from '../../services/api';
import type { Server, ServerCreateInput, ServerUpdateInput } from '@shared/types';

/**
 * ServerForm Component
 * Form for creating and editing servers
 */

interface ServerFormProps {
  open: boolean;
  server?: Server | null;
  onClose: () => void;
  onSubmit: (data: ServerCreateInput | ServerUpdateInput) => Promise<void>;
  isSubmitting: boolean;
}

export function ServerForm({ open, server, onClose, onSubmit, isSubmitting }: ServerFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    hostname: '',
    port: 8082,
    username: '',
    password: '',
  });
  const [error, setError] = useState('');

  // Reset form when opening or changing server
  useEffect(() => {
    if (open) {
      if (server) {
        setFormData({
          name: server.name,
          hostname: server.hostname,
          port: server.port,
          username: '',
          password: '',
        });
      } else {
        setFormData({
          name: '',
          hostname: '',
          port: 8082,
          username: '',
          password: '',
        });
      }
      setError('');
    }
  }, [open, server]);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [field]: field === 'port' ? parseInt(e.target.value, 10) : e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      await onSubmit(formData);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{server ? 'Edit Server' : 'Add New Server'}</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TextField
            label="Name"
            fullWidth
            margin="normal"
            value={formData.name}
            onChange={handleChange('name')}
            required
            disabled={isSubmitting}
            placeholder="My Nimble Server"
          />

          <TextField
            label="Hostname"
            fullWidth
            margin="normal"
            value={formData.hostname}
            onChange={handleChange('hostname')}
            required
            disabled={isSubmitting}
            placeholder="nimble.example.com"
          />

          <TextField
            label="Port"
            type="number"
            fullWidth
            margin="normal"
            value={formData.port}
            onChange={handleChange('port')}
            required
            disabled={isSubmitting}
            inputProps={{ min: 1, max: 65535 }}
          />

          <TextField
            label="Username"
            fullWidth
            margin="normal"
            value={formData.username}
            onChange={handleChange('username')}
            required={!server}
            disabled={isSubmitting}
            placeholder={server ? 'Leave empty to keep current' : 'token'}
            helperText="For token auth, use 'token' as username"
          />

          <TextField
            label="Password / API Token"
            type="password"
            fullWidth
            margin="normal"
            value={formData.password}
            onChange={handleChange('password')}
            required={!server}
            disabled={isSubmitting}
            placeholder={server ? 'Leave empty to keep current' : 'management_token from nimble.conf'}
            helperText="Enter management_token from your Nimble configuration"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : server ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
