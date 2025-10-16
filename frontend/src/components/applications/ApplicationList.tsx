import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
  Box,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import InfoIcon from '@mui/icons-material/Info';
import type { Application, ApplicationStatus } from '@shared/types';

/**
 * ApplicationList Component
 * Displays list of applications in a table
 */

interface ApplicationListProps {
  applications: Application[];
  onEdit: (application: Application) => void;
  onDelete: (application: Application) => void;
  onView: (application: Application) => void;
}

function getStatusColor(status: ApplicationStatus): 'success' | 'error' | 'warning' {
  switch (status) {
    case 'ACTIVE':
      return 'success';
    case 'ERROR':
      return 'error';
    case 'INACTIVE':
      return 'warning';
    default:
      return 'warning';
  }
}

function getStatusLabel(status: ApplicationStatus): string {
  switch (status) {
    case 'ACTIVE':
      return 'Active';
    case 'INACTIVE':
      return 'Inactive';
    case 'ERROR':
      return 'Error';
    default:
      return status;
  }
}

export function ApplicationList({
  applications,
  onEdit,
  onDelete,
  onView,
}: ApplicationListProps) {
  if (applications.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        No applications configured. Click "Add Application" to get started.
      </Box>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Description</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Created</TableCell>
            <TableCell>Updated</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {applications.map((app) => (
            <TableRow key={app.id} hover>
              <TableCell sx={{ fontWeight: 500 }}>{app.name}</TableCell>
              <TableCell>{app.description || '-'}</TableCell>
              <TableCell>
                <Chip
                  label={getStatusLabel(app.status)}
                  color={getStatusColor(app.status)}
                  size="small"
                />
              </TableCell>
              <TableCell>{new Date(app.createdAt).toLocaleString()}</TableCell>
              <TableCell>{new Date(app.updatedAt).toLocaleString()}</TableCell>
              <TableCell align="right">
                <Tooltip title="View Details">
                  <IconButton size="small" onClick={() => onView(app)} color="primary">
                    <InfoIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(app)} color="primary">
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => onDelete(app)} color="error">
                    <DeleteIcon />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
