import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import { connectDatabase, disconnectDatabase } from './config/database';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import publicRouter from './routes/public';
import settingsRouter from './routes/settings';
import menuRouter from './routes/menu';
import tablesRouter from './routes/tables';
import operationsRouter from './routes/operations';
import billingRouter from './routes/billing';
import businessRouter from './routes/business';
import onlineOrdersRouter from './routes/onlineOrders';
import printRouter from './routes/print';
import { sanitizeRequest } from './middleware/sanitize';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const isProd = process.env.NODE_ENV === 'production';

// ── Security headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ── CORS — allow all configured frontend origins (space-separated list) ─────
// FRONTEND_URL may be a single origin or a space-separated list, e.g.:
//   http://localhost:3000 https://arihant-resto.vercel.app
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:3000')
  .split(' ')
  .map(o => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server requests (no Origin header) and listed origins
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: origin ${origin} not allowed`));
    }
  },
  credentials: true,   // required for cookies
}));

// ── Body & cookie parsing ────────────────────────────────────────────────────
app.use(express.json());
app.use(cookieParser());
app.use(sanitizeRequest);

// ── CSRF: state-mutating requests must carry the custom header ───────────────
// This is a lightweight double-submit pattern — browsers cannot set custom
// headers on cross-origin requests without a preflight, so its presence
// proves the request originated from our frontend JS.
// Requests carrying a valid X-Service-Token (print service) are exempt.
app.use((req: Request, res: Response, next: NextFunction): void => {
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (isProd && mutating.includes(req.method)) {
    const serviceToken = process.env.PRINT_SERVICE_TOKEN;
    const providedToken = req.headers['x-service-token'];
    // Allow print service requests through without X-Requested-With
    if (serviceToken && providedToken && providedToken === serviceToken) {
      next();
      return;
    }
    if (!req.headers['x-requested-with']) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }
  }
  next();
});

// ── Routes ───────────────────────────────────────────────────────────────────
app.use('/api', healthRouter);
app.use('/api/auth', authRouter);
// Public routes — no auth, open CORS for online ordering page
app.use('/api/public', cors({ origin: '*', credentials: false }), publicRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/menu', menuRouter);
app.use('/api/tables', tablesRouter);
app.use('/api', operationsRouter);
app.use('/api', billingRouter);
app.use('/api', businessRouter);
app.use('/api/online-orders', onlineOrdersRouter);
app.use('/api/print', printRouter);
app.use(errorHandler);

// ── Server startup ───────────────────────────────────────────────────────────
async function start(): Promise<void> {
  await connectDatabase();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  async function shutdown(signal: string): Promise<void> {
    console.log(`\n${signal} received — shutting down gracefully`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));
}

start().catch((err: unknown) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : err);
  process.exit(1);
});

export default app;
