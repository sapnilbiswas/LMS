#!/bin/bash
cd "$(dirname "$0")"

PM2=~/.npm-global/bin/pm2

echo "Stopping old processes..."
$PM2 delete all 2>/dev/null
pkill -f cloudflared 2>/dev/null
lsof -ti:4000,3666,3001 | xargs kill -9 2>/dev/null
sleep 2

echo "Starting Docker services (Redis, Postgres, Judge0)..."
docker-compose up -d postgres redis judge0-server
sleep 5

echo "Starting backend servers via PM2..."
$PM2 start "npx tsx server/src/server-student.ts" --name "student-backend"
$PM2 start "npx tsx server/src/server-admin.ts" --name "admin-backend"
$PM2 start "npx tsx server/src/server-super.ts" --name "super-backend"
sleep 8

echo "Starting admin frontend..."
npm run dev -w apps/admin > /tmp/frontend_admin.log 2>&1 &
echo "Starting super admin frontend..."
npm run dev -w apps/superadmin > /tmp/frontend_superadmin.log 2>&1 &
sleep 4

echo "Starting Cloudflare tunnel..."
cloudflared tunnel --url http://localhost:4000 > /tmp/cf_main.log 2>&1 &
sleep 10
TUNNEL_URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' /tmp/cf_main.log | head -1)

echo ""
echo "========================================="
echo "CONTEST IS LIVE"
echo "========================================="
echo ""
echo "Share this URL with students:"
echo "$TUNNEL_URL"
echo ""
echo "Admin panel (your machine only):"
echo "http://localhost:3001"
echo "========================================="
