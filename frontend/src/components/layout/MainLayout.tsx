import { useState } from 'react';
import { Outlet, useLocation, Link as RouterLink } from 'react-router-dom';
import { Box, Breadcrumbs, Link, Typography } from '@mui/material';
import { AppBar } from './AppBar';
import { Sidebar } from './Sidebar';
import { useServerContext } from '../../hooks/useServerContext';

/**
 * Main Layout Component
 * Provides app structure with sidebar and app bar
 */

const SIDEBAR_WIDTH = 240;

/**
 * AppBreadcrumbs Component
 * Shows navigation breadcrumbs: Home > ServerName > CurrentPage
 */
function AppBreadcrumbs() {
  const location = useLocation();
  const { serverName } = useServerContext();

  const pathParts = location.pathname.split('/').filter(Boolean);

  // Don't show breadcrumbs on dashboard
  if (pathParts.length === 0) {
    return null;
  }

  // Get the current page name
  const currentPage = pathParts[pathParts.length - 1];
  const pageTitle = currentPage
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <Breadcrumbs sx={{ mb: 2 }}>
      <Link component={RouterLink} to="/" underline="hover" color="inherit">
        Home
      </Link>
      {serverName && pathParts.includes('servers') && (
        <Link component={RouterLink} to="/servers" underline="hover" color="inherit">
          {serverName}
        </Link>
      )}
      {pathParts.length > 0 && pathParts[0] !== 'servers' && (
        <Typography color="text.primary">{pageTitle}</Typography>
      )}
      {pathParts.length > 2 && (
        <Typography color="text.primary">{pageTitle}</Typography>
      )}
    </Breadcrumbs>
  );
}

export function MainLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const handleSidebarToggle = () => {
    setSidebarOpen(!sidebarOpen);
  };

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar
        sidebarOpen={sidebarOpen}
        onSidebarToggle={handleSidebarToggle}
        sidebarWidth={SIDEBAR_WIDTH}
      />
      <Sidebar open={sidebarOpen} width={SIDEBAR_WIDTH} />
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          mt: 8,
          ml: sidebarOpen ? `${SIDEBAR_WIDTH}px` : 0,
          transition: (theme) =>
            theme.transitions.create(['margin'], {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.leavingScreen,
            }),
        }}
      >
        <AppBreadcrumbs />
        <Outlet />
      </Box>
    </Box>
  );
}
