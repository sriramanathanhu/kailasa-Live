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
import type { Stream, StreamStatus, StreamType } from '@shared/types';

interface StreamListProps {
  streams: Stream[];
  onEdit: (stream: Stream) => void;
  onDelete: (stream: Stream) => void;
  onView: (stream: Stream) => void;
}

function getStatusColor(status: StreamStatus): 'success' | 'warning' {
  return status === 'ACTIVE' ? 'success' : 'warning';
}

function getTypeColor(type: StreamType): 'primary' | 'secondary' {
  return type === 'INGEST' ? 'primary' : 'secondary';
}

export function StreamList({ streams, onEdit, onDelete, onView }: StreamListProps) {
  if (streams.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        No streams configured. Click "Add Stream" to get started.
      </Box>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Created</TableCell>
            <TableCell>Updated</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {streams.map((stream) => (
            <TableRow key={stream.id} hover>
              <TableCell sx={{ fontWeight: 500 }}>{stream.name}</TableCell>
              <TableCell>
                <Chip label={stream.type} color={getTypeColor(stream.type)} size="small" />
              </TableCell>
              <TableCell>
                <Chip
                  label={stream.status}
                  color={getStatusColor(stream.status)}
                  size="small"
                />
              </TableCell>
              <TableCell>{new Date(stream.createdAt).toLocaleString()}</TableCell>
              <TableCell>{new Date(stream.updatedAt).toLocaleString()}</TableCell>
              <TableCell align="right">
                <Tooltip title="View Details">
                  <IconButton size="small" onClick={() => onView(stream)} color="primary">
                    <InfoIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(stream)} color="primary">
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => onDelete(stream)} color="error">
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
