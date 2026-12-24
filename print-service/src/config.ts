import dotenv from 'dotenv';
dotenv.config();

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

export const config = {
  backendUrl:       required('BACKEND_URL').replace(/\/$/, ''),
  serviceToken:     required('PRINT_SERVICE_TOKEN'),
  printerName:      process.env.PRINTER_NAME || '',
  paperWidth:       Number(process.env.PAPER_WIDTH) || 80,
  pollIntervalMs:   Number(process.env.POLL_INTERVAL_MS) || 2000,
  logLevel:         process.env.LOG_LEVEL || 'info',
} as const;
