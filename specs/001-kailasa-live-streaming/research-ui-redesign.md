# Research Findings: Frontend Navigation Schema Redesign

**Feature**: WMSPanel-Style Hierarchical Navigation with Dynamic Forms
**Date**: 2025-10-18
**Research Phase**: Phase 0 - UI Architecture Patterns and Form Systems

## Overview

This document consolidates research findings for 5 critical UI architectural decisions required to implement a WMSPanel-style hierarchical navigation system with server-context binding and dynamic form generation. This research supplements the existing `research.md` which covers the overall technology stack.

---

## 1. Server Context Management Pattern

### Decision: URL-Based Routing with React Router v6

**Chosen Approach**: `/servers/:serverId/*` with nested routes

**Rationale**:
URL-based routing treats server selection as a routing concern, using paths like `/servers/server-1/settings` and `/servers/server-1/applications`. This approach was selected because:

1. **Browser Navigation Works Natively** - Back/forward buttons automatically restore server context without custom handling
2. **Zero-Effort Persistence** - Page refreshes maintain server context through URL (no localStorage sync required)
3. **Minimal Re-Renders** - Only matched route components re-render on context change, not every context consumer
4. **Shareable URLs** - Users can bookmark or share `/servers/prod-east/pull-rules` for collaborative workflows
5. **TypeScript-Friendly** - `useParams<{ serverId: string }>()` provides type-safe access with IDE autocomplete
6. **Mental Model Alignment** - Server selection "affecting all pages" IS the routing context; explicit URLs match user expectations

**Alternative Considered**: Zustand with Persist Middleware + URL Synchronization

Zustand offers excellent performance through selective subscriptions and has first-class TypeScript support with built-in localStorage persistence. However, it was rejected because:
- Browser navigation requires manual bidirectional synchronization between Zustand store and React Router
- Adds external dependency without meaningful benefits over URL-native approach
- Same outcomes (persistence, minimal re-renders, TypeScript support) achieved without synchronization overhead

**Implementation Pattern**:
```typescript
// Route structure
<Route path="/servers/:serverId" element={<ServerLayout />}>
  <Route path="settings" element={<GlobalSettings />} />
  <Route path="applications" element={<Applications />} />
  <Route path="pull-rules" element={<PullRules />} />
</Route>

// Access server context in components
const { serverId } = useParams<{ serverId: string }>();

// Server dropdown navigates (not setState!)
const navigate = useNavigate();
const handleServerChange = (newServerId: string) => {
  navigate(`/servers/${newServerId}/settings`);
};
```

**Key Gotchas**:
- Server selector dropdown must call `navigate()`, not `setState()`
- Add redirect from `/servers` to `/servers/:defaultServerId/settings` for initial navigation
- Validate `serverId` exists before rendering child routes (use loader function or useEffect with redirect)
- Combine with TanStack Query for data caching; URL provides cache key (`serverId`)
- Reserve Context API for non-routing state (theme, user preferences)

**Sources**:
- LogRocket Blog: "Advanced React state management using URL parameters"
- developerway.com: "How to write performant React apps with Context"
- React Router Official Documentation: "State Management"

---

## 2. Dynamic Form Schema Architecture

### Decision: Custom Zod Schemas + React Hook Form

**Chosen Approach**: Zod for runtime validation with TypeScript inference, React Hook Form for form state management, `@hookform/resolvers` for integration

**Rationale**:
Zod schemas provide TypeScript-first validation with static type inference through `z.infer<>`, eliminating duplicate type definitions and ensuring compile-time safety even with runtime-generated schemas. React Hook Form's `zodResolver` seamlessly bridges these technologies with performant validation and minimal re-renders.

**Advantages Over React JSON Schema Form (RJSF)**:
- **Flexibility**: RJSF trades flexibility for automation; custom styling and complex field-level validations are challenging
- **Type Safety**: Zod treats schema as single source of truth; `z.infer<typeof schema>` prevents type-reality mismatches
- **Cross-Field Validation**: Zod's `superRefine` method enables granular multi-field validations
- **Conditional Rendering**: React Hook Form's `useWatch` hook enables efficient conditional fields without full re-renders
- **Async Validation**: Native support for server-side validation checks
- **Extensibility**: Custom field types integrate naturally through component mapping patterns

**Schema Example**:
```typescript
import { z } from 'zod';

// Field configuration schema
const textFieldSchema = z.object({
  type: z.literal('text'),
  name: z.string(),
  label: z.string(),
  required: z.boolean().optional(),
  validation: z.object({
    minLength: z.number().optional(),
    maxLength: z.number().optional(),
    pattern: z.string().optional(),
  }).optional(),
});

const selectFieldSchema = z.object({
  type: z.literal('select'),
  name: z.string(),
  label: z.string(),
  options: z.array(z.object({
    value: z.string(),
    label: z.string(),
  })),
  multiple: z.boolean().optional(),
});

// Union of all field types (discriminated union for type safety)
const fieldSchema = z.discriminatedUnion('type', [
  textFieldSchema,
  selectFieldSchema,
  // Add more field types...
]);

// Form configuration from backend API
const formConfigSchema = z.object({
  fields: z.array(fieldSchema),
  dependencies: z.array(z.object({
    sourceField: z.string(),
    targetField: z.string(),
    condition: z.object({
      operator: z.enum(['equals', 'notEquals', 'contains']),
      value: z.any(),
    }),
  })).optional(),
});

type FormConfig = z.infer<typeof formConfigSchema>;
```

**Integration with React Hook Form**:
```typescript
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

const dynamicSchema = z.object({
  username: z.string().min(3),
  email: z.string().email(),
});

const { register, handleSubmit, watch, formState: { errors } } = useForm({
  resolver: zodResolver(dynamicSchema),
});
```

**Conditional Fields Pattern**:
```typescript
// Monitor field value for conditional rendering
const triggerValue = watch('protocolType');

{triggerValue === 'RTSP' && (
  <input {...register('rtspTransport')} />
)}

// Cross-field validation with superRefine
const schema = z.object({
  password: z.string().min(8),
  confirmPassword: z.string(),
}).superRefine((data, ctx) => {
  if (data.password !== data.confirmPassword) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Passwords must match",
      path: ['confirmPassword'],
    });
  }
});
```

**Dynamic Array Fields**:
```typescript
import { useFieldArray } from 'react-hook-form';

const { fields, append, remove } = useFieldArray({
  control,
  name: 'fallbackUrls',
});

{fields.map((field, index) => (
  <div key={field.id}>
    <input {...register(`fallbackUrls.${index}.url`)} />
    <button onClick={() => remove(index)}>Remove</button>
  </div>
))}
<button onClick={() => append({ url: '' })}>Add URL</button>
```

**Type Safety with Runtime Data**:
Zod schemas can be dynamically built from API responses while maintaining type safety:
```typescript
function buildSchemaFromConfig(config: FormConfig) {
  const schemaShape: Record<string, z.ZodTypeAny> = {};

  config.fields.forEach(field => {
    let fieldSchema: z.ZodTypeAny;

    switch (field.type) {
      case 'text':
        fieldSchema = z.string();
        if (field.validation?.minLength) {
          fieldSchema = fieldSchema.min(field.validation.minLength);
        }
        break;
      case 'select':
        const values = field.options.map(opt => opt.value);
        fieldSchema = field.multiple
          ? z.array(z.enum(values as [string, ...string[]]))
          : z.enum(values as [string, ...string[]]);
        break();
    }

    if (!field.required) {
      fieldSchema = fieldSchema.optional();
    }

    schemaShape[field.name] = fieldSchema;
  });

  return z.object(schemaShape);
}
```

**Sources**:
- React Hook Form Official Documentation
- Zod Documentation (colinhacks/zod v3.24.2)
- Medium: "Conditional Form Validation with React Hook Form and Zod" (@mobileatexxeta, 2025)
- Wasp Blog: "Building Advanced React Forms Using React Hook Form, Zod and Shadcn" (January 2025)

---

## 3. Data Fetching and Caching Strategy

### Decision: TanStack Query (React Query)

**Chosen Approach**: TanStack Query v5 with hierarchical query keys for server-context invalidation

**Rationale**:
TanStack Query excels for server-contextual data fetching through its hierarchical query key system. By structuring keys as `['server', serverId, 'applications']`, all server-related queries can be invalidated with a single call when context changes. This matches our requirement for automatic data refresh on server switching.

**Why TanStack Query Wins**:

1. **Automatic Context-Based Invalidation**: Prefix-based query key matching (e.g., `['server', serverId]`) invalidates all nested queries
2. **Production-Ready Optimistic Updates**: Three-callback pattern (onMutate/onError/onSettled) with context-based rollback
3. **Intelligent Polling**: `refetchInterval` supports 30-second updates while pausing when tab loses focus
4. **Bundle Size**: 11.4KB gzipped (under 15KB requirement)
5. **Developer Experience**: Best-in-class documentation, official DevTools, strong TypeScript support

**Comparison vs Alternatives**:

| Feature | TanStack Query | SWR | RTK Query |
|---------|---------------|-----|-----------|
| Bundle Size | 11.4 KB | 4.2 KB ⭐ | 9-11 KB |
| Context Invalidation | Hierarchical prefix ⭐ | Global mutate | Tag-based |
| Optimistic Updates | 3-callback pattern ⭐ | `rollbackOnError` | `onQueryStarted` |
| Polling | `refetchInterval` ⭐ | `refreshInterval` | `pollingInterval` |
| TypeScript | Excellent ⭐ | Good | Excellent |
| DevTools | Official ⭐ | Community | Redux DevTools |
| Learning Curve | Moderate | Low ⭐ | High |

⭐ = Best in category

**SWR Rejection**: While SWR has the smallest bundle (4.2KB), it lacks hierarchical invalidation patterns. Global `mutate` with filters is less elegant than TanStack Query's prefix matching for our multi-entity use case.

**RTK Query Rejection**: Requires Redux setup (high learning curve) and tag-based invalidation is less intuitive than hierarchical keys for server-context scenarios.

**Implementation Pattern**:
```typescript
// Server context provider with query invalidation
import { createContext, useContext, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

interface ServerContextType {
  serverId: string | null;
  setServerId: (id: string) => void;
}

const ServerContext = createContext<ServerContextType | undefined>(undefined);

export function ServerProvider({ children }: { children: ReactNode }) {
  const [serverId, setServerIdState] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const setServerId = (id: string) => {
    // Invalidate ALL queries for previous server when switching
    if (serverId) {
      queryClient.invalidateQueries({
        queryKey: ['server', serverId]
      });
    }
    setServerIdState(id);
  };

  return (
    <ServerContext.Provider value={{ serverId, setServerId }}>
      {children}
    </ServerContext.Provider>
  );
}

export const useServerContext = () => {
  const context = useContext(ServerContext);
  if (!context) throw new Error('useServerContext must be used within ServerProvider');
  return context;
};

// Query hook with hierarchical key
export function useApplications() {
  const { serverId } = useServerContext();

  return useQuery({
    queryKey: ['server', serverId, 'applications'],
    queryFn: () => fetchApplications(serverId),
    enabled: !!serverId,
    refetchInterval: 30000, // 30-second polling
    refetchOnWindowFocus: true,
  });
}

// Mutation with optimistic update
export function useCreateApplication() {
  const { serverId } = useServerContext();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: ApplicationInput) => createApplication(serverId, data),

    onMutate: async (newApp) => {
      await queryClient.cancelQueries({
        queryKey: ['server', serverId, 'applications']
      });

      const previous = queryClient.getQueryData(['server', serverId, 'applications']);

      queryClient.setQueryData(['server', serverId, 'applications'], (old: any[]) => [
        ...old,
        { ...newApp, id: 'temp-' + Date.now(), status: 'creating' }
      ]);

      return { previous }; // Context for rollback
    },

    onError: (err, newApp, context) => {
      queryClient.setQueryData(
        ['server', serverId, 'applications'],
        context?.previous
      );
    },

    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ['server', serverId, 'applications']
      });
    },
  });
}
```

**Key Benefits**:
- Changing `serverId` invalidates all `['server', serverId, '*']` queries automatically
- Query keys are structured and predictable
- Each resource polls independently but shares context
- Optimistic updates roll back gracefully on errors
- Polling pauses when tab is inactive (resource efficiency)

**Sources**:
- TanStack Query Official Documentation (Query Invalidation, Optimistic Updates)
- LogRocket: "SWR vs TanStack Query for React"
- Medium: "React Context with TanStack Query" (Michael Vogt, 2024)
- GitHub: lukemorales/query-key-factory (query key patterns)

---

## 4. Modal Management Pattern

### Decision: URL-Based Modal State with React Router

**Chosen Approach**: `useSearchParams` hook for modal state in URL query parameters

**Rationale**:
Storing modal state in URL query parameters (e.g., `/applications?modal=create` or `/applications?modal=edit&id=123`) provides superior UX for admin dashboards where users frequently context-switch between tasks.

**Advantages**:
1. **Deep Linking**: Users can bookmark or share specific modal states
2. **Browser History Support**: Back/forward buttons work naturally with modal navigation
3. **Persistence**: Modal state survives page reloads automatically
4. **Shareability**: Team members can share exact application states via URLs
5. **No Prop Drilling**: Modal state accessible from any component via `useSearchParams`

**Trade-offs**: Slightly more complex than local React state, but UX benefits far outweigh implementation overhead for admin tools.

**Implementation**:
```typescript
const [searchParams, setSearchParams] = useSearchParams();
const modalType = searchParams.get('modal'); // 'create' | 'edit' | null
const entityId = searchParams.get('id');

// Open create modal: setSearchParams({ modal: 'create' })
// Open edit modal: setSearchParams({ modal: 'edit', id: '123' })
// Close modal: setSearchParams({})
```

**Form Pre-Population for Edit Mode**:
```typescript
const [entityData, setEntityData] = useState(null);
const isEditMode = modalType === 'edit' && entityId;

useEffect(() => {
  if (isEditMode && fetchEntity) {
    fetchEntity(entityId).then(setEntityData);
  }
}, [isEditMode, entityId]);

const defaultValues = useMemo(() =>
  isEditMode ? entityData : {},
  [isEditMode, entityData]
);

// Don't render form until edit data is loaded
if (isEditMode && !entityData) return null;
```

**Reusable FormModal Component**:
```tsx
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';
import { useSearchParams } from 'react-router-dom';

interface FormModalProps {
  entityType: string;
  onSubmit: (data: any) => Promise<void>;
  fetchEntity?: (id: string) => Promise<any>;
  children: (defaultValues: any) => React.ReactNode;
}

export function FormModal({ entityType, onSubmit, fetchEntity, children }: FormModalProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const modalType = searchParams.get('modal');
  const entityId = searchParams.get('id');
  const [entityData, setEntityData] = useState(null);

  const isOpen = modalType === 'create' || modalType === 'edit';
  const isEditMode = modalType === 'edit' && entityId;

  useEffect(() => {
    if (isEditMode && fetchEntity) {
      fetchEntity(entityId).then(setEntityData);
    }
  }, [isEditMode, entityId]);

  const defaultValues = useMemo(() =>
    isEditMode ? entityData : {},
    [isEditMode, entityData]
  );

  const handleClose = () => setSearchParams({});

  if (isEditMode && !entityData) return null;

  return (
    <Dialog
      open={isOpen}
      onClose={handleClose}
      aria-labelledby="modal-title"
      aria-describedby="modal-description"
      maxWidth="md"
      fullWidth
    >
      <DialogTitle id="modal-title">
        {isEditMode ? `Edit ${entityType}` : `Create ${entityType}`}
      </DialogTitle>
      <DialogContent id="modal-description">
        {children(defaultValues)}
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose}>Cancel</Button>
        <Button type="submit" variant="contained">
          {isEditMode ? 'Update' : 'Create'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
```

**Accessibility Checklist (WCAG 2.1 Compliance)**:

**ARIA Attributes**:
- ✅ `role="dialog"` + `aria-modal="true"` (Material-UI Dialog sets automatically)
- ✅ `aria-labelledby` referencing modal title element ID
- ✅ `aria-describedby` referencing description element ID (for complex modals)

**Focus Management**:
- ✅ Focus moves into modal on open (to first interactive element)
- ✅ Focus trap active: Tab/Shift+Tab cycle only within modal
- ✅ Focus returns to trigger element on close
- ✅ Material-UI Dialog handles focus trap via `disableEnforceFocus={false}` (default)

**Keyboard Navigation**:
- ✅ Escape key closes modal
- ✅ Enter key submits form (when focused on submit button)
- ✅ All interactive elements accessible via Tab key
- ✅ No keyboard-only dead ends or focus loss

**Screen Reader Support**:
- ✅ Modal title announced via `aria-labelledby`
- ✅ Background content hidden from screen readers (Material-UI handles with `aria-hidden`)
- ✅ Form labels properly associated with inputs

**Nested Modals**: **Avoid** except for critical confirmations (e.g., delete operations). Nested modals cause context loss, navigation uncertainty, and accessibility conflicts. Use alternatives:
- Sequential modals (close first, open second)
- Tabbed modals (multiple sections in one modal)
- Dedicated pages (for complex multi-step flows)
- Simple confirmation dialogs (yes/no overlays)

**Sources**:
- W3C WAI-ARIA Authoring Practices Guide: Dialog (Modal) Pattern
- Material-UI Dialog Documentation (Accessibility)
- LogRocket: "Advanced React state management using URL parameters" (2024)
- React Router Official Documentation: `useSearchParams`

---

## 5. Navigation Menu Architecture

### Decision: Grouped Navigation with Collapsible Sections + Dual-Variant Drawer

**Chosen Approach**: Material-UI List with Collapse components for hierarchical groups, dual-variant drawer (temporary mobile, permanent desktop)

**Rationale**:
For the WMSPanel hierarchy (Global Settings → Applications → Interfaces → Pull Settings → Republishing → DVR), grouped navigation with collapsible sections provides better visual hierarchy and scalability than a flat structure.

**Structure Pattern**:
```tsx
<List>
  <ListItemButton onClick={handleConfigToggle}>
    <ListItemIcon><SettingsIcon /></ListItemIcon>
    <ListItemText primary="Configuration" />
    {configOpen ? <ExpandLess /> : <ExpandMore />}
  </ListItemButton>
  <Collapse in={configOpen} timeout="auto">
    <List component="div" disablePadding>
      <ListItemButton sx={{ pl: 4 }}>
        <ListItemText primary="Global Settings" />
      </ListItemButton>
      <ListItemButton sx={{ pl: 4 }}>
        <ListItemText primary="Applications" />
      </ListItemButton>
    </List>
  </Collapse>
</List>
```

**Benefits**:
- Visual hierarchy through indentation (`pl: 4` for nested items)
- Reduced cognitive load (collapsed sections hide secondary navigation)
- Scalable for future route additions
- Maintains focus context (collapsed sections preserve mental model)

**Breadcrumb Strategy**: **Auto-Generation from Route Configuration**

Use React Router's `handle` mechanism for automatic breadcrumb generation:

```tsx
// Route configuration with handles
const routes = [
  {
    path: '/applications/:id/pull-rules',
    element: <PullRules />,
    handle: {
      crumb: (data) => `Application ${data.params.id}`
    }
  }
];

// Breadcrumb component
const matches = useMatches();
const crumbs = matches
  .filter(match => match.handle?.crumb)
  .map(match => match.handle.crumb(match));
```

**Accessibility Requirements (WAI-ARIA 1.2)**:
- Wrap breadcrumbs in `<nav aria-label="Breadcrumbs">`
- Use ordered list (`<ol>`) for semantic hierarchy
- Mark current page with `aria-current="page"`
- Hide visual separators with `aria-hidden="true"`

**Benefits**:
- Single source of truth (route config)
- Automatic sync with navigation changes
- Dynamic route parameter support (e.g., application IDs)
- Reduced maintenance burden

**Responsive Drawer Pattern**: **Dual-Variant Architecture**

```tsx
<Box sx={{ display: 'flex' }}>
  {/* Mobile: Temporary Drawer */}
  <Drawer
    variant="temporary"
    open={mobileOpen}
    onClose={handleDrawerToggle}
    sx={{
      display: { xs: 'block', sm: 'none' },
      '& .MuiDrawer-paper': { width: 240 }
    }}
    ModalProps={{ keepMounted: true }} // Better mobile performance
  >
    {drawerContent}
  </Drawer>

  {/* Desktop: Permanent Drawer */}
  <Drawer
    variant="permanent"
    sx={{
      display: { xs: 'none', sm: 'block' },
      '& .MuiDrawer-paper': { width: 240 }
    }}
  >
    {drawerContent}
  </Drawer>
</Box>
```

**Responsive Behavior**:
- **Mobile (< 600px)**: Temporary drawer with overlay, triggered by menu icon
- **Desktop (≥ 600px)**: Permanent drawer pinned at left edge
- **Optional**: Mini-variant drawer (collapsed to icons, expands on hover)

**Performance Optimization**:
- `keepMounted: true` on mobile prevents DOM re-creation
- Shared `drawerContent` variable eliminates duplication
- Smooth CSS transitions via Material-UI theme

**Active Route Highlighting**:
```tsx
<ListItemButton
  selected={location.pathname === '/applications'}
  aria-current={location.pathname === '/applications' ? 'page' : undefined}
  sx={{
    '&.Mui-selected': {
      backgroundColor: 'primary.light',
      borderLeft: '4px solid primary.main'
    }
  }}
>
  <ListItemText primary="Applications" />
</ListItemButton>
```

**Accessibility Standards**:
- Use `aria-current="page"` on active navigation link
- Ensure focus indicators visible (default Material-UI complies)
- Maintain 3:1 contrast ratio for selected state background
- Screen reader announces "current page" for active route

**Keyboard Navigation**:
- **Tab**: Focus next interactive element
- **Shift+Tab**: Focus previous element
- **Enter/Space**: Activate focused link
- **Arrow keys**: Navigate within collapsed sections (optional enhancement)
- **Escape**: Close mobile drawer

**Sources**:
- Material-UI Official Documentation: Drawer component
- Material Design 3 Guidelines: Navigation drawer specifications
- W3C WAI-ARIA Breadcrumb Pattern
- use-react-router-breadcrumbs library documentation

---

## Summary of Architectural Decisions

| Concern | Technology | Key Rationale |
|---------|-----------|---------------|
| **Server Context** | URL-based routing (`/servers/:id/*`) | Native browser navigation, zero-effort persistence, shareable URLs |
| **Form Schemas** | Zod + React Hook Form | TypeScript-first validation, type inference, flexible field dependencies |
| **Data Fetching** | TanStack Query v5 | Hierarchical query keys, automatic context invalidation, optimistic updates |
| **Modal Management** | URL search params (`?modal=create`) | Deep linking, browser history support, shareability |
| **Navigation** | Material-UI Drawer + Collapse | Visual hierarchy, responsive (mobile/desktop), auto-generated breadcrumbs |

**Integration Notes**:
- URL provides both **routing context** (server ID) and **modal state** (create/edit)
- TanStack Query uses **server ID from URL** as query key prefix for automatic invalidation
- Zod schemas fetched from backend API and cached by TanStack Query
- React Hook Form integrates with Zod via `@hookform/resolvers`
- Material-UI Dialog handles accessibility (focus trap, ARIA) out-of-the-box

**Next Phase**: Generate data model, API contracts, and quickstart documentation based on these architectural decisions.
