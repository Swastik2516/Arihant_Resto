import { Router, Request, Response } from 'express';
import { getConnectionState } from '../config/database';

const router = Router();

router.get('/health', (_req: Request, res: Response) => {
  const dbState = getConnectionState();
  const healthy = dbState === 'connected';

  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    message: 'Arihant Resto POS API is running',
    database: dbState,
    timestamp: new Date().toISOString(),
  });
});

export default router;
