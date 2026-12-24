import http from 'http';
import { config } from './config';
import { pollAndPrint } from './queue';
import { getInstalledPrinters } from './printer';

const log = {
  info:  (msg: string) => console.log(`[${new Date().toISOString()}] INFO  ${msg}`),
  error: (msg: string) => console.error(`[${new Date().toISOString()}] ERROR ${msg}`),
};

// ── Minimal HTTP server (localhost only) ─────────────────────────────────────
// Exposes /health and /printers for the Render backend to proxy
const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');

  if (req.url === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', time: new Date().toISOString() }));
    return;
  }

  if (req.url === '/printers') {
    const printers = await getInstalledPrinters();
    res.writeHead(200);
    res.end(JSON.stringify({ printers }));
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ error: 'Not found' }));
});

const PORT = 6001;
server.listen(PORT, '127.0.0.1', () => {
  log.info(`Arihant Resto Print Service running on http://127.0.0.1:${PORT}`);
  log.info(`Backend: ${config.backendUrl}`);
  log.info(`Printer: ${config.printerName || '(Windows default)'}`);
  log.info(`Poll interval: ${config.pollIntervalMs}ms`);
});

// ── Poll loop ─────────────────────────────────────────────────────────────────
async function startPolling(): Promise<void> {
  log.info('Starting print queue polling…');
  // Initial poll immediately
  await pollAndPrint();
  setInterval(() => { void pollAndPrint(); }, config.pollIntervalMs);
}

startPolling().catch(err => {
  log.error(`Fatal: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});

process.on('SIGINT',  () => { log.info('Shutting down…'); server.close(); process.exit(0); });
process.on('SIGTERM', () => { log.info('Shutting down…'); server.close(); process.exit(0); });
