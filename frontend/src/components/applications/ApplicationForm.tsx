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
import type { Application, ApplicationCreateInput, ApplicationUpdateInput, ApplicationStatus } from '@shared/types';

/**
 * ApplicationForm Component
 * Form for creating and editing applications
 */

interface ApplicationFormProps {
  open: boolean;
  application?: Application | null;
  onClose: () => void;
  onSubmit: (data: ApplicationCreateInput | ApplicationUpdateInput) => Promise<void>;
  isSubmitting: boolean;
}

export function ApplicationForm({
  open,
  application,
  onClose,
  onSubmit,
  isSubmitting,
}: ApplicationFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    status: 'INACTIVE' as ApplicationStatus,
  });
  const [error, setError] = useState('');

  // Reset form when opening or changing application
  useEffect(() => {
    if (open) {
      if (application) {
        setFormData({
          name: application.name,
          description: application.description || '',
          status: application.status,
        });
      } else {
        setFormData({
          name: '',
          description: '',
          status: 'INACTIVE' as ApplicationStatus,
        });
      }
      setError('');
    }
  }, [open, application]);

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
      // Don't send status on create, only on update
      const submitData = application
        ? formData
        : { name: formData.name, description: formData.description };
      await onSubmit(submitData);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {application ? 'Edit Application' : 'Add New Application'}
        </DialogTitle>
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
            placeholder="live-stream"
            helperText="Application name (e.g., live-stream, vod, etc.)"
          />

          <TextField
            label="Description"
            fullWidth
            margin="normal"
            value={formData.description}
            onChange={handleChange('description')}
            disabled={isSubmitting}
            multiline
            rows={3}
            placeholder="Description of this application"
          />

          {application && (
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
              <MenuItem value="ERROR">Error</MenuItem>
            </TextField>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : application ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
