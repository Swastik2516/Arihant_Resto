'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  connectQz, disconnectQz, isQzConnected,
  listPrinters, sendRawToPrinter,
} from '@/lib/qztray';

export type QzStatus =
  | 'idle'          // not yet attempted
  | 'connecting'    // connecting to QZ Tray WebSocket
  | 'connected'     // connected, ready to print
  | 'disconnected'  // was connected, now disconnected
  | 'error';        // connection failed

const LS_PRINTER_KEY = 'arihanta_thermal_printer';
const LS_MODE_KEY    = 'arihanta_print_mode';

export type PrintMode = 'escpos' | 'browser';

export interface UseQzTrayReturn {
  status: QzStatus;
  errorMessage: string;
  printers: string[];
  selectedPrinter: string;
  printMode: PrintMode;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  refreshPrinters: () => Promise<void>;
  selectPrinter: (name: string) => void;
  setPrintMode: (mode: PrintMode) => void;
  sendEscPos: (base64: string) => Promise<void>;
}

export function useQzTray(): UseQzTrayReturn {
  const [status, setStatus]               = useState<QzStatus>('idle');
  const [errorMessage, setErrorMessage]   = useState('');
  const [printers, setPrinters]           = useState<string[]>([]);
  const [selectedPrinter, setSelectedPrinterState] = useState<string>('');
  const [printMode, setPrintModeState]    = useState<PrintMode>('browser');

  // Restore persisted settings on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(LS_PRINTER_KEY);
    if (saved) setSelectedPrinterState(saved);
    const mode = localStorage.getItem(LS_MODE_KEY) as PrintMode | null;
    if (mode === 'escpos' || mode === 'browser') setPrintModeState(mode);
  }, []);

  const connect = useCallback(async () => {
    setStatus('connecting');
    setErrorMessage('');
    try {
      await connectQz();
      setStatus('connected');
      // Auto-load printer list after connecting
      const list = await listPrinters();
      setPrinters(list);
      // If no printer selected yet, pick the first one
      setSelectedPrinterState(prev => {
        if (prev && list.includes(prev)) return prev;
        const saved = localStorage.getItem(LS_PRINTER_KEY);
        if (saved && list.includes(saved)) return saved;
        return list[0] ?? '';
      });
    } catch (e) {
      setStatus('error');
      setErrorMessage(e instanceof Error ? e.message : 'QZ Tray connection failed');
    }
  }, []);

  const disconnect = useCallback(async () => {
    await disconnectQz();
    setStatus('disconnected');
    setPrinters([]);
  }, []);

  const refreshPrinters = useCallback(async () => {
    if (!isQzConnected()) {
      await connect();
      return;
    }
    try {
      const list = await listPrinters();
      setPrinters(list);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Failed to list printers');
    }
  }, [connect]);

  const selectPrinter = useCallback((name: string) => {
    setSelectedPrinterState(name);
    localStorage.setItem(LS_PRINTER_KEY, name);
  }, []);

  const setPrintMode = useCallback((mode: PrintMode) => {
    setPrintModeState(mode);
    localStorage.setItem(LS_MODE_KEY, mode);
  }, []);

  const sendEscPos = useCallback(async (base64: string) => {
    if (!selectedPrinter) throw new Error('No printer selected. Go to Settings → Printer Setup.');
    if (!isQzConnected()) await connect();
    await sendRawToPrinter(selectedPrinter, base64);
  }, [selectedPrinter, connect]);

  return {
    status,
    errorMessage,
    printers,
    selectedPrinter,
    printMode,
    connect,
    disconnect,
    refreshPrinters,
    selectPrinter,
    setPrintMode,
    sendEscPos,
  };
}
