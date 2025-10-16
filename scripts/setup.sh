#!/bin/bash

# KAILASA Live - Initial Setup Script
# Run this script to set up the application for the first time

set -e

echo "=========================================="
echo "KAILASA Live - Initial Setup"
echo "=========================================="
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if running as root
if [ "$EUID" -ne 0 ]; then
  echo -e "${RED}Please run as root or with sudo${NC}"
  exit 1
fi

# Navigate to project root
cd /root/kailasa_live

echo -e "${YELLOW}Step 1: Installing backend dependencies...${NC}"
cd backend
npm install
echo -e "${GREEN}✓ Backend dependencies installed${NC}"
echo ""

echo -e "${YELLOW}Step 2: Installing frontend dependencies...${NC}"
cd ../frontend
npm install
echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
echo ""

echo -e "${YELLOW}Step 3: Setting up environment files...${NC}"
if [ ! -f ../backend/.env ]; then
  cp ../backend/.env.example ../backend/.env
  echo -e "${GREEN}✓ Backend .env created from example${NC}"
  echo -e "${YELLOW}⚠ Please edit backend/.env with your configuration!${NC}"
else
  echo -e "${YELLOW}Backend .env already exists, skipping${NC}"
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo -e "${GREEN}✓ Frontend .env created from example${NC}"
else
  echo -e "${YELLOW}Frontend .env already exists, skipping${NC}"
fi
echo ""

echo -e "${YELLOW}Step 4: Generating Prisma client...${NC}"
cd ../backend
npx prisma generate
echo -e "${GREEN}✓ Prisma client generated${NC}"
echo ""

echo -e "${YELLOW}Step 5: Building backend...${NC}"
npm run build
echo -e "${GREEN}✓ Backend built successfully${NC}"
echo ""

echo -e "${YELLOW}Step 6: Building frontend...${NC}"
cd ../frontend
npm run build
echo -e "${GREEN}✓ Frontend built successfully${NC}"
echo ""

echo ""
echo "=========================================="
echo -e "${GREEN}Setup Complete!${NC}"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Configure database:"
echo "   sudo -u postgres createdb kailasa_live"
echo "   sudo -u postgres createuser kailasa_user"
echo ""
echo "2. Edit backend/.env with your settings:"
echo "   nano /root/kailasa_live/backend/.env"
echo ""
echo "3. Run database migrations:"
echo "   cd /root/kailasa_live/backend"
echo "   npx prisma migrate deploy"
echo ""
echo "4. Create systemd service:"
echo "   sudo cp /root/kailasa_live/scripts/kailasa-live.service /etc/systemd/system/"
echo "   sudo systemctl daemon-reload"
echo "   sudo systemctl enable kailasa-live"
echo "   sudo systemctl start kailasa-live"
echo ""
echo "5. Configure Caddy:"
echo "   sudo cp /root/kailasa_live/Caddyfile /etc/caddy/sites-available/kailasa_live"
echo "   sudo systemctl reload caddy"
echo ""
echo "See DEPLOYMENT_GUIDE.md for detailed instructions."
echo ""
