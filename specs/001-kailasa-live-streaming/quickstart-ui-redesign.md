# Quickstart Guide: UI Redesign Implementation

**Feature**: WMSPanel-Style Hierarchical Navigation with Dynamic Forms
**Date**: 2025-10-18
**Audience**: Frontend and backend developers implementing the UI redesign

## Overview

This guide helps you set up your development environment and implement the WMSPanel-style navigation with server-context binding and dynamic forms. Follow these steps to get started quickly.

---

## Prerequisites

### Required Software

- **Node.js**: 20 LTS or higher
- **npm**: 9.0 or higher
- **PostgreSQL**: 15+ (for backend database)
- **Git**: For version control
- **Code Editor**: VS Code recommended (with ESLint + Prettier extensions)

### Knowledge Requirements

- TypeScript fundamentals
- React 18+ (hooks, context, custom hooks)
- Material-UI v5 basics
- REST API concepts
- Basic SQL/Prisma ORM

---

## Installation

### 1. Clone Repository and Install Dependencies

```bash
# Navigate to project root
cd /root/kailasa_live

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 2. Environment Configuration

#### Backend Environment (`.env`)

```bash
# Navigate to backend directory
cd /root/kailasa_live/backend

# Copy example environment file
cp .env.example .env

# Edit .env with your values
nano .env
```

**Required Environment Variables**:
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/kailasa_live"

# JWT Authentication
JWT_SECRET="your-secure-jwt-secret-key-change-in-production"

# Encryption (for storing Nimble credentials)
ENCRYPTION_KEY="your-32-character-encryption-key"

# Server Configuration
PORT=3000
NODE_ENV=development

# Nimble Polling
POLLING_INTERVAL_MS=30000
```

#### Frontend Environment (`.env`)

```bash
# Navigate to frontend directory
cd /root/kailasa_live/frontend

# Copy example environment file
cp .env.example .env

# Edit .env
nano .env
```

**Required Environment Variables**:
```env
# Backend API URL
VITE_API_URL=http://localhost:3000/api

# Development port
VITE_PORT=5100
```

### 3. Database Setup

```bash
# Navigate to backend
cd /root/kailasa_live/backend

# Run Prisma migrations (creates all tables)
npx prisma migrate dev

# (Optional) Seed database with test data
npm run seed
```

### 4. Start Development Servers

**Terminal 1 - Backend**:
```bash
cd /root/kailasa_live/backend
npm run dev
```

Backend will start on `http://localhost:3000`

**Terminal 2 - Frontend**:
```bash
cd /root/kailasa_live/frontend
npm run dev
```

Frontend will start on `http://localhost:5100`

---

## First Steps: Verify Installation

### 1. Login to Application

1. Open browser: `http://localhost:5100`
2. Use test credentials:
   - **Email**: `admin@kailasa.live`
   - **Password**: `password123`
3. You should see the dashboard

### 2. Test Server Context

1. Click the **server dropdown** in the header (if implemented)
2. Select a server from the list
3. Navigate to different pages and verify the URL shows `/servers/:serverId/...`
4. Check browser console for TanStack Query cache updates

### 3. Test Dynamic Forms

1. Navigate to **Global Settings** page
2. Observe form fields rendered from schema
3. Toggle "Enable Low-Latency HLS" checkbox
4. Verify "HLS Part Duration" field appears (conditional rendering)
5. Submit form and check network tab for API call

---

## Development Workflow

### Adding a New Page

**Example: Create "Interfaces" Page**

#### 1. Create Page Component

```bash
cd /root/kailasa_live/frontend/src/pages
```

Create `InterfacesPage.tsx`:

```typescript
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Box, Typography, Button } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { useServerContext } from '../hooks/useServerContext';
import { FormModal } from '../components/forms/FormModal';

export function InterfacesPage() {
  const { serverId } = useParams<{ serverId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const modalType = searchParams.get('modal');

  // Fetch interfaces for current server
  const { data: interfaces, isLoading } = useQuery({
    queryKey: ['server', serverId, 'interfaces'],
    queryFn: () => fetchInterfaces(serverId),
    enabled: !!serverId,
    refetchInterval: 30000, // 30-second polling
  });

  const handleCreate = () => {
    setSearchParams({ modal: 'create' });
  };

  if (isLoading) return <Typography>Loading interfaces...</Typography>;

  return (
    <Box>
      <Typography variant="h4">Network Interfaces</Typography>
      <Button variant="contained" onClick={handleCreate}>
        Add Interface
      </Button>

      {/* Interface list component here */}

      <FormModal
        entityType="interface"
        onSubmit={handleSubmit}
        fetchEntity={fetchInterface}
      >
        {(defaultValues) => (
          <InterfaceForm defaultValues={defaultValues} />
        )}
      </FormModal>
    </Box>
  );
}
```

#### 2. Add Route Configuration

Edit `frontend/src/App.tsx`:

```typescript
import { InterfacesPage } from './pages/InterfacesPage';

// Inside Routes
<Route
  path="/servers/:serverId"
  element={
    <ProtectedRoute>
      <MainLayout />
    </ProtectedRoute>
  }
>
  {/* Existing routes */}
  <Route path="settings" element={<GlobalSettingsPage />} />
  <Route path="applications" element={<ApplicationsPage />} />

  {/* New route */}
  <Route path="interfaces" element={<InterfacesPage />} />
</Route>
```

#### 3. Add Navigation Menu Item

Edit `frontend/src/components/layout/NavigationMenu.tsx`:

```typescript
<ListItemButton
  component={Link}
  to={`/servers/${serverId}/interfaces`}
  selected={location.pathname.includes('/interfaces')}
  aria-current={location.pathname.includes('/interfaces') ? 'page' : undefined}
>
  <ListItemIcon><NetworkCheckIcon /></ListItemIcon>
  <ListItemText primary="Interfaces" />
</ListItemButton>
```

### Using Server Context Hook

**Access current server** in any component:

```typescript
import { useServerContext } from '../hooks/useServerContext';

function MyComponent() {
  const { serverId, serverName, connectionStatus } = useServerContext();

  // serverId comes from URL: /servers/:serverId
  // Use in queries, display logic, etc.

  return <Typography>{serverName} ({connectionStatus})</Typography>;
}
```

**Implementation of `useServerContext` hook**:

```typescript
// frontend/src/hooks/useServerContext.ts
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { fetchServer } from '../services/api';

export function useServerContext() {
  const { serverId } = useParams<{ serverId: string }>();

  const { data: server } = useQuery({
    queryKey: ['server', serverId],
    queryFn: () => fetchServer(serverId!),
    enabled: !!serverId,
  });

  return {
    serverId: serverId || null,
    serverName: server?.name || null,
    connectionStatus: server?.status || 'unknown',
  };
}
```

### Building Schema-Driven Forms

**Example: Dynamic Form Component**

```typescript
// frontend/src/components/forms/DynamicForm.tsx
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDynamicSchema } from '../../hooks/useDynamicSchema';
import { DynamicFormField } from './DynamicFormField';

interface DynamicFormProps {
  entityType: string;
  defaultValues?: Record<string, any>;
  onSubmit: (data: any) => Promise<void>;
}

export function DynamicForm({ entityType, defaultValues, onSubmit }: DynamicFormProps) {
  // Fetch form schema from backend
  const { data: schema, isLoading } = useDynamicSchema(entityType);

  // Build Zod schema dynamically
  const zodSchema = useMemo(() => {
    if (!schema) return z.object({});
    return buildZodSchemaFromConfig(schema);
  }, [schema]);

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(zodSchema),
    defaultValues,
  });

  if (isLoading) return <CircularProgress />;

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
      <Button type="submit" variant="contained">
        Submit
      </Button>
    </form>
  );
}
```

**Dynamic Field Renderer**:

```typescript
// frontend/src/components/forms/DynamicFormField.tsx
import { TextField, Checkbox, FormControlLabel, Select, MenuItem } from '@mui/material';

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

    case 'checkbox':
      return (
        <FormControlLabel
          control={<Checkbox {...register(field.name)} />}
          label={field.label}
        />
      );

    case 'multiselect':
      return (
        <Select
          {...register(field.name)}
          label={field.label}
          multiple
          fullWidth
        >
          {field.options?.map((opt) => (
            <MenuItem key={opt.value} value={opt.value}>
              {opt.label}
            </MenuItem>
          ))}
        </Select>
      );

    default:
      return <Typography color="error">Unknown field type: {field.type}</Typography>;
  }
}
```

### Fetching Form Schemas

```typescript
// frontend/src/hooks/useDynamicSchema.ts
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

---

## Testing

### Run Unit Tests

```bash
# Backend tests
cd /root/kailasa_live/backend
npm test

# Frontend tests
cd /root/kailasa_live/frontend
npm test
```

### Run E2E Tests

```bash
# Frontend E2E tests with Playwright
cd /root/kailasa_live/frontend
npm run test:e2e
```

### Check Test Coverage

```bash
# Backend coverage
cd /root/kailasa_live/backend
npm run test:coverage

# Frontend coverage
cd /root/kailasa_live/frontend
npm run test:coverage
```

---

## Troubleshooting

### Common Issues

#### 1. API Connection Failed

**Symptoms**: Frontend shows "Network Error" or 404s

**Solution**:
- Verify backend is running on port 3000: `curl http://localhost:3000/api/health`
- Check `VITE_API_URL` in `frontend/.env` matches backend URL
- Ensure CORS is configured in backend (`backend/src/index.ts`)

#### 2. Server Context Not Loading

**Symptoms**: `serverId` is `null` or undefined

**Solution**:
- Verify URL structure: Should be `/servers/:serverId/...`
- Check route configuration in `App.tsx` for `:serverId` param
- Inspect React Router params in DevTools

#### 3. Form Validation Errors

**Symptoms**: Zod validation fails unexpectedly

**Solution**:
- Check form schema from API: `GET /api/form-schemas/interface`
- Verify field names in schema match form submission data
- Inspect Zod error messages in browser console

#### 4. Context Switch Not Updating Data

**Symptoms**: Data doesn't refresh when switching servers

**Solution**:
- Check TanStack Query DevTools for query invalidation
- Verify query keys use `['server', serverId, ...]` pattern
- Ensure `setServerId` in context triggers `queryClient.invalidateQueries()`

#### 5. Modal Won't Open/Close

**Symptoms**: Modal doesn't respond to button clicks

**Solution**:
- Verify `useSearchParams` is used correctly
- Check URL for `?modal=create` or `?modal=edit&id=...` params
- Inspect modal `open` prop in DevTools

---

## Development Tips

### 1. Use React Query DevTools

Add to `App.tsx`:
```typescript
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';

<QueryClientProvider client={queryClient}>
  <App />
  <ReactQueryDevtools initialIsOpen={false} />
</QueryClientProvider>
```

### 2. Enable TypeScript Strict Mode

Ensure `tsconfig.json` has:
```json
{
  "compilerOptions": {
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

### 3. Use ESLint and Prettier

```bash
# Install extensions in VS Code
# - ESLint
# - Prettier - Code formatter

# Run linter
npm run lint

# Format code
npm run format
```

### 4. Hot Module Replacement

Vite provides instant HMR. Changes to React components refresh without full reload.

### 5. Debug Network Requests

- Open browser DevTools → Network tab
- Filter by "Fetch/XHR"
- Inspect request/response payloads
- Check status codes and headers

---

## Next Steps

### Phase 2: Implementation Tasks

After completing this quickstart, proceed to implement:

1. **Backend API Routes**:
   - `POST /api/servers/:serverId/global-settings`
   - `GET /api/servers/:serverId/interfaces`
   - `POST /api/servers/:serverId/interfaces`
   - `GET /api/form-schemas/:entityType`

2. **Frontend Components**:
   - `ServerContextSelector` (header dropdown)
   - `DynamicForm` and `DynamicFormField` components
   - `FormModal` wrapper component
   - Page components for 6 new routes

3. **Database Migrations**:
   - Create Prisma models for new entities
   - Run migrations: `npx prisma migrate dev`

4. **Testing**:
   - Unit tests for custom hooks
   - Component tests for dynamic forms
   - E2E tests for complete workflows

### Resources

- **TanStack Query Docs**: https://tanstack.com/query/latest/docs/react/overview
- **React Hook Form Docs**: https://react-hook-form.com/get-started
- **Zod Documentation**: https://zod.dev/
- **Material-UI Components**: https://mui.com/material-ui/getting-started/
- **Prisma Guides**: https://www.prisma.io/docs/

---

## Summary

You've completed the quickstart setup! You should now have:

- ✅ Development environment configured
- ✅ Backend and frontend running locally
- ✅ Understanding of server context pattern
- ✅ Knowledge of dynamic form architecture
- ✅ Ability to add new pages and routes
- ✅ Troubleshooting skills for common issues

**Next**: Implement the components and API endpoints according to the design specifications in `plan.md` and `data-model-ui-redesign.md`.

For detailed implementation guidance, refer to:
- [plan.md](./plan.md) - Complete implementation plan
- [data-model-ui-redesign.md](./data-model-ui-redesign.md) - Entity schemas
- [contracts/ui-redesign-contracts.yaml](./contracts/ui-redesign-contracts.yaml) - API specifications
- [research-ui-redesign.md](./research-ui-redesign.md) - Architecture decisions
