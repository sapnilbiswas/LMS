import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import pino from 'pino';
import pinoHttp from 'pino-http';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { applyCompression } from './utils/httpPerf';

import authRouter from './routes/auth';
import superAdminRouter from './routes/superAdmin';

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

applyCompression(app);
app.use(express.json({ limit: '50mb' }));
app.use(cookieParser());
app.use(pinoHttp({ logger }));

// Super Admin Routes (auth needed for login)
app.use('/auth', authRouter);
app.use('/super', superAdminRouter);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Super Admin Backend is running' });
});

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error' } });
});

export default app;
