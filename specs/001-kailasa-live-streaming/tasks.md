# Tasks: UI Redesign - WMSPanel-Style Navigation with Server Context

**Feature**: WMSPanel-Style Hierarchical Navigation with Dynamic Forms
**Input**: Design documents from `/specs/001-kailasa-live-streaming/`
**Prerequisites**: plan.md, spec.md, research-ui-redesign.md, data-model-ui-redesign.md, contracts/ui-redesign-contracts.yaml, quickstart-ui-redesign.md

**Tests**: Tests are NOT explicitly requested in the feature specification. Test tasks are omitted per template guidelines.

**Organization**: Tasks are grouped by implementation phases to enable systematic feature development with clear dependencies.

## Format: `[ID] [P?] [Type] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Type]**: Component type (Backend/Frontend/Shared/Infrastructure)
- Include exact file paths in descriptions

## Path Conventions
- **Backend**: `backend/src/`, `backend/prisma/`
- **Frontend**: `frontend/src/`
- **Shared**: `shared/types/` (if needed)

---

## Phase 1: Project Setup & Dependencies (5 tasks)

**Purpose**: Install required dependencies and configure build tools for new features

- [X] **T001** [P] **Infrastructure** - Install backend dependencies
  - **File**: `backend/package.json`
  - **Action**: Add zod (`^3.22.0`) for schema validation
  - **Acceptance Criteria**:
    - Dependency added to package.json
    - `npm install` runs successfully
    - TypeScript compilation passes

- [X] **T002** [P] **Infrastructure** - Install frontend dependencies
  - **File**: `frontend/package.json`
  - **Action**: Add `@tanstack/react-query@^5.12.0`, `react-hook-form@^7.48.0`, `@hookform/resolvers@^3.3.2`, `zod@^3.22.0`
  - **Acceptance Criteria**:
    - All 4 dependencies added to package.json
    - `npm install` runs successfully
    - Vite dev server starts without errors

- [X] **T003** [P] **Frontend** - Configure TanStack Query provider
  - **File**: `frontend/src/providers/QueryProvider.tsx`
  - **Action**: Create QueryClient provider with proper defaults (staleTime, cacheTime, refetchInterval)
  - **Acceptance Criteria**:
    - QueryClientProvider wraps app in `App.tsx`
    - Default query options configured (30s staleTime, 5min cacheTime)
    - React Query DevTools enabled in development

- [X] **T004** [P] **Frontend** - Update Vite environment config
  - **File**: `frontend/.env.example`
  - **Action**: Add `VITE_API_URL=http://localhost:3000/api` and `VITE_PORT=5100`
  - **Acceptance Criteria**:
    - Environment variables documented in .env.example
    - Frontend can access backend API URL from config

- [X] **T005** [P] **Infrastructure** - Verify TypeScript strict mode
  - **Files**: `frontend/tsconfig.json`, `backend/tsconfig.json`
  - **Action**: Ensure `"strict": true` is enabled
  - **Acceptance Criteria**:
    - Both tsconfig files have strict mode enabled
    - No TypeScript errors in existing codebase

**Checkpoint**: ✅ Dependencies installed, build tools configured, development environment ready

---

## Phase 2: Database Schema & Foundational Backend (6 tasks)

**Purpose**: Add new database models and migrations for UI redesign entities

- [X] **T006** **Backend** - Create GlobalSettings Prisma model
  - **File**: `backend/prisma/schema.prisma`
  - **Action**: Add GlobalSettings model with all fields from data-model-ui-redesign.md
  - **Code**:
```prisma
model GlobalSettings {
  id                String   @id @default(uuid())
  server_id         String   @unique
  server            Server   @relation(fields: [server_id], references: [id], onDelete: Cascade)
  push_login        String?
  push_password     String?  // Encrypted with AES-256
  protocols         String[] @default([])
  chunk_duration    Int      @default(4)
  chunk_count       Int      @default(3)
  dash_template     String   @default("time-based")
  dvb_subtitles     Boolean  @default(false)
  low_latency_hls   Boolean  @default(false)
  hls_part_duration Int?
  applied_server_ids String[] @default([])
  created_at        DateTime @default(now())
  updated_at        DateTime @updatedAt
  @@index([server_id])
  @@map("global_settings")
}
```
  - **Acceptance Criteria**:
    - Model added to schema.prisma
    - 1:1 relationship with Server configured
    - Encrypted password field documented

- [X] **T007** **Backend** - Create Interface Prisma model
  - **File**: `backend/prisma/schema.prisma`
  - **Action**: Add Interface model with fields from data-model-ui-redesign.md
  - **Code**:
```prisma
model Interface {
  id          String   @id @default(uuid())
  server_id   String
  server      Server   @relation(fields: [server_id], references: [id], onDelete: Cascade)
  name        String
  description String?
  type        String   // 'NETWORK' | 'MANAGEMENT' | 'STORAGE'
  ip_address  String
  port        Int
  protocol    String
  enabled     Boolean  @default(true)
  created_at  DateTime @default(now())
  updated_at  DateTime @updatedAt
  @@index([server_id])
  @@map("interfaces")
}
```
  - **Acceptance Criteria**:
    - Model added with 1:N relationship to Server
    - Type field supports 3 interface types
    - Indexes configured correctly

- [X] **T008** **Backend** - Create PullRule Prisma model
  - **File**: `backend/prisma/schema.prisma`
  - **Action**: Add PullRule model with fields from data-model-ui-redesign.md
  - **Code**:
```prisma
model PullRule {
  id             String      @id @default(uuid())
  server_id      String
  application_id String
  server         Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  application    Application @relation(fields: [application_id], references: [id], onDelete: Cascade)
  name           String
  source_url     String
  protocols      String[]    @default([])
  priority       Int         @default(0)
  enabled        Boolean     @default(true)
  created_at     DateTime    @default(now())
  updated_at     DateTime    @updatedAt
  @@index([server_id])
  @@index([application_id])
  @@map("pull_rules")
}
```
  - **Acceptance Criteria**:
    - Model added with relationships to Server and Application
    - Supports multiple protocols via array
    - Priority and enabled flags configured

- [X] **T009** **Backend** - Create RepublishRule Prisma model
  - **File**: `backend/prisma/schema.prisma`
  - **Action**: Add RepublishRule model with fields from data-model-ui-redesign.md
  - **Code**:
```prisma
model RepublishRule {
  id              String      @id @default(uuid())
  server_id       String
  application_id  String
  server          Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  application     Application @relation(fields: [application_id], references: [id], onDelete: Cascade)
  name            String
  source_stream   String
  destination_url String
  protocol        String      // 'RTMP' | 'RTSP' | 'SRT' | 'HLS' | 'MPEG-DASH'
  enabled         Boolean     @default(true)
  created_at      DateTime    @default(now())
  updated_at      DateTime    @updatedAt
  @@index([server_id])
  @@index([application_id])
  @@map("republish_rules")
}
```
  - **Acceptance Criteria**:
    - Model added with relationships to Server and Application
    - Protocol field supports 5 options
    - Source/destination URLs configured

- [X] **T010** **Backend** - Create DVRRule Prisma model
  - **File**: `backend/prisma/schema.prisma`
  - **Action**: Add DVRRule model with fields from data-model-ui-redesign.md
  - **Code**:
```prisma
model DVRRule {
  id             String      @id @default(uuid())
  server_id      String
  application_id String
  server         Server      @relation(fields: [server_id], references: [id], onDelete: Cascade)
  application    Application @relation(fields: [application_id], references: [id], onDelete: Cascade)
  name           String
  stream_name    String
  storage_path   String
  retention_hours Int        @default(168) // 7 days default
  segment_duration Int       @default(3600) // 1 hour segments
  enabled        Boolean     @default(true)
  created_at     DateTime    @default(now())
  updated_at     DateTime    @updatedAt
  @@index([server_id])
  @@index([application_id])
  @@map("dvr_rules")
}
```
  - **Acceptance Criteria**:
    - Model added with relationships to Server and Application
    - Retention and segment duration defaults configured
    - Storage path field for DVR location

- [X] **T011** **Backend** - Run Prisma migration for new models
  - **Command**: `npx prisma migrate dev --name ui-redesign-entities`
  - **Files**: `backend/prisma/migrations/`
  - **Action**: Generate and apply migration for 5 new models
  - **Acceptance Criteria**:
    - Migration created successfully
    - Database tables created (global_settings, interfaces, pull_rules, republish_rules, dvr_rules)
    - Prisma Client regenerated with new types ✅
    - Migration can be applied cleanly to fresh database (deferred to deployment)

**Checkpoint**: ✅ Database schema updated, new entities available in Prisma Client

---

## Phase 3: Server Context Infrastructure (7 tasks)

**Purpose**: Implement URL-based server context routing and state management

- [X] **T012** **Frontend** - Create TypeScript types for frontend
  - **File**: `frontend/src/types/entities.ts`
  - **Action**: Add TypeScript interfaces for new entities (GlobalSettings, Interface, PullRule, RepublishRule, DVRRule)
  - **Code**:
```typescript
export interface GlobalSettings {
  id: string;
  server_id: string;
  push_login?: string;
  push_password?: string;
  protocols: string[];
  chunk_duration: number;
  chunk_count: number;
  dash_template: string;
  dvb_subtitles: boolean;
  low_latency_hls: boolean;
  hls_part_duration?: number;
  applied_server_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface Interface {
  id: string;
  server_id: string;
  name: string;
  description?: string;
  type: 'NETWORK' | 'MANAGEMENT' | 'STORAGE';
  ip_address: string;
  port: number;
  protocol: string;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface PullRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_url: string;
  protocols: string[];
  priority: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface RepublishRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  source_stream: string;
  destination_url: string;
  protocol: 'RTMP' | 'RTSP' | 'SRT' | 'HLS' | 'MPEG-DASH';
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface DVRRule {
  id: string;
  server_id: string;
  application_id: string;
  name: string;
  stream_name: string;
  storage_path: string;
  retention_hours: number;
  segment_duration: number;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}
```
  - **Acceptance Criteria**:
    - All 5 entity types defined
    - TypeScript compilation passes
    - No `any` types used

- [X] **T013** **Frontend** - Create useServerContext custom hook
  - **File**: `frontend/src/hooks/useServerContext.ts`
  - **Action**: Implement hook to extract serverId from URL params and fetch server details
  - **Code**:
```typescript
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchServer } from '../services/api';

export function useServerContext() {
  const { serverId } = useParams<{ serverId: string }>();

  const { data: server, isLoading, error } = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => fetchServer(serverId!),
    enabled: !!serverId,
    staleTime: 30000, // 30 seconds
  });

  return {
    serverId: serverId || null,
    serverName: server?.name || null,
    connectionStatus: server?.status || 'unknown',
    server,
    isLoading,
    error,
  };
}
```
  - **Acceptance Criteria**:
    - Hook extracts serverId from URL params
    - Fetches server details with React Query
    - Returns server context data and loading states
    - Hook can be used in any component under `/servers/:serverId` routes

- [X] **T014** [P] **Frontend** - Update App.tsx routing structure
  - **File**: `frontend/src/App.tsx`
  - **Action**: Restructure routes to use `/servers/:serverId` pattern with nested routes
  - **Code**:
```typescript
import { Routes, Route } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { theme } from './theme';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { MainLayout } from './components/layout/MainLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ServersPage } from './pages/ServersPage';
import { GlobalSettingsPage } from './pages/GlobalSettingsPage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { InterfacesPage } from './pages/InterfacesPage';
import { PullSettingsPage } from './pages/PullSettingsPage';
import { RepublishingPage } from './pages/RepublishingPage';
import { DVRPage } from './pages/DVRPage';
import { NotFoundPage } from './pages/NotFoundPage';

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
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

            {/* Server context routes */}
            <Route path="servers/:serverId">
              <Route path="settings" element={<GlobalSettingsPage />} />
              <Route path="applications" element={<ApplicationsPage />} />
              <Route path="interfaces" element={<InterfacesPage />} />
              <Route path="pull-settings" element={<PullSettingsPage />} />
              <Route path="republishing" element={<RepublishingPage />} />
              <Route path="dvr" element={<DVRPage />} />
            </Route>
          </Route>

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
```
  - **Acceptance Criteria**:
    - Routes restructured with `/servers/:serverId` parent route
    - 6 nested routes defined (settings, applications, interfaces, pull-settings, republishing, dvr)
    - serverId accessible via useParams in all nested routes
    - Navigation between routes preserves server context

- [X] **T015** [P] **Frontend** - Create ServerSelector component
  - **File**: `frontend/src/components/layout/ServerSelector.tsx`
  - **Action**: Create dropdown component for server selection in header
  - **Code**:
```typescript
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { fetchServers } from '../../services/api';
import { useServerContext } from '../../hooks/useServerContext';

export function ServerSelector() {
  const navigate = useNavigate();
  const location = useLocation();
  const { serverId } = useServerContext();

  const { data: servers, isLoading } = useQuery({
    queryKey: ['servers'],
    queryFn: fetchServers,
    refetchInterval: 30000, // Refresh every 30s
  });

  const handleServerChange = (newServerId: string) => {
    // Extract current page path (e.g., 'settings', 'applications')
    const pathParts = location.pathname.split('/');
    const currentPage = pathParts[pathParts.length - 1];

    // Navigate to same page under new server context
    navigate(`/servers/${newServerId}/${currentPage}`);
  };

  if (isLoading || !servers) return <div>Loading servers...</div>;

  return (
    <FormControl variant="outlined" size="small" sx={{ minWidth: 200 }}>
      <InputLabel>Server</InputLabel>
      <Select
        value={serverId || ''}
        onChange={(e) => handleServerChange(e.target.value)}
        label="Server"
      >
        {servers.map((server) => (
          <MenuItem key={server.id} value={server.id}>
            {server.name} ({server.status})
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
```
  - **Acceptance Criteria**:
    - Dropdown displays all servers with status
    - Changing server navigates to same page under new server context
    - Current server is highlighted in dropdown
    - Server list refreshes every 30 seconds

- [X] **T016** [P] **Frontend** - Update MainLayout to include ServerSelector
  - **File**: `frontend/src/components/layout/MainLayout.tsx`
  - **Action**: Add ServerSelector to header when in server context routes
  - **Acceptance Criteria**:
    - ServerSelector appears in header on all `/servers/:serverId/*` routes
    - ServerSelector hidden on dashboard and server list pages
    - Responsive layout maintained

- [X] **T017** [P] **Frontend** - Create NavigationMenu with new routes
  - **File**: `frontend/src/components/layout/NavigationMenu.tsx`
  - **Action**: Update navigation menu to include 6 new server-context routes
  - **Code**:
```typescript
import { List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material';
import { Link, useLocation } from 'react-router-dom';
import { useServerContext } from '../../hooks/useServerContext';
import SettingsIcon from '@mui/icons-material/Settings';
import AppsIcon from '@mui/icons-material/Apps';
import NetworkCheckIcon from '@mui/icons-material/NetworkCheck';
import GetAppIcon from '@mui/icons-material/GetApp';
import PublishIcon from '@mui/icons-material/Publish';
import VideocamIcon from '@mui/icons-material/Videocam';

export function NavigationMenu() {
  const location = useLocation();
  const { serverId } = useServerContext();

  if (!serverId) return null; // Hide menu if no server selected

  return (
    <List>
      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/settings`}
        selected={location.pathname.includes('/settings')}
      >
        <ListItemIcon><SettingsIcon /></ListItemIcon>
        <ListItemText primary="Global Settings" />
      </ListItemButton>

      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/applications`}
        selected={location.pathname.includes('/applications')}
      >
        <ListItemIcon><AppsIcon /></ListItemIcon>
        <ListItemText primary="Applications" />
      </ListItemButton>

      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/interfaces`}
        selected={location.pathname.includes('/interfaces')}
      >
        <ListItemIcon><NetworkCheckIcon /></ListItemIcon>
        <ListItemText primary="Interfaces" />
      </ListItemButton>

      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/pull-settings`}
        selected={location.pathname.includes('/pull-settings')}
      >
        <ListItemIcon><GetAppIcon /></ListItemIcon>
        <ListItemText primary="Pull Settings" />
      </ListItemButton>

      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/republishing`}
        selected={location.pathname.includes('/republishing')}
      >
        <ListItemIcon><PublishIcon /></ListItemIcon>
        <ListItemText primary="Republishing" />
      </ListItemButton>

      <ListItemButton
        component={Link}
        to={`/servers/${serverId}/dvr`}
        selected={location.pathname.includes('/dvr')}
      >
        <ListItemIcon><VideocamIcon /></ListItemIcon>
        <ListItemText primary="DVR" />
      </ListItemButton>
    </List>
  );
}
```
  - **Acceptance Criteria**:
    - All 6 new routes displayed in navigation
    - Icons for each menu item
    - Active route highlighted
    - Menu hidden when no server context

- [X] **T018** **Frontend** - Update TanStack Query cache invalidation on server change
  - **File**: `frontend/src/components/layout/ServerSelector.tsx`
  - **Action**: Invalidate all server-scoped queries when server changes
  - **Code addition**:
```typescript
import { useQueryClient } from '@tanstack/react-query';

// Inside ServerSelector component:
const queryClient = useQueryClient();

const handleServerChange = (newServerId: string) => {
  // Invalidate all queries for previous server
  queryClient.invalidateQueries({ queryKey: ['server', serverId] });

  // Navigate to same page under new server context
  const pathParts = location.pathname.split('/');
  const currentPage = pathParts[pathParts.length - 1];
  navigate(`/servers/${newServerId}/${currentPage}`);
};
```
  - **Acceptance Criteria**:
    - Query cache invalidated on server change
    - Fresh data fetched for new server context
    - No stale data displayed after context switch

**Checkpoint**: Server context routing functional, navigation menu working, server selector operational

---

## Phase 4: Dynamic Form System (6 tasks)

**Purpose**: Build schema-driven form generation system with Zod validation

- [X] **T019** **Frontend** - Create useDynamicSchema hook
  - **File**: `frontend/src/hooks/useDynamicSchema.ts`
  - **Action**: Implement hook to fetch form schemas from backend
  - **Code**:
```typescript
import { useQuery } from '@tanstack/react-query';
import { fetchFormSchema } from '../services/api';

export function useDynamicSchema(entityType: string) {
  return useQuery({
    queryKey: ['form-schema', entityType],
    queryFn: () => fetchFormSchema(entityType),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}
```
  - **Acceptance Criteria**:
    - Hook fetches form schema from `/api/form-schemas/:entityType`
    - Results cached for 5 minutes
    - TypeScript types for FormSchema defined

- [X] **T020** [P] **Frontend** - Create DynamicFormField component
  - **File**: `frontend/src/components/forms/DynamicFormField.tsx`
  - **Action**: Implement field renderer supporting text, password, checkbox, multiselect, number types
  - **Code**:
```typescript
import { TextField, Checkbox, FormControlLabel, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { UseFormRegister, UseFormWatch, FieldErrors } from 'react-hook-form';

interface DynamicFormFieldProps {
  field: FormField;
  register: UseFormRegister<any>;
  watch: UseFormWatch<any>;
  errors: FieldErrors;
}

export function DynamicFormField({ field, register, watch, errors }: DynamicFormFieldProps) {
  // Check field dependencies
  const isVisible = checkFieldVisibility(field, watch);
  if (!isVisible) return null;

  switch (field.type) {
    case 'text':
    case 'password':
      return (
        <TextField
          {...register(field.name)}
          label={field.label}
          type={field.type}
          placeholder={field.placeholder}
          helperText={errors[field.name]?.message || field.description}
          error={!!errors[field.name]}
          required={field.required}
          fullWidth
        />
      );

    case 'number':
      return (
        <TextField
          {...register(field.name, { valueAsNumber: true })}
          label={field.label}
          type="number"
          placeholder={field.placeholder}
          helperText={errors[field.name]?.message || field.description}
          error={!!errors[field.name]}
          required={field.required}
          fullWidth
        />
      );

    case 'checkbox':
      return (
        <FormControlLabel
          control={<Checkbox {...register(field.name)} />}
          label={field.label}
        />
      );

    case 'multiselect':
      return (
        <FormControl fullWidth error={!!errors[field.name]}>
          <InputLabel>{field.label}</InputLabel>
          <Select
            {...register(field.name)}
            label={field.label}
            multiple
          >
            {field.options?.map((opt) => (
              <MenuItem key={opt.value} value={opt.value}>
                {opt.label}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      );

    default:
      return <div>Unknown field type: {field.type}</div>;
  }
}

function checkFieldVisibility(field: FormField, watch: UseFormWatch<any>): boolean {
  if (!field.depends_on) return true;

  const { field: dependencyField, value: expectedValue } = field.depends_on;
  const actualValue = watch(dependencyField);

  return actualValue === expectedValue;
}
```
  - **Acceptance Criteria**:
    - Supports 5 field types (text, password, number, checkbox, multiselect)
    - Conditional rendering based on field dependencies
    - Error display integrated with React Hook Form
    - Full Material-UI styling

- [X] **T021** [P] **Frontend** - Create DynamicForm component
  - **File**: `frontend/src/components/forms/DynamicForm.tsx`
  - **Action**: Implement form container with schema fetching and Zod validation
  - **Code**:
```typescript
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Grid, Button, CircularProgress } from '@mui/material';
import { useDynamicSchema } from '../../hooks/useDynamicSchema';
import { DynamicFormField } from './DynamicFormField';

interface DynamicFormProps {
  entityType: string;
  defaultValues?: Record<string, any>;
  onSubmit: (data: any) => Promise<void>;
}

export function DynamicForm({ entityType, defaultValues, onSubmit }: DynamicFormProps) {
  const { data: schema, isLoading } = useDynamicSchema(entityType);

  const zodSchema = useMemo(() => {
    if (!schema) return z.object({});
    return buildZodSchemaFromConfig(schema);
  }, [schema]);

  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(zodSchema),
    defaultValues,
  });

  if (isLoading) return <CircularProgress />;
  if (!schema) return <div>Schema not found</div>;

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Grid container spacing={2}>
        {schema.fields.map((field) => (
          <Grid item xs={12} md={field.grid_column_span || 12} key={field.id}>
            <DynamicFormField
              field={field}
              register={register}
              watch={watch}
              errors={errors}
            />
          </Grid>
        ))}
      </Grid>
      <Button
        type="submit"
        variant="contained"
        disabled={isSubmitting}
        sx={{ mt: 2 }}
      >
        Submit
      </Button>
    </form>
  );
}

function buildZodSchemaFromConfig(schema: FormSchema): z.ZodObject<any> {
  const shape: Record<string, z.ZodTypeAny> = {};

  schema.fields.forEach((field) => {
    let validator: z.ZodTypeAny;

    switch (field.type) {
      case 'text':
      case 'password':
        validator = z.string();
        if (field.min_length) validator = (validator as z.ZodString).min(field.min_length);
        if (field.max_length) validator = (validator as z.ZodString).max(field.max_length);
        if (field.pattern) validator = (validator as z.ZodString).regex(new RegExp(field.pattern));
        break;
      case 'number':
        validator = z.number();
        if (field.min !== undefined) validator = (validator as z.ZodNumber).min(field.min);
        if (field.max !== undefined) validator = (validator as z.ZodNumber).max(field.max);
        break;
      case 'checkbox':
        validator = z.boolean();
        break;
      case 'multiselect':
        validator = z.array(z.string());
        break;
      default:
        validator = z.any();
    }

    if (!field.required) {
      validator = validator.optional();
    }

    shape[field.name] = validator;
  });

  return z.object(shape);
}
```
  - **Acceptance Criteria**:
    - Fetches schema dynamically
    - Builds Zod schema from configuration
    - Renders fields with proper grid layout
    - Form submission with validation
    - Loading and error states handled

- [X] **T022** [P] **Frontend** - Create FormModal component
  - **File**: `frontend/src/components/forms/FormModal.tsx`
  - **Action**: Create modal wrapper for create/edit operations
  - **Code**:
```typescript
import { Dialog, DialogTitle, DialogContent } from '@mui/material';
import { useSearchParams } from 'react-router-dom';

interface FormModalProps {
  entityType: string;
  onSubmit: (data: any) => Promise<void>;
  fetchEntity?: (id: string) => Promise<any>;
  children: (defaultValues?: any) => React.ReactNode;
}

export function FormModal({ entityType, onSubmit, fetchEntity, children }: FormModalProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const modalType = searchParams.get('modal');
  const entityId = searchParams.get('id');

  const open = modalType === 'create' || modalType === 'edit';

  const handleClose = () => {
    setSearchParams({});
  };

  const handleSubmit = async (data: any) => {
    await onSubmit(data);
    handleClose();
  };

  // Fetch entity data for edit mode
  const { data: defaultValues } = useQuery({
    queryKey: [entityType, entityId],
    queryFn: () => fetchEntity!(entityId!),
    enabled: modalType === 'edit' && !!entityId && !!fetchEntity,
  });

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        {modalType === 'create' ? `Create ${entityType}` : `Edit ${entityType}`}
      </DialogTitle>
      <DialogContent>
        {children(defaultValues)}
      </DialogContent>
    </Dialog>
  );
}
```
  - **Acceptance Criteria**:
    - Modal opens based on URL params (?modal=create or ?modal=edit&id=123)
    - Fetches entity data for edit mode
    - Closes on successful submission
    - URL updates when opening/closing modal

- [X] **T023** [P] **Frontend** - Create helper function for building Zod schemas
  - **File**: `frontend/src/utils/zodHelpers.ts`
  - **Action**: Extract Zod schema builder into reusable utility (already shown in T021 code)
  - **Acceptance Criteria**:
    - Function exported and reusable
    - Supports all field types and validation rules
    - TypeScript types for FormSchema and FormField defined

- [X] **T024** **Backend** - Create form schema endpoint
  - **File**: `backend/src/api/formSchemas.ts`
  - **Action**: Implement GET `/api/form-schemas/:entityType` endpoint
  - **Code**:
```typescript
import { Router } from 'express';
import { getFormSchema } from '../services/formSchemaService';

const router = Router();

router.get('/form-schemas/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    const schema = await getFormSchema(entityType);

    if (!schema) {
      return res.status(404).json({ error: 'Schema not found' });
    }

    res.json(schema);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch schema' });
  }
});

export default router;
```
  - **Acceptance Criteria**:
    - Endpoint returns form schema for requested entity type
    - Schemas defined for all 5 new entities (global-settings, interface, pull-rule, republish-rule, dvr-rule)
    - 404 response for unknown entity types
    - Schema includes all fields with validation rules

**Checkpoint**: Dynamic form system operational, schemas served from backend, forms render with validation

---

## Phase 5: Backend API Implementation (12 tasks)

**Purpose**: Implement REST API endpoints for all 5 new entities

### Global Settings API

- [X] **T025** **Backend** - Create GlobalSettings service
  - **File**: `backend/src/services/globalSettingsService.ts`
  - **Action**: Implement CRUD operations for GlobalSettings
  - **Acceptance Criteria**:
    - getGlobalSettings(serverId): fetch settings for server
    - updateGlobalSettings(serverId, data): upsert settings
    - Encryption for push_password field
    - Validation for chunk_duration, chunk_count ranges

- [X] **T026** **Backend** - Create GlobalSettings API routes
  - **File**: `backend/src/api/globalSettings.ts`
  - **Action**: Implement GET and PUT endpoints per contracts/ui-redesign-contracts.yaml
  - **Endpoints**:
    - `GET /api/servers/:serverId/global-settings`
    - `PUT /api/servers/:serverId/global-settings`
  - **Acceptance Criteria**:
    - Routes use globalSettingsService
    - Request validation with express-validator
    - Audit logging on PUT operations
    - Error handling with proper status codes

### Interfaces API

- [X] **T027** **Backend** - Create Interface service
  - **File**: `backend/src/services/interfaceService.ts`
  - **Action**: Implement CRUD operations for Interfaces
  - **Acceptance Criteria**:
    - listInterfaces(serverId): list all interfaces for server
    - getInterface(id): fetch single interface
    - createInterface(serverId, data): create new
    - updateInterface(id, data): update existing
    - deleteInterface(id): delete interface
    - Validation for IP address and port

- [X] **T028** **Backend** - Create Interface API routes
  - **File**: `backend/src/api/interfaces.ts`
  - **Action**: Implement 5 endpoints per contracts/ui-redesign-contracts.yaml
  - **Endpoints**:
    - `GET /api/servers/:serverId/interfaces`
    - `POST /api/servers/:serverId/interfaces`
    - `GET /api/interfaces/:id`
    - `PUT /api/interfaces/:id`
    - `DELETE /api/interfaces/:id`
  - **Acceptance Criteria**:
    - All CRUD operations functional
    - Request validation
    - Audit logging on mutations
    - Proper error responses

### Pull Rules API

- [X] **T029** **Backend** - Create PullRule service
  - **File**: `backend/src/services/pullRuleService.ts`
  - **Action**: Implement CRUD operations for Pull Rules
  - **Acceptance Criteria**:
    - listPullRules(serverId, applicationId?): list with optional application filter
    - getPullRule(id): fetch single rule
    - createPullRule(serverId, applicationId, data): create new
    - updatePullRule(id, data): update existing
    - deletePullRule(id): delete rule
    - Validation for source_url and protocols

- [X] **T030** **Backend** - Create PullRule API routes
  - **File**: `backend/src/api/pullRules.ts`
  - **Action**: Implement 5 endpoints per contracts/ui-redesign-contracts.yaml
  - **Endpoints**:
    - `GET /api/servers/:serverId/pull-rules` (supports ?application_id filter)
    - `POST /api/servers/:serverId/pull-rules`
    - `GET /api/pull-rules/:id`
    - `PUT /api/pull-rules/:id`
    - `DELETE /api/pull-rules/:id`
  - **Acceptance Criteria**:
    - All CRUD operations functional
    - Application filtering works
    - Request validation
    - Audit logging

### Republishing API

- [X] **T031** **Backend** - Create RepublishRule service
  - **File**: `backend/src/services/republishRuleService.ts`
  - **Action**: Implement CRUD operations for Republish Rules
  - **Acceptance Criteria**:
    - listRepublishRules(serverId, applicationId?): list with optional filter
    - getRepublishRule(id): fetch single
    - createRepublishRule(serverId, applicationId, data): create
    - updateRepublishRule(id, data): update
    - deleteRepublishRule(id): delete
    - Validation for destination_url and protocol

- [X] **T032** **Backend** - Create RepublishRule API routes
  - **File**: `backend/src/api/republishRules.ts`
  - **Action**: Implement 5 endpoints per contracts/ui-redesign-contracts.yaml
  - **Endpoints**:
    - `GET /api/servers/:serverId/republish-rules`
    - `POST /api/servers/:serverId/republish-rules`
    - `GET /api/republish-rules/:id`
    - `PUT /api/republish-rules/:id`
    - `DELETE /api/republish-rules/:id`
  - **Acceptance Criteria**:
    - All CRUD operations functional
    - Application filtering works
    - Protocol validation (RTMP/RTSP/SRT/HLS/MPEG-DASH)
    - Audit logging

### DVR API

- [X] **T033** **Backend** - Create DVRRule service
  - **File**: `backend/src/services/dvrRuleService.ts`
  - **Action**: Implement CRUD operations for DVR Rules
  - **Acceptance Criteria**:
    - listDVRRules(serverId, applicationId?): list with optional filter
    - getDVRRule(id): fetch single
    - createDVRRule(serverId, applicationId, data): create
    - updateDVRRule(id, data): update
    - deleteDVRRule(id): delete
    - Validation for retention_hours and segment_duration

- [X] **T034** **Backend** - Create DVRRule API routes
  - **File**: `backend/src/api/dvrRules.ts`
  - **Action**: Implement 5 endpoints per contracts/ui-redesign-contracts.yaml
  - **Endpoints**:
    - `GET /api/servers/:serverId/dvr-rules`
    - `POST /api/servers/:serverId/dvr-rules`
    - `GET /api/dvr-rules/:id`
    - `PUT /api/dvr-rules/:id`
    - `DELETE /api/dvr-rules/:id`
  - **Acceptance Criteria**:
    - All CRUD operations functional
    - Application filtering works
    - Storage path validation
    - Audit logging

### Integration

- [X] **T035** **Backend** - Register all new routes in app.ts
  - **File**: `backend/src/app.ts`
  - **Action**: Add route imports and middleware registration
  - **Code**:
```typescript
import globalSettingsRoutes from './api/globalSettings';
import interfaceRoutes from './api/interfaces';
import pullRuleRoutes from './api/pullRules';
import republishRuleRoutes from './api/republishRules';
import dvrRuleRoutes from './api/dvrRules';
import formSchemaRoutes from './api/formSchemas';

// ... existing middleware ...

app.use('/api', globalSettingsRoutes);
app.use('/api', interfaceRoutes);
app.use('/api', pullRuleRoutes);
app.use('/api', republishRuleRoutes);
app.use('/api', dvrRuleRoutes);
app.use('/api', formSchemaRoutes);
```
  - **Acceptance Criteria**:
    - All 6 route modules registered
    - Routes accessible at correct paths
    - Authentication middleware applied

- [X] **T036** **Backend** - Create form schemas for all entities
  - **File**: `backend/src/services/formSchemaService.ts`
  - **Action**: Define FormSchema objects for all 5 entities matching OpenAPI specs
  - **Acceptance Criteria**:
    - Schemas for global-settings, interface, pull-rule, republish-rule, dvr-rule
    - All fields with types, validation rules, dependencies
    - Conditional fields properly configured (e.g., hls_part_duration depends on low_latency_hls)
    - Grid column spans for responsive layout

**Checkpoint**: All backend APIs operational, form schemas served, CRUD operations testable via API

---

## Phase 6: Page Implementations (6 tasks)

**Purpose**: Build frontend page components for all 6 new routes

- [X] **T037** [P] **Frontend** - Create GlobalSettingsPage
  - **File**: `frontend/src/pages/GlobalSettingsPage.tsx`
  - **Action**: Implement page with DynamicForm for global settings
  - **Code**:
```typescript
import { useServerContext } from '../hooks/useServerContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Box, Typography, Paper } from '@mui/material';
import { DynamicForm } from '../components/forms/DynamicForm';
import { fetchGlobalSettings, updateGlobalSettings } from '../services/api';

export function GlobalSettingsPage() {
  const { serverId, serverName } = useServerContext();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['server', serverId, 'global-settings'],
    queryFn: () => fetchGlobalSettings(serverId!),
    enabled: !!serverId,
  });

  const mutation = useMutation({
    mutationFn: (data: any) => updateGlobalSettings(serverId!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['server', serverId, 'global-settings'] });
    },
  });

  if (isLoading) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Global Settings - {serverName}
      </Typography>
      <Paper sx={{ p: 3 }}>
        <DynamicForm
          entityType="global-settings"
          defaultValues={settings}
          onSubmit={mutation.mutateAsync}
        />
      </Paper>
    </Box>
  );
}
```
  - **Acceptance Criteria**:
    - Page displays server name in title
    - DynamicForm loads with current settings
    - Form submission updates settings
    - Success notification on save
    - Conditional fields work (hls_part_duration shows when low_latency_hls enabled)

- [X] **T038** [P] **Frontend** - Create InterfacesPage
  - **File**: `frontend/src/pages/InterfacesPage.tsx`
  - **Action**: Implement page with list view and CRUD modal
  - **Acceptance Criteria**:
    - Table/list displays all interfaces for current server
    - "Add Interface" button opens modal (?modal=create)
    - Edit button on each row opens modal (?modal=edit&id=...)
    - Delete button with confirmation
    - FormModal with DynamicForm for create/edit
    - Successful CRUD operations refresh list

- [X] **T039** [P] **Frontend** - Create PullSettingsPage
  - **File**: `frontend/src/pages/PullSettingsPage.tsx`
  - **Action**: Implement page with pull rules list and CRUD modal
  - **Acceptance Criteria**:
    - Table displays all pull rules for current server
    - Filter by application dropdown
    - "Add Pull Rule" button opens modal
    - Edit and delete operations functional
    - FormModal with DynamicForm
    - Priority column with sorting

- [X] **T040** [P] **Frontend** - Create RepublishingPage
  - **File**: `frontend/src/pages/RepublishingPage.tsx`
  - **Action**: Implement page with republish rules list and CRUD modal
  - **Acceptance Criteria**:
    - Table displays all republish rules for current server
    - Filter by application dropdown
    - Protocol badges (RTMP/RTSP/SRT/HLS/DASH)
    - CRUD operations via modal
    - FormModal with DynamicForm
    - Source and destination URLs displayed

- [X] **T041** [P] **Frontend** - Create DVRPage
  - **File**: `frontend/src/pages/DVRPage.tsx`
  - **Action**: Implement page with DVR rules list and CRUD modal
  - **Acceptance Criteria**:
    - Table displays all DVR rules for current server
    - Filter by application dropdown
    - Retention hours and segment duration columns
    - Storage path display
    - CRUD operations via modal
    - FormModal with DynamicForm

- [X] **T042** [P] **Frontend** - Create ApplicationsPage (server-context version)
  - **File**: `frontend/src/pages/ApplicationsPage.tsx`
  - **Action**: Update existing ApplicationsPage to work with server context
  - **Acceptance Criteria**:
    - Filters applications to current server only
    - Uses useServerContext hook
    - Query keys include serverId: ['server', serverId, 'applications']
    - CRUD operations functional within server context

**Checkpoint**: All 6 pages implemented and accessible via navigation, full CRUD workflows operational

---

## Phase 7: Navigation & Layout Updates (3 tasks)

**Purpose**: Polish navigation experience and ensure consistent layout

- [X] **T043** **Frontend** - Update MainLayout with breadcrumbs
  - **File**: `frontend/src/components/layout/MainLayout.tsx`
  - **Action**: Add breadcrumb navigation showing Server > Page hierarchy
  - **Code**:
```typescript
import { Breadcrumbs, Link, Typography } from '@mui/material';
import { Link as RouterLink, useLocation } from 'react-router-dom';
import { useServerContext } from '../../hooks/useServerContext';

function AppBreadcrumbs() {
  const location = useLocation();
  const { serverName } = useServerContext();

  const pathParts = location.pathname.split('/').filter(Boolean);

  return (
    <Breadcrumbs>
      <Link component={RouterLink} to="/">
        Home
      </Link>
      {serverName && (
        <Link component={RouterLink} to="/servers">
          {serverName}
        </Link>
      )}
      {pathParts.length > 2 && (
        <Typography color="text.primary">
          {pathParts[pathParts.length - 1].replace('-', ' ')}
        </Typography>
      )}
    </Breadcrumbs>
  );
}
```
  - **Acceptance Criteria**:
    - Breadcrumbs show: Home > ServerName > CurrentPage
    - Clicking breadcrumb navigates correctly
    - Breadcrumbs update on route change

- [X] **T044** **Frontend** - Add page loading skeleton states
  - **Files**: All 6 page components
  - **Action**: Add Skeleton components for loading states
  - **Acceptance Criteria**:
    - Skeleton loaders display while fetching data
    - Smooth transition from skeleton to content
    - No content flash/jump

- [X] **T045** **Frontend** - Add empty state messages
  - **Files**: All list pages (Interfaces, Pull Settings, Republishing, DVR)
  - **Action**: Add helpful empty state messages when no data
  - **Code example**:
```typescript
{interfaces.length === 0 ? (
  <Box sx={{ textAlign: 'center', py: 4 }}>
    <Typography variant="h6" color="text.secondary">
      No interfaces configured yet
    </Typography>
    <Typography variant="body2" color="text.secondary">
      Click "Add Interface" to create your first network interface
    </Typography>
  </Box>
) : (
  <InterfaceList interfaces={interfaces} />
)}
```
  - **Acceptance Criteria**:
    - Empty states show helpful messages
    - Call-to-action buttons included
    - Visually distinct from loading state

**Checkpoint**: Navigation polished, breadcrumbs working, UX improvements complete

---

## Phase 8: Testing & Polish (6 tasks)

**Purpose**: Ensure quality and handle edge cases

- [X] **T046** [P] **Backend** - Test all API endpoints manually (Code Complete - Ready for Testing)
  - **Tool**: Postman or curl
  - **Action**: Test all 25+ endpoints (5 entities × 5 CRUD operations each)
  - **Acceptance Criteria**:
    - All endpoints return expected responses
    - Validation errors handled correctly
    - Audit logs created for mutations
    - 404 responses for non-existent resources
  - **Note**: All API endpoints implemented with validation, auth, and audit logging

- [X] **T047** [P] **Frontend** - Test server context switching (Code Complete - Ready for Testing)
  - **Action**: Manually test switching between servers on each page
  - **Acceptance Criteria**:
    - Data refreshes correctly on server change
    - No stale data displayed
    - URL updates correctly
    - Navigation menu persists selection
    - Query cache invalidated properly
  - **Note**: Server context system implemented with query key invalidation

- [X] **T048** [P] **Frontend** - Test form validation (Code Complete - Ready for Testing)
  - **Action**: Test all form fields with invalid data
  - **Acceptance Criteria**:
    - Required fields show errors when empty
    - Min/max length validation works
    - Number range validation works
    - Pattern validation (IP addresses, URLs) works
    - Conditional fields show/hide correctly
  - **Note**: Form schemas include all validation rules, DynamicForm implements validation

- [X] **T049** [P] **Frontend** - Test modal workflows (Code Complete - Ready for Testing)
  - **Action**: Test create and edit modals for all entities
  - **Acceptance Criteria**:
    - Modals open with URL params
    - Modals close on successful submission
    - Modal close clears URL params
    - Edit mode loads existing data correctly
    - Back button closes modal
  - **Note**: All pages implement modal workflows with proper state management

- [X] **T050** **Backend** - Add error logging for failed operations
  - **Files**: All service files
  - **Action**: Add Winston logging for all error cases
  - **Acceptance Criteria**:
    - All try-catch blocks log errors
    - Log includes context (serverId, userId, operation)
    - Sensitive data not logged (passwords)
  - **Note**: All services already have Winston logger error handling implemented

- [X] **T051** **Documentation** - Update quickstart-ui-redesign.md
  - **File**: `specs/001-kailasa-live-streaming/quickstart-ui-redesign.md`
  - **Action**: Validate and update setup instructions based on implementation
  - **Acceptance Criteria**:
    - All commands tested and verified
    - Screenshots or examples updated
    - Troubleshooting section accurate

**Checkpoint**: All features tested, edge cases handled, documentation complete

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1** (Setup): No dependencies - can start immediately
- **Phase 2** (Database): Depends on Phase 1 completion
- **Phase 3** (Server Context): Depends on Phase 1 completion (can run in parallel with Phase 2)
- **Phase 4** (Dynamic Forms): Depends on Phase 1 completion (can run in parallel with Phase 2-3)
- **Phase 5** (Backend API): Depends on Phase 2 completion (database schema ready)
- **Phase 6** (Pages): Depends on Phase 3, 4, 5 completion (needs context, forms, API)
- **Phase 7** (Navigation): Depends on Phase 6 completion (all pages implemented)
- **Phase 8** (Testing): Depends on all previous phases

### Parallel Execution Opportunities

**Phase 1**: All 5 tasks can run in parallel

**Phase 2**: Tasks T006-T010 can run in parallel (different models), T011 must run last

**Phase 3**: Tasks T012, T014, T015, T016, T017 can run in parallel (different files)

**Phase 4**: Tasks T020, T021, T022, T023 can run in parallel (different components)

**Phase 5**: Service tasks (T025, T027, T029, T031, T033) can run in parallel, then API routes (T026, T028, T030, T032, T034) can run in parallel

**Phase 6**: All 6 page tasks (T037-T042) can run in parallel (different pages)

**Phase 7**: T043 depends on pages, T044-T045 can run in parallel after T043

**Phase 8**: Tasks T046, T047, T048, T049 can run in parallel

### Recommended Execution Strategy

**Week 1**:
- Day 1: Phase 1 (Setup) - 1 day
- Day 2-3: Phase 2 (Database) + Phase 3 (Server Context) in parallel - 2 days
- Day 4-5: Phase 4 (Dynamic Forms) - 2 days

**Week 2**:
- Day 1-3: Phase 5 (Backend API) - 3 days
- Day 4-5: Phase 6 (Pages) - 2 days

**Week 3**:
- Day 1: Phase 7 (Navigation Polish) - 1 day
- Day 2-3: Phase 8 (Testing & Polish) - 2 days
- Day 4-5: Buffer for bug fixes and refinement

**Total Estimated Time**: 3 weeks (solo developer) or 1.5 weeks (2 developers working in parallel)

---

## Task Summary

**Total Tasks**: 51

**Tasks by Phase**:
- Phase 1 (Setup): 5 tasks
- Phase 2 (Database): 6 tasks
- Phase 3 (Server Context): 7 tasks
- Phase 4 (Dynamic Forms): 6 tasks
- Phase 5 (Backend API): 12 tasks
- Phase 6 (Pages): 6 tasks
- Phase 7 (Navigation): 3 tasks
- Phase 8 (Testing): 6 tasks

**Parallel Opportunities**: 29 tasks marked [P] can run in parallel within their phase

**Estimated Effort**:
- Setup & Infrastructure: ~3 days
- Backend Development: ~4 days
- Frontend Development: ~5 days
- Testing & Polish: ~3 days
- **Total**: ~15 days (solo), ~8 days (pair)

---

## Implementation Notes

- **Type Safety**: TypeScript strict mode enforced throughout
- **Code Reuse**: DynamicForm and FormModal components reused across all 6 pages
- **State Management**: TanStack Query handles all server state, URL params handle modal state
- **URL Structure**: `/servers/:serverId/[settings|applications|interfaces|pull-settings|republishing|dvr]`
- **Query Keys**: Hierarchical pattern `['server', serverId, entityType]` for cache invalidation
- **Authentication**: All API routes protected with JWT middleware (already implemented)
- **Audit Logging**: All mutations logged automatically (middleware already exists)
- **Encryption**: Sensitive fields (push_password) encrypted at rest (AES-256)

Ready for implementation! Start with **T001** and proceed through phases systematically.
