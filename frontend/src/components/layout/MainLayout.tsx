import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Box } from '@mui/material';
import { AppBar } from './AppBar';
import { Sidebar } from './Sidebar';

/**
 * Main Layout Component
 * Provides app structure with sidebar and app bar
 */

const SIDEBAR_WIDTH = 240;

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
        <Outlet />
      </Box>
    </Box>
  );
}
