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
import RefreshIcon from '@mui/icons-material/Refresh';
import type { Server, ConnectionStatus } from '@shared/types';

/**
 * ServerList Component
 * Displays list of servers in a table
 */

interface ServerListProps {
  servers: Server[];
  onEdit: (server: Server) => void;
  onDelete: (server: Server) => void;
  onTestConnection: (server: Server) => void;
}

function getStatusColor(status: ConnectionStatus): 'success' | 'error' | 'warning' | 'default' {
  switch (status) {
    case 'CONNECTED':
      return 'success';
    case 'ERROR':
    case 'DISCONNECTED':
      return 'error';
    case 'PENDING':
      return 'warning';
    default:
      return 'default';
  }
}

function getStatusLabel(status: ConnectionStatus): string {
  switch (status) {
    case 'CONNECTED':
      return 'Connected';
    case 'DISCONNECTED':
      return 'Disconnected';
    case 'ERROR':
      return 'Error';
    case 'PENDING':
      return 'Pending';
    default:
      return status;
  }
}

export function ServerList({ servers, onEdit, onDelete, onTestConnection }: ServerListProps) {
  if (servers.length === 0) {
    return (
      <Box sx={{ textAlign: 'center', py: 4 }}>
        No servers configured. Click "Add Server" to get started.
      </Box>
    );
  }

  return (
    <TableContainer component={Paper}>
      <Table>
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Hostname</TableCell>
            <TableCell>Port</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Last Check</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {servers.map((server) => (
            <TableRow key={server.id} hover>
              <TableCell>{server.name}</TableCell>
              <TableCell>{server.hostname}</TableCell>
              <TableCell>{server.port}</TableCell>
              <TableCell>
                <Chip
                  label={getStatusLabel(server.connectionStatus)}
                  color={getStatusColor(server.connectionStatus)}
                  size="small"
                />
                {server.healthCheckError && (
                  <Tooltip title={server.healthCheckError}>
                    <span style={{ marginLeft: 8, cursor: 'help' }}>ⓘ</span>
                  </Tooltip>
                )}
              </TableCell>
              <TableCell>
                {server.lastHealthCheck
                  ? new Date(server.lastHealthCheck).toLocaleString()
                  : 'Never'}
              </TableCell>
              <TableCell align="right">
                <Tooltip title="Test Connection">
                  <IconButton
                    size="small"
                    onClick={() => onTestConnection(server)}
                    color="primary"
                  >
                    <RefreshIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Edit">
                  <IconButton size="small" onClick={() => onEdit(server)} color="primary">
                    <EditIcon />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Delete">
                  <IconButton size="small" onClick={() => onDelete(server)} color="error">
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
