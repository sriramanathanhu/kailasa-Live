import { Drawer, Toolbar } from '@mui/material';
import { NavigationMenu } from './NavigationMenu';

/**
 * Sidebar Component
 * Navigation sidebar with dynamic server-context menu
 */

interface SidebarProps {
  open: boolean;
  width: number;
}

export function Sidebar({ open, width }: SidebarProps) {
  return (
    <Drawer
      variant="persistent"
      open={open}
      sx={{
        width: width,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: width,
          boxSizing: 'border-box',
        },
      }}
    >
      <Toolbar />
      <NavigationMenu />
    </Drawer>
  );
}
