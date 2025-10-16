# KAILASA Live - Deployment Guide

Complete guide for deploying KAILASA Live to production on live.ecitizen.media

## Prerequisites

- Node.js 20 LTS
- PostgreSQL 15+
- Caddy web server
- Domain: live.ecitizen.media pointing to your server

## Quick Start

### 1. Install Dependencies

```bash
# Backend
cd /root/kailasa_live/backend
npm install

# Frontend
cd /root/kailasa_live/frontend
npm install
```

### 2. Database Setup

```bash
# Create PostgreSQL database
sudo -u postgres psql
CREATE DATABASE kailasa_live;
CREATE USER kailasa_user WITH PASSWORD 'your_secure_password';
GRANT ALL PRIVILEGES ON DATABASE kailasa_live TO kailasa_user;
\q

# Configure environment
cd /root/kailasa_live/backend
cp .env.example .env
nano .env
```

Edit `.env` with your actual values:
```bash
NODE_ENV=production
PORT=3000
HOST=0.0.0.0

DATABASE_URL="postgresql://kailasa_user:your_secure_password@localhost:5432/kailasa_live?schema=public"

# Generate secure keys (32+ characters)
JWT_SECRET=$(openssl rand -hex 32)
ENCRYPTION_KEY=$(openssl rand -hex 16)

CORS_ORIGIN=https://live.ecitizen.media
LOG_LEVEL=info
```

### 3. Run Database Migrations

```bash
cd /root/kailasa_live/backend
npx prisma generate
npx prisma migrate deploy
```

### 4. Create Initial Admin User

```bash
# Using Prisma Studio (temporary)
npx prisma studio
# Or create manually via psql with hashed password
```

### 5. Build Application

```bash
# Backend
cd /root/kailasa_live/backend
npm run build

# Frontend
cd /root/kailasa_live/frontend
cp .env.example .env
nano .env
# Set VITE_API_BASE_URL=https://live.ecitizen.media
npm run build
```

### 6. Configure Caddy

```bash
# Copy Caddyfile
sudo cp /root/kailasa_live/Caddyfile /etc/caddy/sites-available/kailasa_live

# Enable site
sudo ln -s /etc/caddy/sites-available/kailasa_live /etc/caddy/sites-enabled/

# Or merge into main Caddyfile
sudo nano /etc/caddy/Caddyfile
# Add the contents from /root/kailasa_live/Caddyfile

# Test configuration
sudo caddy validate --config /etc/caddy/Caddyfile

# Reload Caddy
sudo systemctl reload caddy
```

### 7. Create Systemd Service

Create `/etc/systemd/system/kailasa-live.service`:

```ini
[Unit]
Description=KAILASA Live Backend API
After=network.target postgresql.service

[Service]
Type=simple
User=root
WorkingDirectory=/root/kailasa_live/backend
Environment=NODE_ENV=production
ExecStart=/usr/bin/node /root/kailasa_live/backend/dist/index.js
Restart=always
RestartSec=10
StandardOutput=journal
StandardError=journal
SyslogIdentifier=kailasa-live

[Install]
WantedBy=multi-user.target
```

Enable and start service:

```bash
sudo systemctl daemon-reload
sudo systemctl enable kailasa-live
sudo systemctl start kailasa-live
sudo systemctl status kailasa-live
```

### 8. Verify Deployment

```bash
# Check backend health
curl http://localhost:3000/health

# Check via Caddy
curl https://live.ecitizen.media/health

# View logs
sudo journalctl -u kailasa-live -f

# Check Caddy logs
sudo journalctl -u caddy -f
```

## Port Configuration

- **Backend API**: Port 3000 (internal only)
- **Frontend**: Served as static files from /root/kailasa_live/frontend/dist
- **Public Access**: Port 443 (HTTPS) via live.ecitizen.media

See [PORT_ALLOCATION.md](PORT_ALLOCATION.md) for complete port documentation.

## Database Backups

### Automated Backup Script

Create `/root/kailasa_live/scripts/backup.sh`:

```bash
#!/bin/bash
BACKUP_DIR="/root/backups/kailasa_live"
DATE=$(date +%Y%m%d_%H%M%S)
mkdir -p $BACKUP_DIR

# Backup database
pg_dump -U kailasa_user kailasa_live > "$BACKUP_DIR/kailasa_live_$DATE.sql"

# Compress
gzip "$BACKUP_DIR/kailasa_live_$DATE.sql"

# Keep only last 7 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete

echo "Backup completed: $BACKUP_DIR/kailasa_live_$DATE.sql.gz"
```

Make executable and add to cron:
```bash
chmod +x /root/kailasa_live/scripts/backup.sh

# Add to crontab (daily at 2 AM)
crontab -e
0 2 * * * /root/kailasa_live/scripts/backup.sh
```

## Monitoring

### Health Check Endpoints

- **Backend**: `https://live.ecitizen.media/health`
- **API Version**: `https://live.ecitizen.media/version`

### Log Locations

- **Backend Logs**: `journalctl -u kailasa-live -f`
- **Application Logs**: `/root/kailasa_live/backend/logs/`
- **Caddy Logs**: `/var/log/caddy/kailasa_live_access.log`

### Monitoring Script

Create `/root/kailasa_live/scripts/monitor.sh`:

```bash
#!/bin/bash

# Check backend health
if ! curl -sf http://localhost:3000/health > /dev/null; then
    echo "Backend unhealthy, restarting..."
    systemctl restart kailasa-live
    echo "Backend restarted at $(date)" >> /root/kailasa_live/logs/restarts.log
fi

# Check disk space
DISK_USAGE=$(df -h / | tail -1 | awk '{print $5}' | sed 's/%//')
if [ $DISK_USAGE -gt 80 ]; then
    echo "Disk usage critical: ${DISK_USAGE}%"
fi
```

Add to cron (every 5 minutes):
```bash
*/5 * * * * /root/kailasa_live/scripts/monitor.sh
```

## Updates and Maintenance

### Update Application

```bash
cd /root/kailasa_live

# Pull latest changes
git pull

# Update backend
cd backend
npm install
npx prisma migrate deploy
npm run build

# Update frontend
cd ../frontend
npm install
npm run build

# Restart service
sudo systemctl restart kailasa-live

# Reload Caddy (if config changed)
sudo systemctl reload caddy
```

### Database Migrations

```bash
cd /root/kailasa_live/backend

# Create new migration
npx prisma migrate dev --name migration_name

# Apply to production
npx prisma migrate deploy
```

### View Application Logs

```bash
# Real-time logs
sudo journalctl -u kailasa-live -f

# Last 100 lines
sudo journalctl -u kailasa-live -n 100

# Errors only
sudo journalctl -u kailasa-live -p err

# Application log files
tail -f /root/kailasa_live/backend/logs/combined.log
tail -f /root/kailasa_live/backend/logs/error.log
```

## Troubleshooting

### Backend won't start

```bash
# Check logs
sudo journalctl -u kailasa-live -n 50

# Test manually
cd /root/kailasa_live/backend
node dist/index.js

# Common issues:
# - Database connection: Check DATABASE_URL in .env
# - Port conflict: Check if port 3000 is available
# - Missing dependencies: Run npm install
```

### Frontend not loading

```bash
# Check if files exist
ls -la /root/kailasa_live/frontend/dist

# Rebuild if needed
cd /root/kailasa_live/frontend
npm run build

# Check Caddy config
sudo caddy validate --config /etc/caddy/Caddyfile
```

### Database connection errors

```bash
# Test database connection
cd /root/kailasa_live/backend
npx prisma studio

# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -U kailasa_user -d kailasa_live -h localhost
```

### SSL Certificate issues

```bash
# Check Caddy logs
sudo journalctl -u caddy -f

# Force certificate renewal
sudo caddy reload --config /etc/caddy/Caddyfile

# Verify domain points to server
dig live.ecitizen.media
```

## Security Checklist

- [ ] Strong JWT_SECRET (32+ characters)
- [ ] Strong ENCRYPTION_KEY (32 characters exactly)
- [ ] Strong database password
- [ ] Firewall configured (only 80, 443, 22 exposed)
- [ ] PostgreSQL not accessible from internet
- [ ] Backend API only accessible via Caddy
- [ ] Regular backups configured
- [ ] Log rotation enabled
- [ ] SSL/TLS certificates active (automatic via Caddy)
- [ ] CORS configured correctly

## Performance Tuning

### PostgreSQL Optimization

```sql
-- Increase shared_buffers (25% of RAM)
ALTER SYSTEM SET shared_buffers = '256MB';

-- Increase work_mem
ALTER SYSTEM SET work_mem = '4MB';

-- Enable query performance insights
ALTER SYSTEM SET track_activities = on;

-- Reload configuration
SELECT pg_reload_conf();
```

### Backend Scaling

For high traffic, consider:
- Multiple backend instances with load balancing
- Connection pooling (PgBouncer)
- Redis for caching
- CDN for static assets

## Support

- Documentation: /root/kailasa_live/README.md
- Port Allocation: /root/kailasa_live/PORT_ALLOCATION.md
- Feature Specs: /root/kailasa_live/specs/
- Logs: /root/kailasa_live/backend/logs/
