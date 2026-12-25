'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PrintableBill, { type BillData } from '@/components/printing/PrintableBill';
import PrintableKOT,  { type KotData }  from '@/components/printing/PrintableKOT';

type PrintJob =
  | { type: 'bill'; bill: BillData; isDuplicate: boolean }
  | { type: 'kot';  kot: KotData;  isAdditional: boolean };

const CSS_PX_PER_MM  = 96 / 25.4;
const CUTTER_FEED_MM = 2;          // minimal feed before cut
let globalJobSeq = 0;

function injectPageRule(heightMm: number): void {
  document.getElementById('thermal-page-rule')?.remove();
  const style = document.createElement('style');
  style.id = 'thermal-page-rule';
  // portrait forces width=80mm, height=<receipt length> — never landscape
  style.textContent = `@page { size: 80mm ${(heightMm + CUTTER_FEED_MM).toFixed(1)}mm portrait; margin: 0; }`;
  document.head.appendChild(style);
}

function removePageRule(): void {
  document.getElementById('thermal-page-rule')?.remove();
}

export function useThermalPrint() {
  const [job, setJob]                     = useState<PrintJob | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);
  const portalRootRef = useRef<HTMLDivElement | null>(null);
  const receiptRef    = useRef<HTMLDivElement | null>(null);
  const printingRef   = useRef(false);
  const jobSeqRef     = useRef(0);

  // Create / destroy the off-screen portal root
  useEffect(() => {
    if (!job) {
      portalRootRef.current?.remove();
      portalRootRef.current = null;
      removePageRule();
      printingRef.current = false;
      setPortalMounted(false);
      return;
    }
    const root = document.createElement('div');
    root.id = 'thermal-print-root';
    document.body.appendChild(root);
    portalRootRef.current = root;
    setPortalMounted(true);
  }, [job]);

  // Wait for fonts + two rAFs → measure scrollHeight → inject @page → window.print()
  useEffect(() => {
    if (!portalMounted || !job || printingRef.current) return;

    globalJobSeq += 1;
    const thisSeq = globalJobSeq;
    jobSeqRef.current = thisSeq;

    let rAF1: number, rAF2: number;

    const fontsReady = document.fonts?.ready ?? Promise.resolve();
    fontsReady
      .catch(() => {})
      .finally(() => {
        rAF1 = requestAnimationFrame(() => {
          rAF2 = requestAnimationFrame(() => {
            if (!receiptRef.current || printingRef.current) return;
            if (jobSeqRef.current !== thisSeq) return;

            printingRef.current = true;
            const heightMm = receiptRef.current.scrollHeight / CSS_PX_PER_MM;
            injectPageRule(heightMm);

            window.addEventListener('afterprint', function cleanup() {
              if (jobSeqRef.current !== thisSeq) return;
              printingRef.current = false;
              setJob(null);
              window.removeEventListener('afterprint', cleanup);
            });

            window.print();
            printingRef.current = false;
          });
        });
      });

    return () => {
      cancelAnimationFrame(rAF1);
      cancelAnimationFrame(rAF2);
    };
  }, [portalMounted, job]);

  /**
   * Print a bill. Pass `paymentMethod` to override the stored value on the
   * bill object — useful when printing immediately after payment selection
   * before the backend has been called.
   */
  const printBill = useCallback((
    bill: BillData,
    isDuplicate = false,
    paymentMethod?: string,
  ) => {
    const billToPrint = paymentMethod
      ? { ...bill, paymentMethod, paymentStatus: 'PAID' }
      : bill;
    setJob({ type: 'bill', bill: billToPrint, isDuplicate });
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
