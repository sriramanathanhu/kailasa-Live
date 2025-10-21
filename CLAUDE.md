# kailasa_live Development Guidelines

Auto-generated from all feature plans. Last updated: 2025-10-16

## Active Technologies
- Node.js 20 LTS + TypeScript 5.x
- Express.js 4.x (Backend API)
- React 18.x + Vite 5.x (Frontend)
- PostgreSQL 15+ with Prisma ORM
- Material-UI v5
- TypeScript 5.x, React 18.x (001-kailasa-live-streaming)
- PostgreSQL 15+ via backend REST API (no direct frontend database access) (001-kailasa-live-streaming)

## Project Structure
```
backend/          - Express API server
frontend/         - React SPA
shared/types/     - Shared TypeScript types
Caddyfile        - Reverse proxy configuration
PORT_ALLOCATION.md - Port usage documentation
```

## Port Allocation

**CRITICAL**: Always check and use free ports. This application uses:
- **Backend API**: Port 3000 (internal, proxied via Caddy)
- **Frontend Dev**: Port 5100 (development only)
- **Production**: https://live.ecitizen.media (via Caddy on ports 80/443)

### Port Selection Rules
1. **Check current usage**: Run `netstat -tuln | grep LISTEN` before assigning ports
2. **Occupied ports**: 22, 53, 80, 443, 1935, 2019, 2022, 2443, 3008, 4200, 5432, 5433, 6379
3. **Available ranges**: 3000-3099 (backend), 5100-5199 (frontend dev)
4. **Document changes**: Update PORT_ALLOCATION.md when ports change

## Commands

### Development
```bash
# Backend
cd backend
npm install
cp .env.example .env  # Edit with real values
npx prisma migrate dev
npm run dev           # Starts on port 3000

# Frontend
cd frontend
npm install
cp .env.example .env  # Edit with real values
npm run dev           # Starts on port 5100
```

### Production Build
```bash
# Backend
cd backend
npm run build
npm start

# Frontend
cd frontend
npm run build         # Output: dist/

# Deploy Caddy config
sudo cp Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## Code Style
- TypeScript strict mode enabled
- ESLint + Prettier configured
- Single quotes, 2-space indentation, 100-char line width

## Domain Configuration
- **Production**: live.ecitizen.media
- **Backend API**: https://live.ecitizen.media/api
- **Health Check**: https://live.ecitizen.media/health

## Recent Changes
- 001-kailasa-live-streaming: Added TypeScript 5.x, React 18.x
- 001-kailasa-live-streaming: Full MVP implementation (Phase 1 + 2 + frontend)
- Port allocation: Backend 3000, Frontend dev 5100

<!-- MANUAL ADDITIONS START -->
<!-- MANUAL ADDITIONS END -->
