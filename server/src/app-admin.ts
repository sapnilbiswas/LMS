import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import dotenv from 'dotenv';
import pino from 'pino';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { applyCompression, serveStaticSpa } from './utils/httpPerf';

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
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "https://accounts.google.com", "https://apis.google.com", "https://cdn.jsdelivr.net", "'unsafe-eval'", "'unsafe-inline'"],
      workerSrc: ["'self'", "blob:"],
      frameSrc: ["'self'", "https://accounts.google.com"],
      connectSrc: ["'self'", "https://accounts.google.com", "https://cdn.jsdelivr.net"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      styleSrc: ["'self'", "https:", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https:", "data:", "https://fonts.gstatic.com"],
    },
  },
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

applyCompression(app);
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

import studentRouter from './routes/student';
import platformRouter from './routes/platform';

// Admin Routes (Note: auth is still needed for login)
app.use('/auth', authRouter);
app.use('/admin/problems', adminProblemRouter);
app.use('/admin/classrooms', adminClassroomRouter);
app.use('/admin/contests', adminContestRouter);
app.use('/admin/analytics', adminAnalyticsRouter);
app.use('/admin/leaderboard', leaderboardRouter);
app.use('/admin/users', adminUserRouter);
app.use('/admin/leetleague', leetleagueRouter);

// Mount student and platform routes so Admin UI can scrape/preview problems
app.use('/student', studentRouter);
app.use('/platforms', platformRouter);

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

const distPath = path.join(__dirname, '../../apps/admin/dist');
serveStaticSpa(app, distPath);

export default app;
