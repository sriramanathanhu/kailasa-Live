# KAILASA Live - Streaming Management Platform

A web-based management platform for configuring and managing Nimble Streamer servers, applications, streams, and routes.

## Features

- **Server Management**: Register and monitor Nimble Streamer servers
- **Application Configuration**: Create and manage streaming applications
- **Stream Management**: Configure ingest and publishing streams
- **Route Configuration**: Set up ABR and transmuxing routes
- **Real-time Monitoring**: Track connection status and health
- **Secure Credentials**: Encrypted storage of server credentials
- **Audit Logging**: Complete history of configuration changes
- **🆕 Nimble Integration**: Automatic configuration sync with zero-downtime hot-reload
- **🆕 Auto-Sync**: Database changes automatically propagate to Nimble servers
- **🆕 Backup & Rollback**: Version control with one-click restore
- **🆕 ABR Auto-Detection**: Intelligent adaptive bitrate ladder creation

## Technology Stack

### Backend
- Node.js 20 LTS
- TypeScript 5.x
- Express.js 4.x
- Prisma ORM 5.x
- PostgreSQL 15+
- JWT Authentication
- AES-256-GCM Encryption

### Frontend
- React 18.x
- TypeScript 5.x
- Vite 5.x
- Material-UI v5
- React Query
- React Router v6

## Prerequisites

- Node.js >= 20.0.0
- npm >= 9.0.0
- PostgreSQL >= 15
- Git

## Quick Start

### 1. Clone the repository

```bash
git clone <repository-url>
cd kailasa_live
```

### 2. Install dependencies

```bash
# Install backend dependencies
cd backend
npm install

# Install frontend dependencies
cd ../frontend
npm install
```

### 3. Configure environment

```bash
# Backend configuration
cd backend
cp .env.example .env
# Edit .env with your database credentials and secrets

# Frontend configuration
cd ../frontend
cp .env.example .env
# Edit .env with your API endpoint
```

### 4. Setup database

```bash
cd backend
npm run prisma:generate
npm run prisma:migrate
npm run seed  # Optional: seed with initial data
```

### 5. Start development servers

```bash
# Terminal 1: Start backend
cd backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev
```

The backend API will be available at `http://localhost:3000`
The frontend application will be available at `http://localhost:5173`

## Development

### Backend Commands

```bash
npm run dev              # Start development server
npm run build            # Build for production
npm run start            # Start production server
npm run prisma:generate  # Generate Prisma client
npm run prisma:migrate   # Run database migrations
npm run prisma:studio    # Open Prisma Studio
npm run test             # Run tests
npm run lint             # Lint code
npm run format           # Format code
```

### Frontend Commands

```bash
npm run dev         # Start development server
npm run build       # Build for production
npm run preview     # Preview production build
npm run test        # Run unit tests
npm run e2e         # Run E2E tests
npm run lint        # Lint code
npm run format      # Format code
```

## Project Structure

```
kailasa_live/
├── backend/
│   ├── prisma/          # Database schema and migrations
│   ├── src/
│   │   ├── config/      # Configuration
│   │   ├── controllers/ # Route controllers
│   │   ├── middleware/  # Express middleware
│   │   ├── models/      # Data models
│   │   ├── routes/      # API routes
│   │   ├── services/    # Business logic
│   │   └── utils/       # Utilities
│   └── tests/           # Backend tests
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   ├── pages/       # Page components
│   │   ├── services/    # API services
│   │   ├── hooks/       # Custom hooks
│   │   ├── utils/       # Utilities
│   │   └── types/       # TypeScript types
│   └── tests/           # Frontend tests
├── shared/
│   └── types/           # Shared TypeScript types
└── specs/               # Feature specifications
```

## Nimble Streamer Integration

KAILASA Live includes automatic Nimble Streamer configuration management with zero-downtime updates.

### Key Features
- ⚡ **Auto-Sync**: Database changes automatically propagate to Nimble servers
- 📦 **Backup & Rollback**: Version control with one-click restore to any previous version
- 🔐 **Secure SSH**: Private key authentication for configuration file transfers
- 🎯 **ABR Auto-Detection**: Automatically creates adaptive bitrate ladders from stream names
- ✅ **Validation**: Pre-upload configuration validation prevents errors
- 📊 **Monitoring**: Real-time server statistics and active connection tracking

### Quick Setup

1. **Configure SSH Access** to your Nimble server:
```bash
ssh-keygen -t ed25519 -f /root/.ssh/nimble_ed25519 -N ""
ssh-copy-id -i /root/.ssh/nimble_ed25519.pub nimble-user@nimble-server
```

2. **Add environment variables** to `backend/.env`:
```env
NIMBLE_SSH_HOST=your-nimble-server-ip
NIMBLE_SSH_PORT=22
NIMBLE_SSH_USER=nimble-manager
NIMBLE_SSH_KEY_PATH=/root/.ssh/nimble_ed25519
NIMBLE_HTTP_HOST=your-nimble-server-ip
NIMBLE_HTTP_PORT=8082
```

3. **Run migrations**:
```bash
cd backend
npx prisma migrate dev
```

4. **Test connectivity**:
```bash
# Via API
curl https://live.ecitizen.media/api/nimble/:serverId/connectivity
```

### Automatic Workflow

```
Create/Update Application or Stream
    ↓
Automatic Sync Triggered (background)
    ↓
Configuration Generated & Validated
    ↓
Backup Created (rollback safety)
    ↓
Upload via SSH → Hot-Reload via HTTP
    ↓
Zero-Downtime Configuration Update ✓
```

### Documentation

- **Complete Guide**: [docs/NIMBLE_INTEGRATION.md](docs/NIMBLE_INTEGRATION.md)
- **API Reference**: Nimble endpoints at `/api/nimble/*`
- **Frontend Components**: `src/components/nimble/`

## API Documentation

API documentation is available via OpenAPI specification:
- Specification: `specs/001-kailasa-live-streaming/contracts/openapi.yaml`
- Interactive docs (when running): `http://localhost:3000/api-docs`
- **Nimble API**: 10 endpoints for sync, rollback, monitoring, and statistics

## Testing

```bash
# Backend tests
cd backend
npm run test              # Unit tests
npm run test:coverage     # With coverage

# Frontend tests
cd frontend
npm run test              # Unit tests
npm run e2e               # E2E tests with Playwright
```

## Contributing

1. Create a feature branch from `main`
2. Make your changes following the code style
3. Write tests for new functionality
4. Run linting and tests before committing
5. Submit a pull request

## License

MIT

## Support

For issues and questions, please open an issue in the repository.
