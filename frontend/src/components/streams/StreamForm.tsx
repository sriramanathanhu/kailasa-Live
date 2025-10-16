import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Button,
  Alert,
  MenuItem,
} from '@mui/material';
import { getErrorMessage } from '../../services/api';
import type { Stream, StreamCreateInput, StreamUpdateInput } from '@shared/types';

interface StreamFormProps {
  open: boolean;
  stream?: Stream | null;
  onClose: () => void;
  onSubmit: (data: StreamCreateInput | StreamUpdateInput) => Promise<void>;
  isSubmitting: boolean;
}

export function StreamForm({ open, stream, onClose, onSubmit, isSubmitting }: StreamFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    type: 'INGEST' as 'INGEST' | 'PUBLISH',
    status: 'INACTIVE' as 'ACTIVE' | 'INACTIVE',
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      if (stream) {
        setFormData({
          name: stream.name,
          type: stream.type,
          status: stream.status,
        });
      } else {
        setFormData({
          name: '',
          type: 'INGEST',
          status: 'INACTIVE',
        });
      }
      setError('');
    }
  }, [open, stream]);

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [field]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const submitData: any = stream
        ? { name: formData.name, status: formData.status }
        : { name: formData.name, type: formData.type };
      await onSubmit(submitData);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>{stream ? 'Edit Stream' : 'Add New Stream'}</DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}

          <TextField
            label="Stream Name"
            fullWidth
            margin="normal"
            value={formData.name}
            onChange={handleChange('name')}
            required
            disabled={isSubmitting}
            placeholder="stream-1"
            helperText="Unique stream name within the application"
          />

          {!stream && (
            <TextField
              select
              label="Stream Type"
              fullWidth
              margin="normal"
              value={formData.type}
              onChange={handleChange('type')}
              required
              disabled={isSubmitting}
            >
              <MenuItem value="INGEST">Ingest</MenuItem>
              <MenuItem value="PUBLISH">Publish</MenuItem>
            </TextField>
          )}

          {stream && (
            <TextField
              select
              label="Status"
              fullWidth
              margin="normal"
              value={formData.status}
              onChange={handleChange('status')}
              disabled={isSubmitting}
            >
              <MenuItem value="ACTIVE">Active</MenuItem>
              <MenuItem value="INACTIVE">Inactive</MenuItem>
            </TextField>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : stream ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
