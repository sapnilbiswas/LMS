import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import dotenv from 'dotenv';
import pino from 'pino';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRouter from './routes/auth';
import adminProblemRouter from './routes/adminProblem';
import adminClassroomRouter from './routes/adminClassroom';
import adminContestRouter from './routes/adminContest';
import adminAnalyticsRouter from './routes/adminAnalytics';
import leaderboardRouter from './routes/leaderboard';
import adminUserRouter from './routes/adminUser';
import leetleagueRouter from './routes/leetleague';

dotenv.config();

export const logger = pino({
  level: process.env.NODE_ENV === 'development' ? 'debug' : 'info',
});

const app = express();

app.use(helmet({
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" }
}));

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(globalLimiter);

app.use(cors({
  origin: true, // Allow all origins for ngrok testing
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

// Admin Routes (Note: auth is still needed for login)
app.use('/auth', authRouter);
app.use('/admin/problems', adminProblemRouter);
app.use('/admin/classrooms', adminClassroomRouter);
app.use('/admin/contests', adminContestRouter);
app.use('/admin/analytics', adminAnalyticsRouter);
app.use('/admin/leaderboard', leaderboardRouter);
app.use('/admin/users', adminUserRouter);
app.use('/admin/leetleague', leetleagueRouter);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Admin Backend is running' });
});

app.get('/test-user', async (req, res) => {
  const { prisma } = require('./config/prisma');
  try {
    const user = await prisma.user.findUnique({
      where: { email: 'kk@g.com' },
      include: {
        leetCodeProfile: true,
        codeforcesProfile: true,
        codeChefProfile: true,
      }
    });
    res.json(user);
  } catch(e: any) {
    res.status(500).json({ error: e.message, stack: e.stack });
  }
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } });
});

export default app;
