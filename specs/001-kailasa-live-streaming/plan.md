# Implementation Plan: Frontend Navigation Schema Redesign for WMSPanel-Style Interface

**Branch**: `001-kailasa-live-streaming` | **Date**: 2025-10-18 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/specs/001-kailasa-live-streaming/spec.md` + WMSPanel navigation schema requirements

**Note**: This template is filled in by the `/speckit.plan` command. See `.specify/templates/commands/plan.md` for the execution workflow.

## Summary

Redesign the frontend navigation architecture to mirror WMSPanel's hierarchical screen flow with server-context binding. The new UI will feature a top-level server selector that acts as a global context for all configuration pages (Global Settings, Applications, Interfaces, Pull Settings, Republishing, DVR). All forms will be dynamic with field configurations sourced from backend metadata rather than hardcoded values. This design supports proper CRUD modal workflows for all entity types while maintaining clear dependency ordering: Global → Applications → Interfaces → Pull → Republish → DVR.

**Key Changes from Current State**:
- **Before**: Flat navigation with servers/applications/streams pages without context binding
- **After**: Hierarchical navigation with persistent server context selector affecting all child pages
- **Before**: Basic CRUD forms without dynamic field configuration
- **After**: Schema-driven forms with dynamic fields, validation, and multi-select/tag support

## Technical Context

**Language/Version**: TypeScript 5.x, React 18.x
**Primary Dependencies**:
- React Router v6 (routing)
- Material-UI v5 (UI components)
- React Query / TanStack Query (data fetching, caching)
- Zod (runtime schema validation)
- React Hook Form (form management)

**Storage**: PostgreSQL 15+ via backend REST API (no direct frontend database access)
**Testing**: Vitest + React Testing Library (component tests), Playwright (E2E tests)
**Target Platform**: Modern web browsers (Chrome 90+, Firefox 88+, Safari 14+, Edge 90+)
**Project Type**: Web application (frontend + backend separation)
**Performance Goals**:
- Page load < 2s on 3G
- Context switch (server selection) < 500ms
- Form submission response < 2s
- Support 50+ servers in dropdown without lag

**Constraints**:
- Backward compatible with existing backend API endpoints
- Must work offline for cached data (read-only mode)
- Accessible (WCAG 2.1 AA compliance)
- Mobile-responsive (tablet portrait minimum)

**Scale/Scope**:
- 6 major navigation routes (Global, Applications, Interfaces, Pull, Republish, DVR)
- 20+ dynamic form field types
- Support 50-100 servers per installation
- 500+ applications across all servers
- Real-time sync status updates every 30s

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Constitution Status**: No constitution file found at `.specify/memory/constitution.md` - using default best practices:

### Default Quality Gates
- ✅ **Test Coverage**: All new components must have unit tests (≥80% coverage target)
- ✅ **TypeScript Strict**: No `any` types without explicit justification
- ✅ **Component Isolation**: Each page/component self-contained with clear props interface
- ✅ **API Contract**: Backend API schema must be documented before implementation
- ✅ **Accessibility**: All interactive elements keyboard-navigable and screen-reader friendly
- ✅ **Performance**: No unnecessary re-renders; use React.memo and useMemo appropriately

### Design Principles Applied
1. **Context-First Architecture**: Server context is app-wide state, not per-page
2. **Schema-Driven Forms**: Field configurations from backend metadata, not hardcoded JSX
3. **Progressive Enhancement**: Core functionality works without JavaScript; enhanced UX with React
4. **Offline-Ready**: Cache server/app/stream data for offline viewing (read-only)

**Re-evaluation Required After Phase 1**: Verify API contract design maintains RESTful principles and supports efficient caching strategies.

## Project Structure

### Documentation (this feature)

```
specs/001-kailasa-live-streaming/
├── plan.md              # This file (/speckit.plan command output)
├── research.md          # Phase 0 output - Technology decisions and patterns
├── data-model.md        # Phase 1 output - Entity relationships and schema
├── quickstart.md        # Phase 1 output - Developer setup guide
├── contracts/           # Phase 1 output - API contract specifications
│   ├── context-api.yaml       # Server context API
│   ├── global-settings.yaml   # Global settings CRUD
│   ├── applications.yaml      # Applications CRUD
│   ├── interfaces.yaml        # Interfaces CRUD
│   ├── pull-settings.yaml     # Pull rules CRUD
│   ├── republishing.yaml      # Republish rules CRUD
│   └── dvr.yaml              # DVR rules CRUD
└── tasks.md             # Phase 2 output (/speckit.tasks command - NOT created by /speckit.plan)
```

### Source Code (repository root)

```
# Web application structure (frontend + backend)
backend/
├── src/
│   ├── models/              # Existing Prisma models
│   ├── routes/
│   │   ├── servers.ts       # Existing server endpoints
│   │   ├── applications.ts  # Existing application endpoints
│   │   ├── streams.ts       # Existing stream endpoints
│   │   ├── global-settings.ts    # NEW: Global settings CRUD
│   │   ├── interfaces.ts          # NEW: Interface management
│   │   ├── pull-settings.ts       # NEW: Pull rules CRUD
│   │   ├── republishing.ts        # NEW: Republish rules CRUD
│   │   └── dvr.ts                 # NEW: DVR rules CRUD
│   ├── services/
│   │   ├── nimble-sync.ts   # Existing Nimble sync service
│   │   └── schema-metadata.ts     # NEW: Dynamic form schema provider
│   └── middleware/
│       └── context-validator.ts   # NEW: Validate server_id context
└── tests/
    ├── integration/         # API integration tests
    └── unit/               # Service unit tests

frontend/
├── src/
│   ├── components/
│   │   ├── layout/
│   │   │   ├── MainLayout.tsx           # Existing layout
│   │   │   ├── ServerContextSelector.tsx # NEW: Top-level server selector
│   │   │   └── NavigationMenu.tsx        # MODIFIED: Add new routes
│   │   ├── forms/
│   │   │   ├── DynamicFormField.tsx      # NEW: Schema-driven field renderer
│   │   │   ├── DynamicForm.tsx           # NEW: Complete form builder
│   │   │   └── FormModal.tsx             # NEW: Reusable modal wrapper
│   │   ├── servers/         # Existing server components
│   │   ├── applications/    # Existing application components
│   │   └── streams/         # Existing stream components
│   ├── pages/
│   │   ├── DashboardPage.tsx             # Existing
│   │   ├── ServersPage.tsx               # Existing
│   │   ├── ApplicationsPage.tsx          # Existing
│   │   ├── StreamsPage.tsx               # Existing
│   │   ├── GlobalSettingsPage.tsx        # NEW
│   │   ├── InterfacesPage.tsx            # NEW
│   │   ├── PullSettingsPage.tsx          # NEW
│   │   ├── RepublishingPage.tsx          # NEW
│   │   └── DVRPage.tsx                   # NEW
│   ├── contexts/
│   │   ├── AuthContext.tsx               # Existing
│   │   └── ServerContext.tsx             # NEW: Global server selection state
│   ├── hooks/
│   │   ├── useServerContext.ts           # NEW: Access current server context
│   │   ├── useDynamicSchema.ts           # NEW: Fetch form schemas
│   │   └── useContextualQuery.ts         # NEW: Auto-bind server_id to queries
│   ├── services/
│   │   ├── api.ts                        # MODIFIED: Add new endpoints
│   │   └── schema-cache.ts               # NEW: Cache form schemas
│   └── types/
│       ├── entities.ts                   # MODIFIED: Add new entity types
│       └── form-schema.ts                # NEW: Dynamic form schema types
└── tests/
    ├── components/          # Component unit tests
    ├── integration/         # E2E tests with Playwright
    └── hooks/              # Custom hook tests
```

**Structure Decision**:
The existing web application structure (frontend + backend) is preserved and extended. Frontend uses **feature-based organization** for pages (one file per route) and **shared component library** for reusable form elements. Backend follows **route-centric organization** with services for business logic. This maintains consistency with the existing codebase while adding new navigation routes and dynamic form capabilities.

**Key Additions**:
1. **ServerContext**: React Context providing app-wide server selection state
2. **Dynamic Forms System**: Schema-driven components that render fields based on backend metadata
3. **New Pages**: Six additional routes matching WMSPanel structure
4. **API Extensions**: Backend routes for new entity types (global settings, interfaces, pull, republish, DVR)

## Complexity Tracking

*No Constitution violations detected. All additions follow existing patterns and best practices.*

## Phase 0: Research & Decision Documentation

### Research Areas

#### 1. Server Context Management Pattern
**Question**: How should server context be managed across the application?

**Research Tasks**:
- Evaluate React Context vs. URL-based context (e.g., `/servers/:id/applications`)
- Compare global state libraries (Zustand, Jotai, Redux Toolkit)
- Investigate persistence strategies (localStorage, sessionStorage, URL params)
- Best practices for context switching without full page reload

**Decision Criteria**:
- Minimal re-renders on context change
- Supports browser back/forward navigation
- Persists across page refreshes
- Clear developer mental model

#### 2. Dynamic Form Schema Architecture
**Question**: What's the optimal approach for schema-driven form rendering?

**Research Tasks**:
- Evaluate React Hook Form + Zod integration patterns
- Compare JSON Schema vs. custom schema format
- Research dynamic validation strategies
- Investigate field dependency handling (e.g., "show field B only if field A = X")
- Best practices for multi-select, tag input, and array fields

**Decision Criteria**:
- Type-safe schema definition
- Supports complex validation rules
- Extensible for custom field types
- Good developer experience (minimal boilerplate)

#### 3. Data Fetching and Caching Strategy
**Question**: How should we fetch and cache server-contextual data?

**Research Tasks**:
- Evaluate TanStack Query (React Query) vs. SWR vs. RTK Query
- Research cache invalidation patterns for context switches
- Investigate optimistic updates for form submissions
- Best practices for polling/real-time updates (current 30s refresh requirement)

**Decision Criteria**:
- Automatic cache invalidation on server context change
- Supports optimistic updates
- Built-in retry and error handling
- Minimal bundle size impact

#### 4. Modal Management Pattern
**Question**: How should we handle CRUD modals across all entity types?

**Research Tasks**:
- Evaluate modal state management (React state, URL-based, library)
- Research accessibility best practices for modals
- Investigate form data pre-population for edit mode
- Best practices for nested modals (if needed)

**Decision Criteria**:
- Keyboard navigation support
- Focus trap and screen reader friendly
- Supports deep linking to modal states
- Reusable across all entity types

#### 5. Navigation Menu Architecture
**Question**: How should the navigation menu reflect the WMSPanel hierarchy?

**Research Tasks**:
- Evaluate Material-UI Drawer vs. custom navigation
- Research breadcrumb patterns for hierarchical navigation
- Investigate progressive disclosure (expand/collapse sections)
- Best practices for active route highlighting

**Decision Criteria**:
- Clear visual hierarchy
- Supports mobile responsive design
- Keyboard navigable
- Accessible route descriptions

**Output**: `research.md` documenting decisions, rationales, and alternatives considered for each area.

## Phase 1: Design & Contracts

### Data Model Design (`data-model.md`)

**Entities to Document**:

1. **ServerContext** (Frontend State)
   - `selectedServerId: string | null`
   - `serverName: string`
   - `connectionStatus: 'online' | 'offline' | 'unknown'`
   - Relationships: Affects all child entity queries

2. **GlobalSettings** (New Backend Entity)
   - `id: string`
   - `server_id: string` (FK to Server)
   - `push_login: string | null`
   - `push_password: string | null` (encrypted)
   - `protocols: string[]`
   - `chunk_duration: number`
   - `chunk_count: number`
   - `dash_template: 'time-based' | 'number-based'`
   - `dvb_subtitles: boolean`
   - `low_latency_hls: boolean`
   - `hls_part_duration: number | null`
   - `applied_server_ids: string[]`
   - Validation: server_id required, protocols non-empty

3. **Interface** (New Backend Entity)
   - `id: string`
   - `server_id: string` (FK to Server)
   - `protocol: 'RTMP' | 'RTSP' | 'Icecast'`
   - `ip_address: string` (default 'Any')
   - `port: number`
   - `enabled: boolean`
   - Validation: port in range 1-65535, unique (server_id, protocol, port)

4. **PullRule** (New Backend Entity)
   - `id: string`
   - `server_id: string` (FK to Server)
   - `application_id: string` (FK to Application)
   - `protocol: 'RTMP' | 'RTSP' | 'Icecast'`
   - `source_url: string`
   - `fallback_urls: string[]`
   - `output_stream_name: string`
   - `idle_timeout: number` (seconds)
   - `tags: string[]`
   - `enabled: boolean`
   - Validation: source_url valid URL, output_stream_name unique per application

5. **RepublishRule** (New Backend Entity)
   - `id: string`
   - `server_id: string` (FK to Server)
   - `source_application_id: string` (FK to Application)
   - `source_stream: string` (supports wildcard *)
   - `destination_url: string`
   - `destination_port: number`
   - `destination_app: string | null`
   - `destination_stream: string | null`
   - `auth_schema: 'none' | 'basic' | 'token'`
   - `use_ssl: boolean`
   - `paused: boolean`
   - `description: string | null`
   - `tags: string[]`
   - Validation: destination_url valid, port 1-65535

6. **DVRRule** (New Backend Entity)
   - `id: string`
   - `server_id: string` (FK to Server)
   - `application_id: string` (FK to Application)
   - `stream_name: string | null` (null = all streams)
   - `recording_path: string`
   - `loop_duration: string` (e.g., "24h")
   - `max_size_mb: number`
   - `min_free_space_mb: number`
   - `cleanup_after_hours: number`
   - `read_only: boolean`
   - `tags: string[]`
   - Validation: recording_path valid directory path, loop_duration valid format

7. **FormSchema** (Frontend Type)
   - `fields: FormField[]`
   - `validation: ValidationRule[]`
   - `dependencies: FieldDependency[]`

8. **FormField** (Frontend Type)
   - `id: string`
   - `type: 'text' | 'password' | 'number' | 'checkbox' | 'dropdown' | 'multiselect' | 'tags' | 'array' | 'textarea'`
   - `label: string`
   - `description: string | null`
   - `required: boolean`
   - `default_value: any`
   - `options: string[] | null` (for dropdown/multiselect)
   - `data_source: 'servers' | 'applications' | null` (for dynamic options)
   - `validation: ValidationRule[]`

**State Transitions**:
- Server Context: `null` → `selectedServerId` (on server selection) → `null` (on logout/reset)
- Entity CRUD: `creating` → `saving` → `saved` → `editing` → `updating` → `updated` → `deleting` → `deleted`
- Sync Status: `idle` → `syncing` → `synced` / `error`

### API Contract Design (`/contracts/`)

**Contracts to Generate**:

1. **`context-api.yaml`** - Server context operations
   - `GET /api/servers` - List all servers (for dropdown)
   - `GET /api/servers/:id/status` - Get server connection status
   - Response schema: `{ id, name, hostname, port, status, version, last_seen }`

2. **`global-settings.yaml`** - Global settings CRUD
   - `GET /api/servers/:server_id/global-settings` - Get current settings
   - `PUT /api/servers/:server_id/global-settings` - Update settings
   - `POST /api/servers/:server_id/global-settings/apply` - Apply to multiple servers
   - Request/Response schemas with validation rules

3. **`applications.yaml`** - Applications CRUD (extend existing)
   - `GET /api/servers/:server_id/applications` - List applications
   - `POST /api/servers/:server_id/applications` - Create application
   - `GET /api/applications/:id` - Get application details
   - `PUT /api/applications/:id` - Update application
   - `DELETE /api/applications/:id` - Delete application
   - Query params: `?server_id=` for context filtering

4. **`interfaces.yaml`** - Interfaces CRUD
   - `GET /api/servers/:server_id/interfaces` - List interfaces
   - `POST /api/servers/:server_id/interfaces` - Create interface
   - `PUT /api/interfaces/:id` - Update interface
   - `DELETE /api/interfaces/:id` - Delete interface

5. **`pull-settings.yaml`** - Pull rules CRUD
   - `GET /api/servers/:server_id/pull-rules` - List pull rules
   - `POST /api/servers/:server_id/pull-rules` - Create pull rule
   - `PUT /api/pull-rules/:id` - Update pull rule
   - `DELETE /api/pull-rules/:id` - Delete pull rule
   - Query params: `?application_id=` for filtering

6. **`republishing.yaml`** - Republish rules CRUD
   - `GET /api/servers/:server_id/republish-rules` - List republish rules
   - `POST /api/servers/:server_id/republish-rules` - Create republish rule
   - `PUT /api/republish-rules/:id` - Update republish rule
   - `DELETE /api/republish-rules/:id` - Delete republish rule

7. **`dvr.yaml`** - DVR rules CRUD
   - `GET /api/servers/:server_id/dvr-rules` - List DVR rules
   - `POST /api/servers/:server_id/dvr-rules` - Create DVR rule
   - `PUT /api/dvr-rules/:id` - Update DVR rule
   - `DELETE /api/dvr-rules/:id` - Delete DVR rule

8. **`form-schemas.yaml`** - Dynamic form metadata
   - `GET /api/form-schemas/:entity_type` - Get form schema for entity
   - Entity types: `global-settings`, `application`, `interface`, `pull-rule`, `republish-rule`, `dvr-rule`
   - Response: `FormSchema` with fields, validation, dependencies

**Contract Format**: OpenAPI 3.1 YAML with:
- Full request/response schemas
- Validation rules (Zod-compatible)
- Error response codes (400, 401, 404, 409, 500)
- Security schemes (Bearer token)

### Quickstart Guide (`quickstart.md`)

**Sections**:
1. **Prerequisites**: Node.js 20+, npm 9+, running backend API
2. **Installation**: `npm install` in frontend directory
3. **Environment Setup**: Copy `.env.example`, configure `VITE_API_URL`
4. **Development Server**: `npm run dev` (port 5100)
5. **First Steps**:
   - Login with test credentials
   - Select a server from dropdown
   - Navigate to Global Settings page
   - Create an Application
   - Configure a Pull Rule
6. **Component Development**:
   - How to add a new page
   - How to use `useServerContext` hook
   - How to build a schema-driven form
7. **Testing**: `npm test` (unit), `npm run test:e2e` (Playwright)
8. **Troubleshooting**: Common issues (API connection, context not loading, form validation errors)

### Agent Context Update

After generating all design artifacts, run:
```bash
.specify/scripts/bash/update-agent-context.sh claude
```

This will:
- Detect Claude Code is in use
- Update `/root/.claude/CLAUDE.md` with:
  - New navigation routes
  - New entity types
  - Form schema patterns
  - Server context architecture
- Preserve manual additions between markers

## Phase 2: Task Generation (Not Part of This Command)

**Note**: Phase 2 (task breakdown into `tasks.md`) is handled by the `/speckit.tasks` command, which will:
1. Read `plan.md`, `research.md`, `data-model.md`, and `/contracts/*`
2. Generate dependency-ordered tasks for implementation
3. Create actionable todos with acceptance criteria

**Expected Task Categories** (for reference):
1. Backend API development (new routes, models, services)
2. Frontend context setup (ServerContext, hooks)
3. Dynamic form system (components, schema integration)
4. Page implementations (6 new pages)
5. Navigation updates (menu, routing)
6. Testing (unit, integration, E2E)
7. Documentation (API docs, component storybook)

## Success Metrics

**Implementation Complete When**:
- ✅ Server context selector visible in header, persists across page navigations
- ✅ All 6 new pages render with correct breadcrumbs and navigation
- ✅ Forms are dynamically generated from backend schemas (no hardcoded fields)
- ✅ CRUD modals work for all entity types (create, edit, delete)
- ✅ Context switching updates all queries automatically (no stale data)
- ✅ ≥80% test coverage for new components and hooks
- ✅ E2E tests validate complete workflows (server selection → app creation → pull rule)
- ✅ Accessible (keyboard navigation, screen reader tested)
- ✅ Mobile responsive (tested on tablet portrait minimum)
- ✅ Performance: Context switch < 500ms, form submission < 2s

**Quality Gates**:
- All TypeScript compilation errors resolved
- ESLint and Prettier checks pass
- No console errors in browser
- Lighthouse accessibility score ≥ 90
- Backend API contracts validated against implementation

## Next Steps

1. **Execute Phase 0**: Run research agents for 5 decision areas
2. **Consolidate findings**: Generate `research.md` with decisions and rationales
3. **Execute Phase 1**: Generate `data-model.md`, `/contracts/*`, and `quickstart.md`
4. **Update agent context**: Run update script to add new patterns to CLAUDE.md
5. **Re-evaluate gates**: Verify constitution compliance after design complete
6. **Report**: Output branch name, plan path, and generated artifacts

**Command ends after Phase 1 completion.**
