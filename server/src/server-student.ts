import http from 'http';
import app, { logger } from './app-student';

import './workers/judge';
import { prisma } from './config/prisma';
import './workers/platformSyncWorker';

import { Server } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import Redis from 'ioredis';

const PORT = process.env.PORT || 4000;
const server = http.createServer(app);

const pubClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});
const subClient = pubClient.duplicate();

export const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN,
    credentials: true,
  },
  adapter: createAdapter(pubClient, subClient)
});

io.on('connection', (socket) => {
  logger.info(`Student client connected: ${socket.id}`);
  
  socket.on('subscribe', (userId: string) => {
    socket.join(`user:${userId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Student client disconnected: ${socket.id}`);
  });
});

const gracefulShutdown = () => {
  logger.info('Received kill signal, shutting down gracefully');
  server.close(() => {
    logger.info('Closed out remaining connections');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

server.listen(PORT, () => {
  logger.info(`Student Server is running on port ${PORT}`);
});
