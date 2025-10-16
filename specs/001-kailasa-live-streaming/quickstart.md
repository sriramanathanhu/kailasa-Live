# Quickstart Guide: KAILASA Live Platform

**Feature**: KAILASA Live - Streaming Management Platform
**Branch**: `001-kailasa-live-streaming`
**Date**: 2025-10-14

## Overview

This quickstart guide will help you set up and run the KAILASA Live platform for local development and testing.

## Prerequisites

### Required Software
- **Node.js**: v20 LTS or higher ([download](https://nodejs.org/))
- **PostgreSQL**: v15 or higher ([download](https://www.postgresql.org/download/))
- **npm**: Comes with Node.js (v9+ recommended)
- **Git**: For version control

### Optional Tools
- **Docker**: For containerized development (alternative to local PostgreSQL)
- **Postman** or **Insomnia**: For API testing
- **VS Code**: Recommended IDE with extensions:
  - Prisma (syntax highlighting)
  - ESLint (linting)
  - Prettier (formatting)

## Quick Setup (5 minutes)

### 1. Clone and Install Dependencies

```bash
# Clone the repository
git clone <repository-url>
cd kailasa_live

# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install

# Return to root
cd ..
```

### 2. Database Setup

**Option A: Local PostgreSQL**
```bash
# Create database (run in psql or pgAdmin)
createdb kailasa_live_dev

# Or using psql
psql -U postgres
CREATE DATABASE kailasa_live_dev;
\q
```

**Option B: Docker PostgreSQL**
```bash
# Run PostgreSQL in Docker
docker run --name kailasa-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=kailasa_live_dev \
  -p 5432:5432 \
  -d postgres:15
```

### 3. Configure Environment

```bash
# Backend environment
cd backend
cp .env.example .env

# Edit .env file with your settings:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/kailasa_live_dev"
# JWT_SECRET="your-secret-key-change-in-production"
# ENCRYPTION_KEY="32-character-encryption-key-here!"
# PORT=3000
# NODE_ENV=development

# Frontend environment
cd ../frontend
cp .env.example .env

# Edit .env file:
# VITE_API_URL=http://localhost:3000/api/v1
```

### 4. Initialize Database

```bash
cd backend

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev --name initial

# Seed database with admin user
npm run seed
```

**Default Admin Credentials** (created by seed):
- Username: `admin`
- Password: `admin123`

⚠️ **Change these credentials immediately after first login!**

### 5. Start Development Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev

# Backend runs on http://localhost:3000
# API available at http://localhost:3000/api/v1
# Health check: http://localhost:3000/api/v1/health
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev

# Frontend runs on http://localhost:5173 (Vite default)
# Opens automatically in browser
```

### 6. Verify Setup

1. Open browser to `http://localhost:5173`
2. Login with admin credentials
3. You should see the KAILASA Live dashboard

## First Steps

### Register Your First Nimble Server

1. **Navigate** to Servers page
2. **Click** "Add Server"
3. **Fill in** server details:
   - Name: `My First Server`
   - Hostname: `your-nimble-server-hostname`
   - Port: `8081` (default Nimble management port)
   - Username: (Nimble server username)
   - Password: (Nimble server password)
4. **Submit** - Server will be validated and added

### Create an Application

1. **Select** your registered server
2. **Click** "Add Application"
3. **Configure**:
   - Name: `live`
   - Path: `/live`
   - Description: "Live streaming application"
4. **Save**

### Configure a Stream

1. **Navigate** to application
2. **Click** "Add Stream"
3. **Set up**:
   - Name: `stream1`
   - Configure ingest protocol (RTMP, RTSP, SRT, or WebRTC)
4. **Save**

### Create a Route

1. **Select** stream
2. **Click** "Add Route"
3. **Choose type**:
   - **Pull**: Ingest from remote source
   - **Push**: Republish to destination
   - **Transmux**: Protocol conversion
4. **Configure** URLs and credentials
5. **Save** and enable

## API Testing

### Authentication

```bash
# Login to get JWT token
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "admin",
    "password": "admin123"
  }'

# Response:
# {
#   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
#   "user": { "id": "...", "username": "admin", "role": "ADMIN" }
# }

# Save token for subsequent requests
export TOKEN="your-jwt-token-here"
```

### Server Management

```bash
# List all servers
curl http://localhost:3000/api/v1/servers \
  -H "Authorization: Bearer $TOKEN"

# Register a server
curl -X POST http://localhost:3000/api/v1/servers \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Production Server",
    "hostname": "stream.example.com",
    "port": 8081,
    "username": "admin",
    "password": "secret"
  }'

# Get server details
curl http://localhost:3000/api/v1/servers/{serverId} \
  -H "Authorization: Bearer $TOKEN"
```

### Application Management

```bash
# Create application
curl -X POST http://localhost:3000/api/v1/servers/{serverId}/applications \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "live",
    "path": "/live",
    "description": "Live streaming",
    "enabled": true
  }'

# List applications
curl http://localhost:3000/api/v1/servers/{serverId}/applications \
  -H "Authorization: Bearer $TOKEN"
```

## Development Workflow

### Running Tests

```bash
# Backend tests
cd backend
npm test                    # Run all tests
npm run test:unit           # Unit tests only
npm run test:integration    # Integration tests
npm run test:coverage       # With coverage report

# Frontend tests
cd frontend
npm test                    # Vitest unit tests
npm run test:e2e            # Playwright E2E tests
```

### Code Quality

```bash
# Linting
npm run lint                # Check for issues
npm run lint:fix            # Auto-fix issues

# Type checking
npm run type-check          # TypeScript compilation check

# Formatting
npm run format              # Prettier formatting
```

### Database Operations

```bash
cd backend

# Create new migration
npx prisma migrate dev --name add_new_feature

# Reset database (WARNING: deletes all data)
npx prisma migrate reset

# Open Prisma Studio (database GUI)
npx prisma studio
# Opens on http://localhost:5555

# Generate Prisma Client after schema changes
npx prisma generate
```

### Debugging

**Backend Debugging:**
```bash
# VS Code launch.json for backend debugging
{
  "type": "node",
  "request": "launch",
  "name": "Debug Backend",
  "runtimeExecutable": "npm",
  "runtimeArgs": ["run", "dev"],
  "cwd": "${workspaceFolder}/backend",
  "console": "integratedTerminal"
}
```

**Frontend Debugging:**
- Use browser DevTools
- React DevTools extension recommended
- Redux DevTools if using Redux (not current design)

**Database Debugging:**
```bash
# View logs
tail -f backend/logs/app.log

# Query database directly
psql -U postgres -d kailasa_live_dev

# Check Nimble API communication
# (logs will show in backend console with debug level)
```

## Common Tasks

### Add a New User

```bash
# Via API
curl -X POST http://localhost:3000/api/v1/users \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "operator1",
    "email": "operator@example.com",
    "password": "SecurePass123!",
    "role": "OPERATOR"
  }'
```

### Monitor Real-Time Status

**Via SSE (Server-Sent Events):**
```bash
# Connect to SSE stream
curl -N http://localhost:3000/api/v1/events/status \
  -H "Authorization: Bearer $TOKEN"

# Will receive events like:
# event: server_status
# data: {"serverId":"abc-123","status":"online"}
#
# event: stream_status
# data: {"streamId":"xyz-789","status":"active","viewerCount":42}
```

**Via Frontend:**
- Dashboard auto-refreshes every 30 seconds
- Stream details show live metrics
- Connection status indicators update in real-time

### Export Configuration

```bash
# Get all configuration as JSON
curl http://localhost:3000/api/v1/servers?include=applications,streams,routes \
  -H "Authorization: Bearer $TOKEN" \
  > config-backup.json
```

### View Audit Logs

```bash
# Recent changes
curl "http://localhost:3000/api/v1/audit?limit=50" \
  -H "Authorization: Bearer $TOKEN"

# Filter by entity
curl "http://localhost:3000/api/v1/audit?entity=server&entityId={serverId}" \
  -H "Authorization: Bearer $TOKEN"
```

## Troubleshooting

### Backend Won't Start

**Issue**: Database connection error
```
Error: P1001: Can't reach database server
```

**Solution**:
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Verify DATABASE_URL in .env
# Make sure database exists:
psql -U postgres -l | grep kailasa_live_dev
```

**Issue**: Port already in use
```
Error: listen EADDRINUSE: address already in use :::3000
```

**Solution**:
```bash
# Find and kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Or change PORT in backend/.env
```

### Frontend Build Errors

**Issue**: Module not found errors

**Solution**:
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

**Issue**: TypeScript errors

**Solution**:
```bash
# Check tsconfig.json settings
npm run type-check

# Ensure all @types packages installed
npm install --save-dev @types/node @types/react
```

### Nimble Server Connection Issues

**Issue**: Server shows "OFFLINE" or "ERROR"

**Checklist**:
1. ✅ Nimble server is running and accessible
2. ✅ Correct hostname/IP and port configured
3. ✅ Network firewalls allow connection
4. ✅ Credentials are correct
5. ✅ Nimble API is enabled and responding

**Test Connection**:
```bash
# Use server validation endpoint
curl -X POST http://localhost:3000/api/v1/servers/{serverId}/validate \
  -H "Authorization: Bearer $TOKEN"
```

### Database Migration Issues

**Issue**: Migration fails

**Solution**:
```bash
# Check migration history
npx prisma migrate status

# If needed, mark migration as applied manually
# (Only if you're sure it was applied)
npx prisma migrate resolve --applied {migration_name}

# Or reset and reapply (DELETES ALL DATA)
npx prisma migrate reset
```

## Production Deployment

### Build for Production

```bash
# Build backend
cd backend
npm run build
# Creates dist/ directory

# Build frontend
cd frontend
npm run build
# Creates dist/ directory with static files
```

### Environment Configuration

Create production `.env` files with:
```env
# Backend production
DATABASE_URL="postgresql://user:pass@production-db:5432/kailasa_live"
JWT_SECRET="strong-random-secret-change-me"
ENCRYPTION_KEY="32-char-production-encryption-key"
PORT=3000
NODE_ENV=production
POLLING_INTERVAL_MS=30000
```

### Database Migrations

```bash
# In production, use migrate deploy (doesn't prompt)
npx prisma migrate deploy
```

### Running Production Build

```bash
# Backend
cd backend
npm start

# Serve frontend static files with nginx/apache/etc.
# Or use Node.js static server:
npx serve -s frontend/dist -p 80
```

### Docker Deployment (Optional)

```bash
# Build images
docker-compose build

# Run services
docker-compose up -d

# Check logs
docker-compose logs -f
```

## Next Steps

1. **Read Documentation**: Review [spec.md](spec.md), [data-model.md](data-model.md), [research.md](research.md)
2. **Explore API**: Open http://localhost:3000/api/docs (Swagger UI when implemented)
3. **Review Code**: Familiarize yourself with backend/src and frontend/src structures
4. **Run Tests**: Execute test suites to understand test patterns
5. **Check Audit Logs**: Review `/api/v1/audit` to understand activity tracking

## Resources

### API Documentation
- **OpenAPI Spec**: [contracts/openapi.yaml](contracts/openapi.yaml)
- **Swagger UI**: http://localhost:3000/api/docs (once implemented)

### Database
- **Prisma Studio**: http://localhost:5555 (run `npx prisma studio`)
- **Schema**: `backend/prisma/schema.prisma`

### Code Structure
- **Backend**: `backend/src/`
- **Frontend**: `frontend/src/`
- **Tests**: `backend/tests/`, `frontend/tests/`

### Development Tools
- **Logs**: `backend/logs/app.log`
- **Database GUI**: Prisma Studio, pgAdmin, DBeaver
- **API Testing**: Postman, Insomnia, curl

## Getting Help

### Common Commands Reference

```bash
# Development
npm run dev              # Start dev server
npm test                 # Run tests
npm run lint             # Lint code
npm run type-check       # TypeScript check

# Database
npx prisma studio        # Open database GUI
npx prisma generate      # Generate Prisma Client
npx prisma migrate dev   # Create and apply migration
npx prisma migrate reset # Reset database

# Production
npm run build            # Build for production
npm start                # Run production server
npx prisma migrate deploy # Apply migrations (production)
```

### Support Resources
- Project Documentation: `/specs/001-kailasa-live-streaming/`
- Feature Specification: [spec.md](spec.md)
- Technical Research: [research.md](research.md)
- Data Model: [data-model.md](data-model.md)
- API Contracts: [contracts/openapi.yaml](contracts/openapi.yaml)

---

**Happy Streaming! 🚀**

For implementation tasks, see [tasks.md](tasks.md) (generated by `/speckit.tasks` command).
