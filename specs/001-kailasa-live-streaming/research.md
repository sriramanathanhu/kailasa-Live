# Technical Research: KAILASA Live Platform

**Feature**: KAILASA Live - Streaming Management Platform
**Branch**: `001-kailasa-live-streaming`
**Date**: 2025-10-14
**Purpose**: Resolve technical unknowns and establish technology stack for implementation

## Research Overview

This document resolves all "NEEDS CLARIFICATION" items from the Technical Context and establishes concrete technology decisions for the KAILASA Live platform implementation.

## Technology Stack Decisions

### 1. Backend Language and Framework

**Decision**: Node.js 20 LTS + TypeScript 5.x + Express.js 4.x

**Rationale**:
- **Type Safety**: TypeScript provides compile-time type checking reducing runtime errors
- **Node.js Ecosystem**: Mature ecosystem with excellent HTTP client libraries for Nimble API integration
- **Express.js**: Proven, lightweight framework perfect for REST API development
- **Async/Await Support**: Native async handling critical for managing multiple Nimble server connections
- **JSON Handling**: First-class JSON support for API communication
- **Community Support**: Large community, extensive documentation, abundant libraries

**Alternatives Considered**:
- **Python + FastAPI**: Excellent for API development but Node.js async model better suited for real-time monitoring
- **Go + Gin/Echo**: Superior performance but steeper learning curve and smaller ecosystem for web APIs
- **Java + Spring Boot**: Enterprise-grade but excessive complexity for this use case

**Implementation Notes**:
- Use TypeScript strict mode for maximum type safety
- Leverage Express middleware for authentication, validation, error handling
- Use async/await for all I/O operations (database, Nimble API calls)

---

### 2. Frontend Framework

**Decision**: React 18.x + TypeScript + Vite

**Rationale**:
- **React Ecosystem**: Largest ecosystem with component libraries, state management, routing solutions
- **TypeScript Integration**: Seamless TypeScript support with excellent tooling
- **Component Reusability**: Component model perfect for hierarchical UI (Servers → Applications → Streams)
- **Vite Build Tool**: Fast development server and optimized production builds
- **Real-time Updates**: React hooks and context enable efficient state management for live monitoring
- **Developer Experience**: Hot module replacement, fast refresh, excellent debugging

**Alternatives Considered**:
- **Vue 3**: Simpler learning curve but smaller ecosystem and fewer enterprise UI libraries
- **Angular**: Full framework with everything included but excessive for this scope
- **Svelte**: Excellent performance but smaller ecosystem and less mature tooling

**UI Component Library Decision**: Material-UI (MUI) v5
- Comprehensive component library with professional design
- Excellent data table components for server/stream listings
- Built-in form components with validation support
- Responsive design out of the box

**State Management**: React Context + Custom Hooks (React Query for server state)
- React Query handles API calls, caching, real-time updates efficiently
- Local state with Context API for UI state
- Avoids complexity of Redux for this use case

---

### 3. Database Storage

**Decision**: PostgreSQL 15+

**Rationale**:
- **Relational Model**: Perfect fit for hierarchical data (Server → Application → Stream → Route)
- **ACID Compliance**: Critical for configuration integrity
- **JSON Support**: Native JSONB for storing protocol-specific configuration
- **Foreign Keys**: Database-level referential integrity enforcement for deletion constraints
- **Performance**: Excellent query performance for filtering/searching servers and streams
- **Mature Ecosystem**: Well-supported Node.js drivers (pg, TypeORM, Prisma)
- **Open Source**: No licensing costs, community-driven

**Alternatives Considered**:
- **MongoDB**: Good for flexible schemas but loses relational integrity benefits
- **MySQL**: Good option but PostgreSQL's JSONB and advanced features provide more value
- **SQLite**: Too simple for multi-user concurrent access requirements

**ORM Decision**: Prisma 5.x
- Type-safe database client auto-generated from schema
- Excellent TypeScript integration
- Built-in migration system
- Query optimization and connection pooling
- Developer-friendly query syntax

---

### 4. Testing Frameworks

**Backend Testing Decision**:
- **Unit Tests**: Jest 29.x (TypeScript support, mocking, coverage)
- **Integration Tests**: Jest + Supertest (HTTP endpoint testing)
- **Contract Tests**: Jest + nock (HTTP mocking for Nimble API)
- **Coverage Target**: >80% for services and API endpoints

**Frontend Testing Decision**:
- **Unit Tests**: Vitest (Vite-native, fast, Jest-compatible API)
- **Component Tests**: React Testing Library (user-centric testing)
- **E2E Tests**: Playwright (real browser testing, multi-browser support)
- **Coverage Target**: >70% for components and services

**Rationale**:
- Jest is industry standard with excellent TypeScript support
- Supertest perfect for testing Express APIs
- React Testing Library promotes accessibility-focused testing
- Playwright provides reliable cross-browser E2E testing
- Vitest aligns with Vite tooling for faster test execution

---

### 5. Nimble Server API Integration

**Decision**: Custom HTTP client using axios 1.x with retry logic

**Rationale**:
- **Axios Features**: Interceptors, request/response transformation, timeout handling
- **Retry Logic**: Needed for unreliable network connections to Nimble servers
- **Connection Pooling**: Keep-alive connections for efficient polling
- **Error Handling**: Comprehensive error handling for offline servers
- **TypeScript Support**: Full type definitions available

**Implementation Strategy**:
- Create NimbleClient class wrapping axios with retry logic (exponential backoff)
- Implement connection validation on server registration
- Poll server status every 30 seconds (configurable)
- Queue configuration changes and apply with retry on failure
- Log all Nimble API interactions for troubleshooting

**Nimble API Documentation Assumption**:
- Assumes Nimble exposes REST or HTTP-based management API
- Will need to consult actual Nimble API documentation during implementation
- If Nimble uses proprietary protocol, may need to wrap nimble-cli or use SSH commands

---

### 6. Authentication and Security

**Decision**: JWT-based authentication with bcrypt password hashing

**Authentication Stack**:
- **JWT (JSON Web Tokens)**: Stateless authentication for API
- **bcrypt**: Password hashing (10 rounds)
- **express-jwt**: Middleware for token validation
- **Secure Cookie Storage**: HTTPOnly cookies for frontend token storage

**Security Measures**:
- Passwords hashed with bcrypt before storage
- Nimble server credentials encrypted at rest (AES-256)
- HTTPS required for production deployment
- CORS configured for frontend origin only
- Rate limiting on authentication endpoints
- Input validation with express-validator
- SQL injection prevention via Prisma parameterized queries

**Credential Encryption**:
- Use Node.js crypto module with AES-256-GCM
- Store encryption key in environment variable (not in codebase)
- Decrypt credentials only when needed for Nimble API calls

---

### 7. Real-Time Monitoring Architecture

**Decision**: Polling-based approach with server-sent events (SSE) for status updates

**Architecture**:
- **Backend**: Background polling service checking Nimble servers every 30s
- **Frontend**: SSE connection for real-time status updates
- **Fallback**: WebSocket if SSE proves insufficient

**Rationale**:
- SSE simpler than WebSockets for one-way server→client communication
- Polling interval balances freshness vs. Nimble server load
- Background polling decouples UI from Nimble server latency
- Status cached in database for dashboard queries

**Implementation**:
- Node.js EventEmitter for internal event bus
- SSE endpoint `/api/events/status` for frontend subscriptions
- Persist latest status in database for historical queries
- Exponential backoff for failed server connections

---

### 8. Development and Deployment Tools

**Package Management**: npm (Node.js default)

**Code Quality Tools**:
- **Linting**: ESLint with TypeScript plugin + Prettier
- **Type Checking**: TypeScript compiler (strict mode)
- **Pre-commit Hooks**: Husky + lint-staged

**Build and Deployment**:
- **Backend**: tsc (TypeScript compiler) + Node.js
- **Frontend**: Vite build → static files
- **Containerization**: Docker + Docker Compose for local development
- **Environment Management**: dotenv for configuration

**CI/CD** (Future):
- GitHub Actions for automated testing and builds
- Deployment to Docker containers or traditional Node.js hosting

---

### 9. API Design Standards

**Decision**: RESTful API with OpenAPI 3.0 specification

**REST Principles**:
- Resource-based URLs: `/api/servers`, `/api/servers/{id}/applications`
- HTTP methods: GET (read), POST (create), PUT/PATCH (update), DELETE (remove)
- JSON request/response bodies
- Standard HTTP status codes
- Consistent error response format

**API Versioning**: URL-based versioning (`/api/v1/...`)

**Documentation**: OpenAPI 3.0 spec with Swagger UI
- Auto-generated from code annotations or written manually
- Interactive API explorer for development and testing
- Type definitions exportable for frontend

---

### 10. Error Handling and Logging

**Logging Decision**: Winston 3.x

**Log Levels**:
- **error**: Nimble API failures, database errors, critical issues
- **warn**: Failed connection attempts, degraded performance
- **info**: Server registration, configuration changes, user actions
- **debug**: Detailed operation logs (development only)

**Log Destinations**:
- Console output (structured JSON for production)
- File rotation for persistent logs
- Future: Log aggregation service (ELK stack, Datadog, etc.)

**Error Handling**:
- Global error handler middleware in Express
- Consistent error response format: `{error: {code, message, details}}`
- User-friendly messages with technical details in logs
- Stack traces logged but not exposed to frontend

---

### 11. Configuration Management

**Decision**: Environment variables + config files

**Environment Variables** (.env file):
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret for JWT signing
- `ENCRYPTION_KEY`: AES encryption key for credentials
- `PORT`: Backend API port (default 3000)
- `NODE_ENV`: development|production
- `POLLING_INTERVAL_MS`: Nimble server polling interval (default 30000)

**Config Files**:
- TypeScript config file for typed configuration access
- Validation on startup (fail fast if missing required env vars)
- Separate .env files for development/production

---

### 12. Performance Optimization Strategies

**Backend Performance**:
- Database connection pooling (Prisma default)
- Query optimization with indexes on foreign keys and frequently filtered columns
- Caching server status in memory (Redis future option)
- Batch Nimble API calls where possible
- Async/await for non-blocking I/O

**Frontend Performance**:
- Code splitting by route (React.lazy + Suspense)
- Virtual scrolling for large server/stream lists (react-window)
- Debounced search and filter inputs
- React Query caching for API responses
- Optimistic UI updates for better perceived performance

**Monitoring**:
- Response time tracking for API endpoints
- Database query performance monitoring
- Memory usage monitoring for polling service
- Nimble API call success/failure rates

---

## Integration Patterns

### Nimble Server Communication Pattern

```
KAILASA Live Backend
    ↓ (1) Configuration Request
Nimble Server API
    ↓ (2) Status/Metrics Polling (every 30s)
Nimble Server API
    ↓ (3) Push Configuration Changes
Nimble Server API
    ← (4) Error Handling & Retry Logic
```

**Flow**:
1. User configures route via KAILASA UI
2. Backend validates and stores in database
3. Backend sends configuration to Nimble API
4. Polling service monitors Nimble server status
5. Status updates pushed to frontend via SSE
6. Frontend displays real-time status

---

### Data Flow Architecture

```
Frontend (React)
    ↓ HTTP REST API
Backend API (Express)
    ↓ Prisma ORM
PostgreSQL Database
    ↓ Background Polling Service
Nimble Servers (multiple)
    ↓ Server-Sent Events (SSE)
Frontend (React) - Real-time Updates
```

---

## Dependencies Summary

### Backend Dependencies (package.json)
```json
{
  "dependencies": {
    "express": "^4.18.0",
    "typescript": "^5.3.0",
    "@prisma/client": "^5.7.0",
    "bcrypt": "^5.1.1",
    "jsonwebtoken": "^9.0.2",
    "express-jwt": "^8.4.1",
    "axios": "^1.6.0",
    "express-validator": "^7.0.1",
    "winston": "^3.11.0",
    "dotenv": "^16.3.1",
    "cors": "^2.8.5"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.0",
    "jest": "^29.7.0",
    "supertest": "^6.3.3",
    "prisma": "^5.7.0",
    "eslint": "^8.55.0",
    "prettier": "^3.1.0",
    "ts-node": "^10.9.2"
  }
}
```

### Frontend Dependencies (package.json)
```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "@mui/material": "^5.15.0",
    "@emotion/react": "^11.11.1",
    "@tanstack/react-query": "^5.12.0",
    "axios": "^1.6.0"
  },
  "devDependencies": {
    "vite": "^5.0.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vitest": "^1.0.0",
    "@testing-library/react": "^14.1.0",
    "@playwright/test": "^1.40.0"
  }
}
```

---

## Development Workflow

### Initial Setup
1. Clone repository
2. Install dependencies: `npm install` (both backend and frontend)
3. Set up PostgreSQL database
4. Copy `.env.example` to `.env` and configure
5. Run migrations: `npx prisma migrate dev`
6. Seed database (optional): `npm run seed`
7. Start backend: `npm run dev` (runs with ts-node-dev for hot reload)
8. Start frontend: `npm run dev` (Vite dev server)

### Testing Workflow
1. Run unit tests: `npm test`
2. Run integration tests: `npm run test:integration`
3. Run E2E tests: `npm run test:e2e`
4. Check coverage: `npm run test:coverage`
5. Type checking: `npm run type-check`
6. Linting: `npm run lint`

### Deployment Workflow
1. Build backend: `npm run build` (TypeScript → JavaScript)
2. Build frontend: `npm run build` (Vite production build)
3. Run migrations: `npx prisma migrate deploy`
4. Start production: `npm start`
5. Health check: `GET /api/health`

---

## Risk Mitigation

### Nimble API Unknown Risks
**Risk**: Nimble API may not match assumptions (different protocol, authentication, etc.)
**Mitigation**:
- Design abstraction layer (NimbleClient interface) allowing implementation swap
- Spike task to test actual Nimble API integration before full implementation
- Document Nimble API assumptions clearly in code comments

### Performance Risks
**Risk**: Polling 50 servers every 30s may overwhelm backend
**Mitigation**:
- Implement connection pooling and request batching
- Make polling interval configurable per server
- Monitor backend CPU/memory usage
- Consider Redis caching if database becomes bottleneck

### Security Risks
**Risk**: Credential storage and transmission vulnerabilities
**Mitigation**:
- Encrypt all credentials at rest (AES-256)
- Use HTTPS for all communication
- Never log credentials (sanitize logs)
- Regular security audits of dependencies (npm audit)
- Input validation on all API endpoints

---

## Open Questions for Implementation

1. **Nimble API Documentation**: Need official Nimble API documentation to finalize integration approach
2. **Authentication Strategy**: Should we implement user management or integrate with existing SSO?
3. **Deployment Target**: On-premises servers, cloud (AWS/Azure/GCP), or Docker containers?
4. **Multi-tenancy**: Future requirement for multiple organizations/tenants?
5. **Backup Strategy**: Database backup and disaster recovery requirements?

These questions should be addressed during implementation planning or confirmed with stakeholders.

---

## Conclusion

All technical unknowns have been resolved with concrete technology decisions:
- **Backend**: Node.js 20 + TypeScript + Express + PostgreSQL + Prisma
- **Frontend**: React 18 + TypeScript + Vite + Material-UI + React Query
- **Testing**: Jest + Supertest + Vitest + React Testing Library + Playwright
- **Security**: JWT authentication + bcrypt + AES-256 encryption
- **Monitoring**: Polling + Server-Sent Events for real-time updates

This stack provides:
- **Type Safety**: Full-stack TypeScript eliminates entire classes of bugs
- **Developer Experience**: Fast builds, hot reload, excellent tooling
- **Performance**: Async I/O, efficient polling, optimized queries
- **Scalability**: Connection pooling, caching, code splitting
- **Maintainability**: Clear separation of concerns, comprehensive testing

Ready to proceed to Phase 1: Data Model and API Contract design.
