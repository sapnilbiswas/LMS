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

import authRouter from './routes/auth';
import classroomRouter from './routes/classroom';
import contestRouter from './routes/contest';
import submissionRouter from './routes/submission';
import problemRouter from './routes/problem';
import leaderboardRouter from './routes/leaderboard';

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
      scriptSrc: ["'self'", "https://accounts.google.com", "https://apis.google.com"],
      frameSrc: ["'self'", "https://accounts.google.com"],
      connectSrc: ["'self'", "https://accounts.google.com"],
      imgSrc: ["'self'", "data:", "https:"],
      styleSrc: ["'self'", "https:", "'unsafe-inline'"],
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
  origin: process.env.CLIENT_ORIGIN?.split(',') || ['http://localhost:3000', 'http://localhost:3001', 'http://localhost:3002'],
  credentials: true,
}));

app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

// Student Routes
app.use('/auth', authRouter);
app.use('/classrooms', classroomRouter);
app.use('/contests', contestRouter);
app.use('/submissions', submissionRouter);
app.use('/problems', problemRouter);
app.use('/leaderboard', leaderboardRouter);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Student Backend is running' });
});

const distPath = path.join(__dirname, '../../apps/student/dist');
app.use(express.static(distPath));
app.use((req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } });
});

export default app;
