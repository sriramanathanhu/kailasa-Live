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

## API Documentation

API documentation is available via OpenAPI specification:
- Specification: `specs/001-kailasa-live-streaming/contracts/openapi.yaml`
- Interactive docs (when running): `http://localhost:3000/api-docs`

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
