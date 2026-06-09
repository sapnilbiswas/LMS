#!/bin/bash
cd "$(dirname "$0")"

echo "Starting Dockerized Mirai LMS with Cloudflare Tunnel in Caffeinated Mode..."
echo "This will prevent your Mac from sleeping while the script is running."

echo "Cleaning up conflicting ports..."
lsof -ti:3000,3001,3002,4000,3666,3333,6379,5432,9000,9001 | xargs kill -9 2>/dev/null
pkill -f "redis-server" 2>/dev/null
pkill -f "node" 2>/dev/null
~/.npm-global/bin/pm2 delete all 2>/dev/null

# Run docker-compose up --build, wrapped in caffeinate
# -i prevents the system from idle sleeping
# -s prevents the system from sleeping on AC power
caffeinate -i -s docker-compose up --build
