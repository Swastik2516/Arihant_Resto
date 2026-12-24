'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PrintableBill, { type BillData } from '@/components/printing/PrintableBill';
import PrintableKOT, { type KotData } from '@/components/printing/PrintableKOT';

type PrintJob =
  | { type: 'bill'; bill: BillData; isDuplicate: boolean }
  | { type: 'kot'; kot: KotData; isAdditional: boolean };

/*
 * Physical paper width: 80mm roll.
 * CSS pixels per mm at the browser's reference pixel density (96 dpi).
 * We use scrollHeight (CSS layout pixels) which is NOT scaled by browser
 * zoom — getBoundingClientRect() IS scaled by zoom and would produce an
 * inflated mm value at 125 % / 150 % zoom, causing excess blank paper.
 */
const CSS_PX_PER_MM = 96 / 25.4; // ~3.7795 px/mm

/*
 * Extra paper advanced after the last printed line so the cutter clears
 * the text. 4 mm is the minimum safe value for most 80 mm thermal cutters.
 * Do NOT add a separate spacer element in the receipt — this is the only
 * bottom feed.
 */
const CUTTER_FEED_MM = 4;

// Monotonically increasing counter — used to detect stale afterprint events.
let globalJobSeq = 0;

function injectPageRule(heightMm: number): void {
  const existing = document.getElementById('thermal-page-rule');
  existing?.parentNode?.removeChild(existing);
  const style = document.createElement('style');
  style.id = 'thermal-page-rule';
  // Exact measured height + cutter feed. 80 mm width matches the roll.
  style.textContent = `@page { size: 80mm ${(heightMm + CUTTER_FEED_MM).toFixed(1)}mm; margin: 0; }`;
  document.head.appendChild(style);
}

function removePageRule(): void {
  document.getElementById('thermal-page-rule')?.remove();
}

export function useThermalPrint() {
  const [job, setJob] = useState<PrintJob | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);
  const portalRootRef = useRef<HTMLDivElement | null>(null);
  const receiptRef    = useRef<HTMLDivElement | null>(null);
  /*
   * printingRef guards against re-entering the measure→print path while a
   * job is in flight. It is reset to false BEFORE setJob(null) so that a
   * new job queued immediately after window.print() returns is never
   * silently dropped by a stale true value.
   */
  const printingRef   = useRef(false);
  /*
   * jobSeqRef holds the sequence number of the job currently being printed.
   * The afterprint listener captures this value in its closure; if a newer
   * job has already started by the time afterprint fires, the stale listener
   * is a no-op and does not clean up the newer job.
   */
  const jobSeqRef     = useRef(0);

  // ── Portal lifecycle ────────────────────────────────────────────────────
  useEffect(() => {
    if (!job) {
      // Cleanup: remove the portal root that was appended for the last job.
      if (portalRootRef.current) {
        portalRootRef.current.remove();
        portalRootRef.current = null;
      }
      removePageRule();
      printingRef.current = false;
      setPortalMounted(false);
      return;
    }

    /*
     * Append a fresh div directly under <body>, completely outside the
     * dashboard shell. The CSS rule
     *   body > *:not(#thermal-print-root) { display:none }
     * hides everything else during printing without touching the React tree.
     */
    const root = document.createElement('div');
    root.id = 'thermal-print-root';
    document.body.appendChild(root);
    portalRootRef.current = root;
    setPortalMounted(true);
  }, [job]);

  // ── Measure → print ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!portalMounted || !job || printingRef.current) return;

    // Capture the sequence number for this specific job.
    globalJobSeq += 1;
    const thisSeq = globalJobSeq;
    jobSeqRef.current = thisSeq;

    let rAF1: number;
    let rAF2: number;

    /*
     * Wait for all fonts referenced in the document to finish loading before
     * measuring. Courier New and Arial are system fonts and load instantly on
     * Windows, but document.fonts.ready also covers any web fonts that may be
     * present and ensures the browser has applied final font metrics before
     * we call scrollHeight.
     *
     * After fonts are ready, two requestAnimationFrame calls are used:
     *   rAF1 — lets React flush any pending portal renders into the DOM.
     *   rAF2 — lets the browser complete layout so scrollHeight is final.
     */
    const fontsReady = document.fonts?.ready ?? Promise.resolve();

    fontsReady
      .catch(() => { /* font loading errors are non-fatal; proceed anyway */ })
      .finally(() => {
        rAF1 = requestAnimationFrame(() => {
          rAF2 = requestAnimationFrame(() => {
            // Guard: another job may have started while fonts were loading.
            if (!receiptRef.current || printingRef.current) return;
            if (jobSeqRef.current !== thisSeq) return;

            printingRef.current = true;

            /*
             * scrollHeight is in CSS layout pixels and is NOT multiplied by
             * devicePixelRatio / browser zoom. getBoundingClientRect().height
             * IS affected by zoom (returns logical px × zoom factor), which
             * would make the @page height too large at 125 %/150 % zoom.
             *
             * scrollHeight on a block element equals its content height
             * including padding but excluding margin — exactly what we need.
             */
            const heightPx = receiptRef.current.scrollHeight;
            const heightMm = heightPx / CSS_PX_PER_MM;

            injectPageRule(heightMm);

            /*
             * Register afterprint BEFORE calling window.print().
             * { once: true } ensures the listener fires at most once per job.
             * The thisSeq closure guard prevents a stale afterprint event
             * (e.g. from a cancelled print dialog) from cleaning up a newer
             * job that has already started.
             *
             * afterprint fires in Chrome and Edge (Chromium) after the print
             * dialog closes, whether the user confirms or cancels. It is the
             * correct place to tear down the portal because the browser has
             * finished using the DOM for rendering by that point.
             */
            const cleanup = () => {
              if (jobSeqRef.current !== thisSeq) return; // stale event
              printingRef.current = false;
              setJob(null);
            };

            window.addEventListener('afterprint', cleanup, { once: true });

            window.print();

            /*
             * window.print() is synchronous in Chrome and Edge — the call
             * blocks until the print dialog closes. By the time we reach
             * here the afterprint event has already fired (Chrome/Edge) or
             * will fire asynchronously (some PDF drivers).
             *
             * We do NOT call setJob(null) here directly. The afterprint
             * listener owns cleanup. This prevents a race where setJob(null)
             * runs before afterprint, which would remove the portal root
             * while the browser's print renderer may still be reading it.
             *
             * Safety net: if afterprint never fires (e.g. a driver that does
             * not implement it), we reset printingRef so the next job is not
             * permanently blocked. The portal root will be cleaned up when
             * the next job starts (it is replaced with a fresh div).
             */
            printingRef.current = false;
          });
        });
      });

    return () => {
      cancelAnimationFrame(rAF1);
      cancelAnimationFrame(rAF2);
    };
  }, [portalMounted, job]);

  const printBill = useCallback((bill: BillData, isDuplicate = false) => {
    setJob({ type: 'bill', bill, isDuplicate });
  }, []);

  const printKot = useCallback((kot: KotData, isAdditional = false) => {
    setJob({ type: 'kot', kot, isAdditional });
  }, []);

  const portal =
    portalMounted && portalRootRef.current && job
      ? createPortal(
          <div ref={receiptRef} id="thermal-receipt-wrapper">
            {job.type === 'bill' ? (
              <PrintableBill bill={job.bill} isDuplicate={job.isDuplicate} />
            ) : (
              <PrintableKOT kot={job.kot} isAdditional={job.isAdditional} />
            )}
          </div>,
          portalRootRef.current
        )
      : null;

  return { printBill, printKot, portal };
}
