import { config } from './config';
import { printText } from './printer';

interface PrintJob {
  _id: string;
  type: string;
  referenceNumber: string;
  printerName: string;
  copies: number;
  content: string;
  status: string;
  retryCount: number;
}

const log = {
  info:  (msg: string) => console.log(`[${new Date().toISOString()}] INFO  ${msg}`),
  error: (msg: string) => console.error(`[${new Date().toISOString()}] ERROR ${msg}`),
  debug: (msg: string) => { if (config.logLevel === 'debug') console.log(`[${new Date().toISOString()}] DEBUG ${msg}`); },
};

const headers = {
  'Content-Type': 'application/json',
  'X-Service-Token': config.serviceToken,
  'X-Requested-With': 'XMLHttpRequest',
};

async function fetchQueued(): Promise<PrintJob[]> {
  const res = await fetch(`${config.backendUrl}/api/print/jobs`, {
    headers,
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  const body = await res.json() as { data: PrintJob[] };
  return (body.data ?? []).filter(j => j.status === 'QUEUED');
}

/**
 * Atomically claim a job by PATCHing status from QUEUED → PRINTING.
 * The backend only applies the update if the job is still QUEUED.
 * Returns true if this process successfully claimed the job.
 */
async function claimJob(jobId: string): Promise<boolean> {
  const res = await fetch(`${config.backendUrl}/api/print/jobs/${jobId}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status: 'PRINTING', claimIfQueued: true }),
    signal: AbortSignal.timeout(10000),
  });
  // 409 = already claimed by another process
  if (res.status === 409) return false;
  if (!res.ok) throw new Error(`Claim failed: ${res.status}`);
  return true;
}

async function updateStatus(
  jobId: string,
  status: 'SUBMITTED' | 'FAILED',
  errorMessage?: string
): Promise<void> {
  await fetch(`${config.backendUrl}/api/print/jobs/${jobId}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ status, ...(errorMessage ? { errorMessage } : {}) }),
    signal: AbortSignal.timeout(10000),
  });
}

// Track jobs claimed this session to skip re-fetched PRINTING jobs
const claimed = new Set<string>();

async function processJob(job: PrintJob): Promise<void> {
  if (claimed.has(job._id)) return;

  // Atomically claim — if another process already claimed it, skip
  const gotClaim = await claimJob(job._id);
  if (!gotClaim) {
    log.debug(`Job ${job._id} already claimed by another process, skipping`);
    return;
  }
  claimed.add(job._id);

  log.info(`Processing ${job.type} job ${job._id} (${job.referenceNumber})`);

  try {
    await printText(job.content, job.printerName || config.printerName, job.copies);
    // SUBMITTED = bytes accepted by Windows spooler. Physical printing is not confirmed.
    await updateStatus(job._id, 'SUBMITTED');
    log.info(`Submitted ${job.type} ${job.referenceNumber} to Windows spooler`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    log.error(`Print failed for ${job._id}: ${msg}`);
    await updateStatus(job._id, 'FAILED', msg);
    // Remove from claimed so a manual retry can re-attempt
    claimed.delete(job._id);
  }
}

let running = false;

export async function pollAndPrint(): Promise<void> {
  if (running) return;
  running = true;
  try {
    const jobs = await fetchQueued();
    if (jobs.length > 0) log.debug(`Found ${jobs.length} queued job(s)`);
    // Process sequentially to avoid printer collisions
    for (const job of jobs) {
      await processJob(job);
    }
  } catch (err) {
    log.error(`Poll failed: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    running = false;
  }
}
