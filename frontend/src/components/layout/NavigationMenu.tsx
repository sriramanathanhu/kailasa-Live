import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Box,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  Dns as ServersIcon,
  Settings as SettingsIcon,
  Apps as AppsIcon,
  NetworkCheck as NetworkCheckIcon,
  GetApp as GetAppIcon,
  Publish as PublishIcon,
  Videocam as VideocamIcon,
  OndemandVideo as StreamIcon,
  VideoLibrary as DVRIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useServerContext } from '../../hooks/useServerContext';

/**
 * NavigationMenu Component
 * Displays navigation menu with conditional server-context routes
 */

interface MenuItemConfig {
  label: string;
  path: string;
  icon: React.ReactElement;
  requiresServerContext: boolean;
}

const MENU_ITEMS: MenuItemConfig[] = [
  { label: 'Dashboard', path: '/', icon: <DashboardIcon />, requiresServerContext: false },
  { label: 'Servers', path: '/servers', icon: <ServersIcon />, requiresServerContext: false },
];

const SERVER_CONTEXT_ITEMS: MenuItemConfig[] = [
  { label: 'Global Settings', path: 'settings', icon: <SettingsIcon />, requiresServerContext: true },
  { label: 'Applications', path: 'applications', icon: <AppsIcon />, requiresServerContext: true },
  { label: 'Streams', path: 'streams', icon: <StreamIcon />, requiresServerContext: true },
  { label: 'Interfaces', path: 'interfaces', icon: <NetworkCheckIcon />, requiresServerContext: true },
  { label: 'Pull Settings', path: 'pull-settings', icon: <GetAppIcon />, requiresServerContext: true },
  { label: 'Republishing', path: 'republishing', icon: <PublishIcon />, requiresServerContext: true },
  { label: 'DVR', path: 'dvr', icon: <DVRIcon />, requiresServerContext: true },
];

export function NavigationMenu() {
  const navigate = useNavigate();
  const location = useLocation();
  const { serverId } = useServerContext();

  const handleNavigate = (path: string, requiresServerContext: boolean) => {
    if (requiresServerContext && serverId) {
      navigate(`/servers/${serverId}/${path}`);
    } else {
      navigate(path);
    }
  };

  const isActive = (path: string, requiresServerContext: boolean): boolean => {
    if (requiresServerContext && serverId) {
      return location.pathname === `/servers/${serverId}/${path}`;
    }
    return location.pathname === path;
  };

  return (
    <Box sx={{ width: '100%' }}>
      <List>
        {MENU_ITEMS.map((item) => (
          <ListItem key={item.path} disablePadding>
            <ListItemButton
              selected={isActive(item.path, item.requiresServerContext)}
              onClick={() => handleNavigate(item.path, item.requiresServerContext)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText primary={item.label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      {/* Server Context Routes - only shown when server is selected */}
      {serverId && (
        <>
          <Divider sx={{ my: 1 }} />
          <List>
            {SERVER_CONTEXT_ITEMS.map((item) => (
              <ListItem key={item.path} disablePadding>
                <ListItemButton
                  selected={isActive(item.path, item.requiresServerContext)}
                  onClick={() => handleNavigate(item.path, item.requiresServerContext)}
                >
                  <ListItemIcon>{item.icon}</ListItemIcon>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </>
      )}
    </Box>
  );
}
