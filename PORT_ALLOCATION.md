# Port Allocation for KAILASA Live

## Assigned Ports

### Backend API Server
- **Port**: 3000
- **Protocol**: HTTP
- **Binding**: 0.0.0.0 (all interfaces)
- **Access**: Internal only (proxied via Caddy)

### Frontend Development Server (Vite)
- **Port**: 5100
- **Protocol**: HTTP
- **Binding**: localhost
- **Access**: Development only (production uses built files)
- **Note**: Not exposed in production; Caddy serves static build from `/frontend/dist`

## External Access

### Production Domain
- **Domain**: live.ecitizen.media
- **Protocol**: HTTPS (TLS 1.2/1.3)
- **Proxy**: Caddy reverse proxy
- **Backend**: Routes `/api/*`, `/health`, `/version` to localhost:3000
- **Frontend**: Serves static files from `/frontend/dist`

## Port Selection Strategy

### Current Port Usage (Occupied)
```
22    - SSH
53    - DNS
80    - HTTP (Caddy)
443   - HTTPS (Caddy)
1935  - RTMP
2019  - Caddy Admin API
2022  - Custom service
2443  - Custom HTTPS
3008  - Application
4200  - Application
5432  - PostgreSQL
5433  - PostgreSQL replica
6379  - Redis
```

### Available Port Range
- **3000-3099**: Backend services (3000 assigned to KAILASA Live)
- **5100-5199**: Frontend dev servers (5100 assigned to KAILASA Live)

## Configuration Files

### Backend Environment (`.env`)
```bash
PORT=3000
HOST=0.0.0.0
CORS_ORIGIN=https://live.ecitizen.media
```

### Frontend Environment (`.env`)
```bash
VITE_API_BASE_URL=https://live.ecitizen.media
```

### Vite Configuration
```typescript
server: {
  port: 5100,
  host: true,
}
```

## Production Deployment

### Start Backend
```bash
cd /root/kailasa_live/backend
npm run build
npm start
# Backend listens on port 3000
```

### Build Frontend
```bash
cd /root/kailasa_live/frontend
npm run build
# Output: /root/kailasa_live/frontend/dist
```

### Configure Caddy
```bash
sudo cp /root/kailasa_live/Caddyfile /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## Health Checks

- **Backend**: `http://localhost:3000/health`
- **Frontend (via Caddy)**: `https://live.ecitizen.media/health`

## Notes

- Backend and frontend communicate via Caddy reverse proxy
- No direct port exposure to internet (secured via Caddy)
- TLS termination handled by Caddy with automatic Let's Encrypt certificates
- Frontend served as static files in production (no Node.js runtime needed)
