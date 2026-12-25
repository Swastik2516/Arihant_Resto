'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiGet } from '@/lib/api';

export type PrintJobStatus = 'QUEUED' | 'PRINTING' | 'SUBMITTED' | 'FAILED';

interface PrintJob {
  _id: string;
  status: PrintJobStatus;
  errorMessage?: string;
}

export type PrintStatusLabel =
  | 'queued'
  | 'printing'
  | 'printed'
  | 'failed'
  | null;

/**
 * Polls /api/print/jobs/:id every 1.5 s until the job reaches a terminal
 * state (SUBMITTED or FAILED), then stops.
 *
 * Returns:
 *   statusLabel — human-readable state for the UI
 *   errorMessage — set when status is 'failed'
 *   trackJob(id) — call with a job _id to start tracking
 */
export function usePrintStatus() {
  const [statusLabel, setStatusLabel] = useState<PrintStatusLabel>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>();
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const jobIdRef = useRef<string | null>(null);

  const stopPolling = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const poll = useCallback(async () => {
    const id = jobIdRef.current;
    if (!id) return;
    try {
      const job = await apiGet<PrintJob>(`/api/print/jobs/${id}`);
      switch (job.status) {
        case 'QUEUED':
          setStatusLabel('queued');
          break;
        case 'PRINTING':
          setStatusLabel('printing');
          break;
        case 'SUBMITTED':
          setStatusLabel('printed');
          stopPolling();
          break;
        case 'FAILED':
          setStatusLabel('failed');
          setErrorMessage(job.errorMessage);
          stopPolling();
          break;
      }
    } catch {
      // Network hiccup — keep polling
    }
  }, [stopPolling]);

  const trackJob = useCallback((jobId: string) => {
    stopPolling();
    jobIdRef.current = jobId;
    setStatusLabel('queued');
    setErrorMessage(undefined);
    // Poll immediately, then every 1.5 s
    void poll();
    timerRef.current = setInterval(() => { void poll(); }, 1500);
  }, [poll, stopPolling]);

  // Cleanup on unmount
  useEffect(() => () => stopPolling(), [stopPolling]);

  return { statusLabel, errorMessage, trackJob };
}
