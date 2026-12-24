'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PrintableBill, { type BillData } from '@/components/printing/PrintableBill';
import PrintableKOT, { type KotData } from '@/components/printing/PrintableKOT';

type PrintJob =
  | { type: 'bill'; bill: BillData; isDuplicate: boolean }
  | { type: 'kot'; kot: KotData; isAdditional: boolean };

// CSS reference pixels per mm at 96 dpi
const PX_PER_MM = 96 / 25.4;

// Extra feed after the last line so the cutter clears the text
const CUTTER_FEED_MM = 6;

function injectPageRule(heightMm: number): HTMLStyleElement {
  const existing = document.getElementById('thermal-page-rule');
  existing?.parentNode?.removeChild(existing);
  const style = document.createElement('style');
  style.id = 'thermal-page-rule';
  // Exact measured height + cutter feed. 80mm width matches the roll.
  style.textContent = `@page { size: 80mm ${(heightMm + CUTTER_FEED_MM).toFixed(1)}mm; margin: 0; }`;
  document.head.appendChild(style);
  return style;
}

function removePageRule() {
  const el = document.getElementById('thermal-page-rule');
  el?.parentNode?.removeChild(el);
}

export function useThermalPrint() {
  const [job, setJob] = useState<PrintJob | null>(null);
  // Tracks whether the portal root div has been appended to body
  const [portalMounted, setPortalMounted] = useState(false);
  const portalRootRef = useRef<HTMLDivElement | null>(null);
  const receiptRef = useRef<HTMLDivElement | null>(null);
  const printingRef = useRef(false);

  // Create / destroy the portal root div alongside the job lifecycle
  useEffect(() => {
    if (!job) {
      // Cleanup when job is cleared
      if (portalRootRef.current) {
        portalRootRef.current.parentNode?.removeChild(portalRootRef.current);
        portalRootRef.current = null;
      }
      removePageRule();
      printingRef.current = false;
      setPortalMounted(false);
      return;
    }

    // Append a fresh div directly under body — outside dashboard-shell entirely
    const root = document.createElement('div');
    root.id = 'thermal-print-root';
    document.body.appendChild(root);
    portalRootRef.current = root;
    setPortalMounted(true);
  }, [job]);

  // Once portal is mounted and React has rendered into it, measure then print
  useEffect(() => {
    if (!portalMounted || !job || printingRef.current) return;

    // Two rAFs: first flushes React's portal render, second lets the browser
    // complete layout so getBoundingClientRect() returns real dimensions.
    let id2: number;
    const id1 = requestAnimationFrame(() => {
      id2 = requestAnimationFrame(() => {
        if (!receiptRef.current || printingRef.current) return;
        printingRef.current = true;

        const heightPx = receiptRef.current.getBoundingClientRect().height;
        const heightMm = heightPx / PX_PER_MM;

        // Inject precise @page so the browser tells the driver exactly how
        // much roll to advance. Falls back gracefully if the driver ignores it.
        injectPageRule(heightMm);

        window.print();

        // print() is synchronous — dialog has closed by the time we reach here
        setJob(null);
      });
    });

    return () => {
      cancelAnimationFrame(id1);
      cancelAnimationFrame(id2);
    };
  }, [portalMounted, job]);

  const printBill = useCallback((bill: BillData, isDuplicate = false) => {
    setJob({ type: 'bill', bill, isDuplicate });
  }, []);

  const printKot = useCallback((kot: KotData, isAdditional = false) => {
    setJob({ type: 'kot', kot, isAdditional });
  }, []);

  // Render the portal when the root div exists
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
