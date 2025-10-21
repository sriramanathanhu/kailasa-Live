import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from './theme';
import { QueryProvider } from './providers/QueryProvider';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ServersPage } from './pages/ServersPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { StreamsPage } from './pages/StreamsPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { GlobalSettingsPage } from './pages/GlobalSettingsPage';
import { InterfacesPage } from './pages/InterfacesPage';
import { PullSettingsPage } from './pages/PullSettingsPage';
import { RepublishingPage } from './pages/RepublishingPage';
import { DVRPage } from './pages/DVRPage';

/**
 * Main Application Component
 * Handles routing and global providers
 */

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <QueryProvider>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<LoginPage />} />

            {/* Protected routes */}
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="servers" element={<ServersPage />} />

              {/* Server context routes - URL-based server selection */}
              <Route path="servers/:serverId">
                <Route path="settings" element={<GlobalSettingsPage />} />
                <Route path="applications" element={<ApplicationsPage />} />
                <Route path="streams" element={<StreamsPage />} />
                <Route path="interfaces" element={<InterfacesPage />} />
                <Route path="pull-settings" element={<PullSettingsPage />} />
                <Route path="republishing" element={<RepublishingPage />} />
                <Route path="dvr" element={<DVRPage />} />
              </Route>

              {/* Legacy routes (keep for backward compatibility) */}
              <Route path="streams" element={<StreamsPage />} />
              <Route path="monitoring" element={<div>Monitoring (Coming Soon)</div>} />
              <Route path="audit" element={<div>Audit Logs (Coming Soon)</div>} />
            </Route>

            {/* 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}

export default App;
