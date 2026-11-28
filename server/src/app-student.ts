import express from 'express';
import cors from 'cors';
import path from 'path';
import { z } from 'zod';
import dotenv from 'dotenv';
import pino from 'pino';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { applyCompression, serveStaticSpa } from './utils/httpPerf';

import authRouter from './routes/auth';
import classroomRouter from './routes/classroom';
import contestRouter from './routes/contest';
import submissionRouter from './routes/submission';
import problemRouter from './routes/problem';
import leaderboardRouter from './routes/leaderboard';
import platformRouter from './routes/platform';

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

import leetleagueRouter from './routes/leetleague';

// Student Routes
app.use('/auth', authRouter);
app.use('/classrooms', classroomRouter);
app.use('/contests', contestRouter);
app.use('/submissions', submissionRouter);
app.use('/problems', problemRouter);
app.use('/leaderboard', leaderboardRouter);
app.use('/student', studentRouter);
app.use('/platforms', platformRouter);
app.use('/leetleague', leetleagueRouter);

// Alias routes for production Vite frontend with VITE_API_URL=/api
app.use('/api/auth', authRouter);
app.use('/api/classrooms', classroomRouter);
app.use('/api/contests', contestRouter);
app.use('/api/submissions', submissionRouter);
app.use('/api/problems', problemRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/student', studentRouter);
app.use('/api/platforms', platformRouter);
app.use('/api/leetleague', leetleagueRouter);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Student Backend is running' });
});

const distPath = path.join(__dirname, '../../apps/student/dist');
serveStaticSpa(app, distPath);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } });
});

export default app;
