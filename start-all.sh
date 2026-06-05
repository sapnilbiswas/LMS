#!/bin/bash

echo "Stopping old processes..."
pkill -f cloudflared 2>/dev/null
lsof -ti:4000,3666,3333,3000,3001,3002 | xargs kill -9 2>/dev/null

echo "Starting Redis..."
/Users/mac7/LMS/redis-stable/src/redis-server --daemonize yes

echo "Starting LMS Apps..."
source ~/.nvm/nvm.sh
nohup npm run dev > /tmp/npm_dev.log 2>&1 &

echo "Starting Cloudflared tunnel..."
nohup /Users/mac7/LMS/cloudflared tunnel --url http://localhost:3000 > /tmp/cf_main.log 2>&1 &

echo "Waiting for tunnel..."
sleep 10
TUNNEL_URL=$(grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' /tmp/cf_main.log | head -1)

echo "========================================="
echo "CONTEST IS LIVE"
echo "========================================="
echo "Share this URL with students:"
echo "$TUNNEL_URL"
echo ""
echo "Admin panel (your machine only):"
echo "http://localhost:3001"
echo "Super Admin panel (your machine only):"
echo "http://localhost:3002"
echo "========================================="
