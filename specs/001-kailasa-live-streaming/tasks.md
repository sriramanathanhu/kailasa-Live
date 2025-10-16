# Tasks: KAILASA Live - Streaming Management Platform

**Input**: Design documents from `/specs/001-kailasa-live-streaming/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/openapi.yaml

**Tests**: Tests are NOT explicitly requested in the feature specification. Test tasks are omitted per template guidelines.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1-US7)
- Include exact file paths in descriptions

## Path Conventions
- **Backend**: `backend/src/`, `backend/tests/`
- **Frontend**: `frontend/src/`, `frontend/tests/`
- **Shared**: `shared/types/`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and basic structure

- [ ] T001 [P] Create backend directory structure (src/, tests/, config/, prisma/)
- [ ] T002 [P] Create frontend directory structure (src/, tests/, public/)
- [ ] T003 [P] Create shared types directory for TypeScript interfaces
- [ ] T004 [P] Initialize backend Node.js project with TypeScript and Express dependencies in backend/package.json
- [ ] T005 [P] Initialize frontend React project with Vite and TypeScript in frontend/package.json
- [ ] T006 [P] Configure ESLint and Prettier for backend in backend/.eslintrc.js
- [ ] T007 [P] Configure ESLint and Prettier for frontend in frontend/.eslintrc.js
- [ ] T008 [P] Create backend TypeScript config in backend/tsconfig.json
- [ ] T009 [P] Create frontend TypeScript config in frontend/tsconfig.json
- [ ] T010 [P] Create environment templates backend/.env.example and frontend/.env.example
- [ ] T011 [P] Setup git ignore patterns in .gitignore (node_modules, .env, dist, build)
- [ ] T012 [P] Create README.md with project overview and quickstart link

**Checkpoint**: Project structure initialized, dependencies installable

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

### Database & ORM

- [ ] T013 Create Prisma schema file in backend/prisma/schema.prisma with all entities from data-model.md
- [ ] T014 Create initial database migration in backend/prisma/migrations/
- [ ] T015 Create database seed script in backend/prisma/seed.ts (admin user creation)
- [ ] T016 [P] Generate Prisma Client by running `npx prisma generate`

### Authentication Framework

- [ ] T017 Create User model types in shared/types/user.ts (User, UserRole enums)
- [ ] T018 Implement password hashing utilities in backend/src/utils/crypto.ts (bcrypt functions)
- [ ] T019 Implement JWT token generation/validation in backend/src/utils/jwt.ts
- [ ] T020 Create authentication middleware in backend/src/middleware/auth.ts (JWT verification)
- [ ] T021 Create role-based authorization middleware in backend/src/middleware/authorize.ts

### Core Backend Infrastructure

- [ ] T022 Setup Winston logger configuration in backend/src/utils/logger.ts
- [ ] T023 Create global error handler middleware in backend/src/middleware/errorHandler.ts
- [ ] T024 Create request validation middleware in backend/src/middleware/validator.ts (express-validator)
- [ ] T025 Setup CORS middleware configuration in backend/src/middleware/cors.ts
- [ ] T026 Create encryption utility for credentials in backend/src/utils/encryption.ts (AES-256-GCM)
- [ ] T027 Create environment config loader in backend/src/config/env.ts
- [ ] T028 Initialize Express app with middleware in backend/src/app.ts
- [ ] T029 Create server entry point in backend/src/index.ts

### Core Frontend Infrastructure

- [ ] T030 [P] Setup React Router configuration in frontend/src/router.tsx
- [ ] T031 [P] Setup React Query provider in frontend/src/providers/QueryProvider.tsx
- [ ] T032 [P] Create Material-UI theme configuration in frontend/src/theme.ts
- [ ] T033 [P] Create axios API client with interceptors in frontend/src/services/api.ts
- [ ] T034 [P] Create authentication context in frontend/src/contexts/AuthContext.tsx
- [ ] T035 [P] Create protected route component in frontend/src/components/common/ProtectedRoute.tsx
- [ ] T036 [P] Create main layout component in frontend/src/components/common/Layout.tsx

### Authentication API (Required for all UI access)

- [ ] T037 Create auth service in backend/src/services/authService.ts (login, token refresh)
- [ ] T038 Create auth routes in backend/src/api/auth.ts (POST /auth/login, GET /auth/me)
- [ ] T039 Create auth API hooks in frontend/src/hooks/useAuth.ts
- [ ] T040 Create login page in frontend/src/pages/Login.tsx
- [ ] T041 Create login form component in frontend/src/components/common/LoginForm.tsx

### Audit Logging (Required for all mutations)

- [ ] T042 Create audit log service in backend/src/services/auditService.ts
- [ ] T043 Create audit logging middleware in backend/src/middleware/audit.ts (auto-log all mutations)

**Checkpoint**: Foundation ready - database operational, authentication working, user can login

---

## Phase 3: User Story 1 - Server Registration and Management (Priority: P1) 🎯 MVP

**Goal**: Enable streaming administrators to register, monitor, and manage Nimble servers with connection validation and status tracking

**Independent Test**: Register a Nimble server, view server list with status, edit configuration, validate deletion constraints

### Shared Types for US1

- [ ] T044 [P] [US1] Create Server types in shared/types/server.ts (Server, ServerCreate, ServerUpdate, ConnectionStatus)

### Backend Models & Services for US1

- [ ] T045 [US1] Create NimbleClient class in backend/src/services/nimbleClient.ts (HTTP client with retry logic)
- [ ] T046 [US1] Create server service in backend/src/services/serverService.ts (CRUD operations, validation)
- [ ] T047 [US1] Create server status polling service in backend/src/services/serverPollingService.ts (background poller)

### Backend API for US1

- [ ] T048 [US1] Create server routes in backend/src/api/servers.ts implementing:
  - GET /api/v1/servers (list with filters)
  - POST /api/v1/servers (register new)
  - GET /api/v1/servers/:id (get details)
  - PUT /api/v1/servers/:id (update)
  - DELETE /api/v1/servers/:id (with constraint check)
  - POST /api/v1/servers/:id/validate (connectivity test)

### Frontend Components for US1

- [ ] T049 [P] [US1] Create Server API hooks in frontend/src/hooks/useServers.ts (React Query hooks)
- [ ] T050 [P] [US1] Create ServerList component in frontend/src/components/servers/ServerList.tsx
- [ ] T051 [P] [US1] Create ServerCard component in frontend/src/components/servers/ServerCard.tsx (status badge, metrics)
- [ ] T052 [P] [US1] Create ServerForm component in frontend/src/components/servers/ServerForm.tsx (create/edit dialog)
- [ ] T053 [P] [US1] Create ServerDetailsDialog component in frontend/src/components/servers/ServerDetailsDialog.tsx
- [ ] T054 [US1] Create Servers page in frontend/src/pages/Servers.tsx (main server management view)

### Integration for US1

- [ ] T055 [US1] Add server routes to backend router in backend/src/app.ts
- [ ] T056 [US1] Add Servers page to frontend router in frontend/src/router.tsx
- [ ] T057 [US1] Start polling service on server startup in backend/src/index.ts

**Checkpoint**: User Story 1 complete - users can register servers, see status, edit, and delete with constraints

---

## Phase 4: User Story 2 - Application Definition and Management (Priority: P2)

**Goal**: Enable administrators to create and manage logical applications within Nimble servers for organizing streaming workflows

**Independent Test**: Create applications under a server, configure settings, view application list, delete with active stream checks

### Shared Types for US2

- [ ] T058 [P] [US2] Create Application types in shared/types/application.ts (Application, ApplicationCreate, ApplicationUpdate)

### Backend Services for US2

- [ ] T059 [US2] Create application service in backend/src/services/applicationService.ts (CRUD, uniqueness validation, deletion constraints)
- [ ] T060 [US2] Add Nimble application configuration methods to NimbleClient in backend/src/services/nimbleClient.ts

### Backend API for US2

- [ ] T061 [US2] Create application routes in backend/src/api/applications.ts implementing:
  - GET /api/v1/servers/:serverId/applications (list for server)
  - POST /api/v1/servers/:serverId/applications (create new)
  - GET /api/v1/applications/:id (get details)
  - PUT /api/v1/applications/:id (update)
  - DELETE /api/v1/applications/:id (with active stream check)

### Frontend Components for US2

- [ ] T062 [P] [US2] Create Application API hooks in frontend/src/hooks/useApplications.ts
- [ ] T063 [P] [US2] Create ApplicationList component in frontend/src/components/applications/ApplicationList.tsx
- [ ] T064 [P] [US2] Create ApplicationCard component in frontend/src/components/applications/ApplicationCard.tsx
- [ ] T065 [P] [US2] Create ApplicationForm component in frontend/src/components/applications/ApplicationForm.tsx
- [ ] T066 [P] [US2] Create ApplicationDetailsDialog component in frontend/src/components/applications/ApplicationDetailsDialog.tsx
- [ ] T067 [US2] Create Applications page in frontend/src/pages/Applications.tsx

### Integration for US2

- [ ] T068 [US2] Add application routes to backend router in backend/src/app.ts
- [ ] T069 [US2] Add Applications page to frontend router in frontend/src/router.tsx
- [ ] T070 [US2] Add application list view to Server details in frontend/src/components/servers/ServerDetailsDialog.tsx

**Checkpoint**: User Story 2 complete - users can create/manage applications, organize by server

---

## Phase 5: User Story 3 - Stream Path Configuration (Priority: P3)

**Goal**: Enable administrators to define and monitor stream paths with real-time status and detailed metrics

**Independent Test**: Create stream paths, view stream list with metrics, monitor active streams, gracefully terminate

### Shared Types for US3

- [ ] T071 [P] [US3] Create Stream types in shared/types/stream.ts (Stream, StreamCreate, StreamUpdate, StreamStatus)

### Backend Services for US3

- [ ] T072 [US3] Create stream service in backend/src/services/streamService.ts (CRUD, status updates)
- [ ] T073 [US3] Add stream metrics polling to backend/src/services/serverPollingService.ts (collect viewer count, bitrate, etc.)
- [ ] T074 [US3] Add Nimble stream operations to NimbleClient in backend/src/services/nimbleClient.ts (create/delete/status)

### Backend API for US3

- [ ] T075 [US3] Create stream routes in backend/src/api/streams.ts implementing:
  - GET /api/v1/applications/:appId/streams (list for application)
  - POST /api/v1/applications/:appId/streams (create new)
  - GET /api/v1/streams/:id (get details with metrics)
  - PUT /api/v1/streams/:id (update)
  - DELETE /api/v1/streams/:id (graceful termination)

### Frontend Components for US3

- [ ] T076 [P] [US3] Create Stream API hooks in frontend/src/hooks/useStreams.ts
- [ ] T077 [P] [US3] Create StreamList component in frontend/src/components/streams/StreamList.tsx (with metrics display)
- [ ] T078 [P] [US3] Create StreamCard component in frontend/src/components/streams/StreamCard.tsx (status, viewer count, bitrate)
- [ ] T079 [P] [US3] Create StreamMetrics component in frontend/src/components/streams/StreamMetrics.tsx (detailed metrics view)
- [ ] T080 [P] [US3] Create StreamForm component in frontend/src/components/streams/StreamForm.tsx
- [ ] T081 [US3] Create Streams page in frontend/src/pages/Streams.tsx

### Integration for US3

- [ ] T082 [US3] Add stream routes to backend router in backend/src/app.ts
- [ ] T083 [US3] Add Streams page to frontend router in frontend/src/router.tsx
- [ ] T084 [US3] Add stream list view to Application details in frontend/src/components/applications/ApplicationDetailsDialog.tsx

**Checkpoint**: User Story 3 complete - users can create/monitor streams with real-time metrics

---

## Phase 6: User Story 4 - Route Creation and Management (Priority: P4)

**Goal**: Enable administrators to create pull/push/transmux routes for complex streaming workflows

**Independent Test**: Create pull route from source, create push route to destination, configure transmux, view route status

### Shared Types for US4

- [ ] T085 [P] [US4] Create Route types in shared/types/route.ts (Route, RouteCreate, RouteUpdate, RouteType, ErrorState)

### Backend Services for US4

- [ ] T086 [US4] Create route service in backend/src/services/routeService.ts (CRUD, route validation, type-specific logic)
- [ ] T087 [US4] Add Nimble route operations to NimbleClient in backend/src/services/nimbleClient.ts (configure pull/push/transmux)
- [ ] T088 [US4] Add route status monitoring to backend/src/services/serverPollingService.ts (error detection)

### Backend API for US4

- [ ] T089 [US4] Create route routes in backend/src/api/routes.ts implementing:
  - GET /api/v1/streams/:streamId/routes (list for stream)
  - POST /api/v1/streams/:streamId/routes (create new)
  - GET /api/v1/routes/:id (get details)
  - PUT /api/v1/routes/:id (update)
  - DELETE /api/v1/routes/:id (remove and stop operation)

### Frontend Components for US4

- [ ] T090 [P] [US4] Create Route API hooks in frontend/src/hooks/useRoutes.ts
- [ ] T091 [P] [US4] Create RouteList component in frontend/src/components/routes/RouteList.tsx
- [ ] T092 [P] [US4] Create RouteCard component in frontend/src/components/routes/RouteCard.tsx (type badge, status, error display)
- [ ] T093 [P] [US4] Create RouteForm component in frontend/src/components/routes/RouteForm.tsx (type-specific fields)
- [ ] T094 [P] [US4] Create RouteTypeSelector component in frontend/src/components/routes/RouteTypeSelector.tsx (pull/push/transmux)
- [ ] T095 [US4] Add route management section to Streams page in frontend/src/pages/Streams.tsx

### Integration for US4

- [ ] T096 [US4] Add route routes to backend router in backend/src/app.ts
- [ ] T097 [US4] Add route list view to Stream details in frontend/src/components/streams/StreamMetrics.tsx

**Checkpoint**: User Story 4 complete - users can configure complex streaming routes

---

## Phase 7: User Story 5 - Multi-Protocol Ingest Configuration (Priority: P5)

**Goal**: Enable administrators to configure protocol-specific ingest settings (RTMP, RTSP, SRT, WebRTC) with authentication

**Independent Test**: Configure RTMP ingest with auth, enable SRT with latency settings, configure WebRTC WHIP, view endpoints

### Shared Types for US5

- [ ] T098 [P] [US5] Create Ingest types in shared/types/ingest.ts (IngestConfig, IngestConfigUpdate, ProtocolSettings)

### Backend Services for US5

- [ ] T099 [US5] Create ingest config service in backend/src/services/ingestService.ts (protocol validation, endpoint generation)
- [ ] T100 [US5] Add Nimble ingest configuration to NimbleClient in backend/src/services/nimbleClient.ts (apply protocol settings)

### Backend API for US5

- [ ] T101 [US5] Create ingest routes in backend/src/api/ingest.ts implementing:
  - GET /api/v1/streams/:streamId/ingest (get current config)
  - PUT /api/v1/streams/:streamId/ingest (update protocol settings)

### Frontend Components for US5

- [ ] T102 [P] [US5] Create Ingest API hooks in frontend/src/hooks/useIngest.ts
- [ ] T103 [P] [US5] Create IngestConfigPanel component in frontend/src/components/streams/IngestConfigPanel.tsx
- [ ] T104 [P] [US5] Create ProtocolToggle component in frontend/src/components/streams/ProtocolToggle.tsx (enable/disable protocols)
- [ ] T105 [P] [US5] Create RTMPSettings component in frontend/src/components/streams/RTMPSettings.tsx
- [ ] T106 [P] [US5] Create RTSPSettings component in frontend/src/components/streams/RTSPSettings.tsx
- [ ] T107 [P] [US5] Create SRTSettings component in frontend/src/components/streams/SRTSettings.tsx (latency, passphrase)
- [ ] T108 [P] [US5] Create WebRTCSettings component in frontend/src/components/streams/WebRTCSettings.tsx (WHIP endpoint)
- [ ] T109 [US5] Create EndpointDisplay component in frontend/src/components/streams/EndpointDisplay.tsx (connection URLs)

### Integration for US5

- [ ] T110 [US5] Add ingest routes to backend router in backend/src/app.ts
- [ ] T111 [US5] Add Ingest Config tab to Stream details in frontend/src/components/streams/StreamMetrics.tsx

**Checkpoint**: User Story 5 complete - users can configure multi-protocol ingest

---

## Phase 8: User Story 6 - Publishing Control and Credentials Management (Priority: P6)

**Goal**: Enable administrators to secure stream publishing with application-scoped and stream-scoped credentials

**Independent Test**: Set app-level credentials, override with stream-level, test authentication enforcement, configure custom handler

### Shared Types for US6

- [ ] T112 [P] [US6] Create Credentials types in shared/types/credentials.ts (PublishingCredentials, CredentialsUpdate, CredentialScope)

### Backend Services for US6

- [ ] T113 [US6] Create credentials service in backend/src/services/credentialsService.ts (CRUD, scope validation, encryption)
- [ ] T114 [US6] Add Nimble authentication configuration to NimbleClient in backend/src/services/nimbleClient.ts (apply credentials)
- [ ] T115 [US6] Create custom auth handler client in backend/src/services/customAuthClient.ts (webhook integration)

### Backend API for US6

- [ ] T116 [US6] Create credentials routes in backend/src/api/credentials.ts implementing:
  - GET /api/v1/applications/:appId/credentials (get app-level)
  - PUT /api/v1/applications/:appId/credentials (set app-level)
  - GET /api/v1/streams/:streamId/credentials (get stream-level)
  - PUT /api/v1/streams/:streamId/credentials (set stream-level, overrides app)

### Frontend Components for US6

- [ ] T117 [P] [US6] Create Credentials API hooks in frontend/src/hooks/useCredentials.ts
- [ ] T118 [P] [US6] Create CredentialsForm component in frontend/src/components/common/CredentialsForm.tsx (masked password)
- [ ] T119 [P] [US6] Create ScopeIndicator component in frontend/src/components/common/ScopeIndicator.tsx (app vs stream badge)
- [ ] T120 [P] [US6] Create CustomHandlerConfig component in frontend/src/components/common/CustomHandlerConfig.tsx (webhook URL)

### Integration for US6

- [ ] T121 [US6] Add credentials routes to backend router in backend/src/app.ts
- [ ] T122 [US6] Add Credentials tab to Application details in frontend/src/components/applications/ApplicationDetailsDialog.tsx
- [ ] T123 [US6] Add Credentials tab to Stream details in frontend/src/components/streams/StreamMetrics.tsx

**Checkpoint**: User Story 6 complete - users can secure publishing with multi-level credentials

---

## Phase 9: User Story 7 - API-Based Configuration Management (Priority: P7)

**Goal**: Enable programmatic access to all configuration operations for automation and integration

**Independent Test**: Perform all UI operations via API, verify bulk operations, test error handling

### API Documentation for US7

- [ ] T124 [P] [US7] Setup Swagger UI integration in backend/src/app.ts (serve OpenAPI spec)
- [ ] T125 [P] [US7] Add API documentation endpoint GET /api/docs serving contracts/openapi.yaml

### Bulk Operations for US7

- [ ] T126 [US7] Add bulk server creation endpoint POST /api/v1/servers/bulk in backend/src/api/servers.ts
- [ ] T127 [US7] Add bulk application creation endpoint POST /api/v1/applications/bulk in backend/src/api/applications.ts
- [ ] T128 [US7] Add bulk route creation endpoint POST /api/v1/routes/bulk in backend/src/api/routes.ts

### Enhanced Error Handling for US7

- [ ] T129 [US7] Enhance error responses with error codes and troubleshooting details in backend/src/middleware/errorHandler.ts
- [ ] T130 [US7] Add request validation error formatting with field-specific messages in backend/src/middleware/validator.ts

### API Client Library (Optional Enhancement) for US7

- [ ] T131 [P] [US7] Create TypeScript API client in shared/api-client/ (generated from OpenAPI spec)
- [ ] T132 [P] [US7] Create API usage examples in docs/api-examples.md

**Checkpoint**: User Story 7 complete - full API access with documentation and bulk operations

---

## Phase 10: Monitoring & Real-Time Updates (Cross-Cutting)

**Goal**: System-wide monitoring dashboard and real-time status updates via Server-Sent Events

### Monitoring API

- [ ] T133 [P] Create dashboard service in backend/src/services/dashboardService.ts (aggregate metrics)
- [ ] T134 [P] Create SSE service in backend/src/services/sseService.ts (event emitter, client management)
- [ ] T135 Create monitoring routes in backend/src/api/monitoring.ts implementing:
  - GET /api/v1/dashboard (system-wide metrics)
  - GET /api/v1/health (health check)
  - GET /api/v1/events/status (SSE stream)

### Monitoring Frontend

- [ ] T136 [P] Create useSSE hook in frontend/src/hooks/useSSE.ts (SSE connection management)
- [ ] T137 [P] Create DashboardMetrics component in frontend/src/components/dashboard/DashboardMetrics.tsx
- [ ] T138 [P] Create SystemHealth component in frontend/src/components/dashboard/SystemHealth.tsx
- [ ] T139 [P] Create StatusIndicator component in frontend/src/components/common/StatusIndicator.tsx (real-time updates)
- [ ] T140 Create Dashboard page in frontend/src/pages/Dashboard.tsx

### Integration

- [ ] T141 Integrate SSE updates into server, application, stream status displays across all pages
- [ ] T142 Add monitoring routes to backend router in backend/src/app.ts
- [ ] T143 Add Dashboard to frontend router in frontend/src/router.tsx (set as default route)

**Checkpoint**: Real-time monitoring operational across all entities

---

## Phase 11: Audit Logging (Cross-Cutting)

**Goal**: Complete audit trail for all configuration changes with query interface

### Audit API

- [ ] T144 Create audit routes in backend/src/api/audit.ts implementing:
  - GET /api/v1/audit (query logs with filters)

### Audit Frontend

- [ ] T145 [P] Create Audit API hooks in frontend/src/hooks/useAudit.ts
- [ ] T146 [P] Create AuditLog component in frontend/src/components/audit/AuditLogTable.tsx (filterable table)
- [ ] T147 [P] Create AuditFilters component in frontend/src/components/audit/AuditFilters.tsx
- [ ] T148 Create AuditLog page in frontend/src/pages/AuditLog.tsx

### Integration

- [ ] T149 Add audit routes to backend router in backend/src/app.ts
- [ ] T150 Add AuditLog page to frontend router in frontend/src/router.tsx
- [ ] T151 Add audit log links to entity detail views (show history for that entity)

**Checkpoint**: Complete audit trail accessible via UI and API

---

## Phase 12: Polish & Cross-Cutting Concerns

**Purpose**: Final improvements affecting multiple user stories

- [ ] T152 [P] Add loading states and skeletons to all list components
- [ ] T153 [P] Add empty states with helpful messages to all list views
- [ ] T154 [P] Add error boundaries to all page components
- [ ] T155 [P] Add toast notifications for success/error across all operations
- [ ] T156 [P] Add confirmation dialogs for all delete operations
- [ ] T157 [P] Add search and filter functionality to server, application, stream lists
- [ ] T158 [P] Add pagination to all list views
- [ ] T159 [P] Add sorting to all table columns
- [ ] T160 [P] Optimize re-renders with React.memo on expensive components
- [ ] T161 [P] Add request debouncing for search inputs
- [ ] T162 [P] Implement virtual scrolling for large lists (react-window)
- [ ] T163 Code cleanup: Remove console.logs, unused imports, dead code
- [ ] T164 Add JSDoc comments to all services and utilities
- [ ] T165 Create deployment Docker Compose configuration in docker-compose.yml
- [ ] T166 Create production build scripts in package.json (backend and frontend)
- [ ] T167 Run quickstart.md validation (follow setup guide end-to-end)
- [ ] T168 Create CONTRIBUTING.md with development guidelines
- [ ] T169 Update README.md with complete project documentation

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately
- **Foundational (Phase 2)**: Depends on Setup completion - **BLOCKS all user stories**
- **User Stories (Phases 3-9)**: All depend on Foundational phase completion
  - Can proceed in parallel if team has capacity
  - Or sequentially in priority order (P1 → P2 → ... → P7)
- **Cross-Cutting (Phases 10-11)**: Can be implemented alongside user stories or after
- **Polish (Phase 12)**: Depends on all desired user stories being complete

### User Story Dependencies

All user stories are designed to be independently implementable after Foundation phase:

- **US1 (P1)**: Server Registration - No dependencies on other stories ✅
- **US2 (P2)**: Applications - Requires servers from US1, but independently testable ✅
- **US3 (P3)**: Streams - Requires applications from US2, but independently testable ✅
- **US4 (P4)**: Routes - Requires streams from US3, but independently testable ✅
- **US5 (P5)**: Ingest Config - Requires streams from US3, but independently testable ✅
- **US6 (P6)**: Credentials - Can be added to apps/streams, independently testable ✅
- **US7 (P7)**: API Access - Enhances all stories, can be tested independently ✅

### Within Each User Story

1. Shared types (can run in parallel with backend/frontend work)
2. Backend services (sequential within story, depends on types)
3. Backend API routes (sequential, depends on services)
4. Frontend hooks (can run in parallel with components)
5. Frontend components (many can run in parallel - marked [P])
6. Frontend pages (depends on components)
7. Integration (final step for each story)

### Parallel Opportunities

**Setup Phase (Phase 1)**: All 12 tasks can run in parallel

**Foundational Phase (Phase 2)**:
- Database tasks (T013-T016) can run in parallel
- Auth framework tasks (T017-T021) can run after database
- Backend infrastructure (T022-T029) many can run in parallel
- Frontend infrastructure (T030-T041) many can run in parallel

**Within Each User Story**: Tasks marked [P] can run in parallel

**Multiple User Stories**: After Foundation, US1-US7 can all be worked on in parallel by different team members

---

## Parallel Example: User Story 1

```bash
# Phase 3 User Story 1 parallel opportunities:

# Start together (different files):
Task T044: Create Server types (shared/types/server.ts)
Task T049: Create Server API hooks (frontend/src/hooks/useServers.ts)
Task T050: Create ServerList component (frontend/src/components/servers/ServerList.tsx)
Task T051: Create ServerCard component (frontend/src/components/servers/ServerCard.tsx)
Task T052: Create ServerForm component (frontend/src/components/servers/ServerForm.tsx)
Task T053: Create ServerDetailsDialog component (frontend/src/components/servers/ServerDetailsDialog.tsx)

# After backend services complete:
Task T048: Server API routes (depends on T045-T047 completion)

# After all components complete:
Task T054: Servers page (depends on T050-T053 completion)

# Final integration:
Task T055-T057: Add to routers and start polling
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

**Goal**: Deliver working server management in minimum time

1. ✅ Complete Phase 1: Setup (T001-T012) - ~2 hours
2. ✅ Complete Phase 2: Foundational (T013-T043) - ~1-2 days  **← CRITICAL BLOCKER**
3. ✅ Complete Phase 3: User Story 1 (T044-T057) - ~1-2 days
4. **STOP and VALIDATE**: Test server registration, viewing, editing, deletion
5. Deploy/demo basic server inventory system

**Value Delivered**: Administrators can centrally track Nimble servers with connection status

### Incremental Delivery (Add Value Story by Story)

**Recommended Approach**: Build and test each story independently

1. **Foundation** (Setup + Foundational) → Platform ready for features
2. **+US1** (Server Management) → Test independently → **Deploy MVP** 🎯
3. **+US2** (Applications) → Test independently → Deploy update
4. **+US3** (Streams) → Test independently → Deploy update
5. **+US4** (Routes) → Test independently → Deploy update
6. **+US5** (Ingest) → Test independently → Deploy update
7. **+US6** (Credentials) → Test independently → Deploy update
8. **+US7** (API) → Test independently → Deploy final version
9. **+Monitoring** → Add real-time updates
10. **+Polish** → Optimize and refine

**Each checkpoint** delivers a complete, independently testable increment of value.

### Parallel Team Strategy (3+ Developers)

**Week 1**: Everyone together
- Complete Setup (Phase 1) together
- Complete Foundational (Phase 2) together - **CRITICAL**
- Validate authentication and database working

**Week 2+**: Split by user stories
- **Developer A**: US1 (Server Management) - MVP focus
- **Developer B**: US2 (Applications) + US3 (Streams)
- **Developer C**: US4 (Routes) + US5 (Ingest)

**Week 3**: Integration & Polish
- **Developer A**: US6 (Credentials) + US7 (API)
- **Developer B**: Monitoring (Phase 10)
- **Developer C**: Audit Logging (Phase 11)
- **Everyone**: Polish (Phase 12) together

**Result**: All 7 user stories complete in ~3 weeks with 3 developers

### Sequential Solo Strategy (1 Developer)

**Recommended Priority Order**:
1. Phase 1 + 2: Setup + Foundation (~2-3 days)
2. Phase 3: US1 - Server Management (~2 days) → **MVP deployed**
3. Phase 4: US2 - Applications (~1-2 days)
4. Phase 5: US3 - Streams (~1-2 days)
5. Phase 6: US4 - Routes (~2 days)
6. Phase 10: Monitoring (~1 day) - Insert here for real-time value
7. Phase 7: US5 - Ingest (~2 days)
8. Phase 8: US6 - Credentials (~1-2 days)
9. Phase 9: US7 - API enhancements (~1 day)
10. Phase 11: Audit Logging (~1 day)
11. Phase 12: Polish (~2-3 days)

**Total**: ~4-5 weeks for complete platform (solo developer)

---

## Task Summary

**Total Tasks**: 169

**Tasks by Phase**:
- Phase 1 (Setup): 12 tasks
- Phase 2 (Foundational): 31 tasks **← BLOCKING**
- Phase 3 (US1 - Servers): 14 tasks 🎯 MVP
- Phase 4 (US2 - Applications): 13 tasks
- Phase 5 (US3 - Streams): 14 tasks
- Phase 6 (US4 - Routes): 13 tasks
- Phase 7 (US5 - Ingest): 14 tasks
- Phase 8 (US6 - Credentials): 12 tasks
- Phase 9 (US7 - API): 9 tasks
- Phase 10 (Monitoring): 11 tasks
- Phase 11 (Audit): 8 tasks
- Phase 12 (Polish): 18 tasks

**Parallel Opportunities**: 87 tasks marked [P] can run in parallel with other tasks in same phase

**Suggested MVP Scope**: Phase 1 + Phase 2 + Phase 3 (US1) = 57 tasks = Server Management working

**Full Platform**: All 169 tasks = Complete KAILASA Live platform with all 7 user stories

---

## Notes

- **[P] markers**: Different files, no dependencies, safe to parallelize
- **[Story] labels**: Maps each task to specific user story for traceability
- **Independent Testing**: Each user story designed to be tested without others
- **Checkpoint Strategy**: Stop after each user story phase to validate independently
- **Commit Strategy**: Commit after each task or logical group of [P] tasks
- **Foundation First**: Phase 2 MUST complete before any user story work begins
- **Type Safety**: Shared types enable parallel frontend/backend development
- **API-First**: All UI operations backed by API (supports US7 automation goals)

Ready for implementation! Start with `T001` and proceed sequentially (or in parallel where marked [P]).
