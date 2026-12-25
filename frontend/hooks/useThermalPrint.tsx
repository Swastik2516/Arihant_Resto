'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PrintableBill, { type BillData } from '@/components/printing/PrintableBill';
import PrintableKOT,  { type KotData }  from '@/components/printing/PrintableKOT';
import { buildBillEscPos, buildKotEscPos } from '@/lib/escpos';
import { useQzTray } from '@/hooks/useQzTray';

export type PrintMode = 'escpos' | 'browser';

type PrintJob =
  | { type: 'bill'; bill: BillData; isDuplicate: boolean }
  | { type: 'kot';  kot: KotData;  isAdditional: boolean };

// ── Browser-print constants ──────────────────────────────────────────────────
const CSS_PX_PER_MM  = 96 / 25.4;
const CUTTER_FEED_MM = 4;
let globalJobSeq = 0;

function injectPageRule(heightMm: number): void {
  document.getElementById('thermal-page-rule')?.remove();
  const style = document.createElement('style');
  style.id = 'thermal-page-rule';
  style.textContent = `@page { size: 80mm ${(heightMm + CUTTER_FEED_MM).toFixed(1)}mm; margin: 0; }`;
  document.head.appendChild(style);
}

function removePageRule(): void {
  document.getElementById('thermal-page-rule')?.remove();
}

// ── Hook ─────────────────────────────────────────────────────────────────────
export interface ThermalPrintResult {
  ok: boolean;
  mode: PrintMode;
  error?: string;
}

export function useThermalPrint() {
  const { printMode, sendEscPos, selectedPrinter, status } = useQzTray();

  const [lastResult, setLastResult] = useState<ThermalPrintResult | null>(null);

  // ── Browser-print state (portal) ───────────────────────────────────────────
  const [job, setJob]                     = useState<PrintJob | null>(null);
  const [portalMounted, setPortalMounted] = useState(false);
  const portalRootRef = useRef<HTMLDivElement | null>(null);
  const receiptRef    = useRef<HTMLDivElement | null>(null);
  const printingRef   = useRef(false);
  const jobSeqRef     = useRef(0);

  // ── Portal lifecycle (browser mode only) ───────────────────────────────────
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

  // ── Browser measure → print ─────────────────────────────────────────────────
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

            const cleanup = () => {
              if (jobSeqRef.current !== thisSeq) return;
              printingRef.current = false;
              setJob(null);
            };
            window.addEventListener('afterprint', cleanup, { once: true });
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

  // ── ESC/POS print path ─────────────────────────────────────────────────────
  const escPosPrint = useCallback(async (base64: string): Promise<ThermalPrintResult> => {
    if (!selectedPrinter) {
      return {
        ok: false, mode: 'escpos',
        error: 'No printer selected. Go to Settings → Printer Setup to choose a printer.',
      };
    }
    if (status !== 'connected') {
      return {
        ok: false, mode: 'escpos',
        error: 'QZ Tray is not connected. Open Settings → Printer Setup and click Connect.',
      };
    }
    try {
      await sendEscPos(base64);
      return { ok: true, mode: 'escpos' };
    } catch (e) {
      return {
        ok: false, mode: 'escpos',
        error: e instanceof Error ? e.message : 'ESC/POS print failed',
      };
    }
  }, [selectedPrinter, status, sendEscPos]);

  // ── Public API ─────────────────────────────────────────────────────────────
  const printBill = useCallback(async (bill: BillData, isDuplicate = false): Promise<ThermalPrintResult> => {
    if (printMode === 'escpos') {
      const base64 = buildBillEscPos(bill, isDuplicate);
      const result = await escPosPrint(base64);
      setLastResult(result);
      if (!result.ok) {
        console.warn('[ThermalPrint] ESC/POS failed, falling back to browser print:', result.error);
        setJob({ type: 'bill', bill, isDuplicate });
        return { ...result, mode: 'browser' };
      }
      return result;
    }
    setJob({ type: 'bill', bill, isDuplicate });
    return { ok: true, mode: 'browser' };
  }, [printMode, escPosPrint]);

  const printKot = useCallback(async (kot: KotData, isAdditional = false): Promise<ThermalPrintResult> => {
    if (printMode === 'escpos') {
      const base64 = buildKotEscPos({ ...kot, isAdditional });
      const result = await escPosPrint(base64);
      setLastResult(result);
      if (!result.ok) {
        console.warn('[ThermalPrint] ESC/POS failed, falling back to browser print:', result.error);
        setJob({ type: 'kot', kot, isAdditional });
        return { ...result, mode: 'browser' };
      }
      return result;
    }
    setJob({ type: 'kot', kot, isAdditional });
    return { ok: true, mode: 'browser' };
  }, [printMode, escPosPrint]);

  // ── Portal (browser mode) ──────────────────────────────────────────────────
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

  return { printBill, printKot, portal, lastResult };
}
