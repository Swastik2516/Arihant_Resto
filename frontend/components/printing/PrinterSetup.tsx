'use client';

import { Printer, RefreshCw, Wifi, WifiOff, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useQzTray } from '@/hooks/useQzTray';

export default function PrinterSetup() {
  const {
    status, errorMessage, printers, selectedPrinter,
    printMode, connect, disconnect, refreshPrinters,
    selectPrinter, setPrintMode,
  } = useQzTray();

  const isConnected = status === 'connected';
  const isBusy      = status === 'connecting';

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
      <div className="flex items-center gap-2">
        <Printer className="h-5 w-5 text-[#C49A45]" />
        <h2 className="font-semibold text-[#101418]">Printer Setup</h2>
      </div>

      {/* Print mode toggle */}
      <div className="space-y-1">
        <p className="text-xs font-medium text-slate-600">Print Method</p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPrintMode('escpos')}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              printMode === 'escpos'
                ? 'border-[#C49A45] bg-[#C49A45] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#C49A45]'
            }`}
          >
            Direct ESC/POS (QZ Tray)
          </button>
          <button
            type="button"
            onClick={() => setPrintMode('browser')}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition ${
              printMode === 'browser'
                ? 'border-[#C49A45] bg-[#C49A45] text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#C49A45]'
            }`}
          >
            Browser Print (fallback)
          </button>
        </div>
        {printMode === 'browser' && (
          <p className="text-xs text-slate-500 pt-1">
            Browser print opens the system print dialog. Switch to ESC/POS for direct silent printing.
          </p>
        )}
      </div>

      {/* QZ Tray section — only shown in ESC/POS mode */}
      {printMode === 'escpos' && (
        <>
          {/* Connection status */}
          <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-4 py-3">
            <div className="flex items-center gap-2">
              {isConnected
                ? <Wifi className="h-4 w-4 text-green-600" />
                : <WifiOff className="h-4 w-4 text-slate-400" />}
              <span className="text-sm font-medium text-slate-700">
                QZ Tray:{' '}
                <span className={
                  isConnected ? 'text-green-600' :
                  status === 'error' ? 'text-red-600' :
                  status === 'connecting' ? 'text-amber-600' : 'text-slate-500'
                }>
                  {isConnected ? 'Connected' :
                   status === 'connecting' ? 'Connecting…' :
                   status === 'error' ? 'Error' :
                   status === 'disconnected' ? 'Disconnected' : 'Not connected'}
                </span>
              </span>
            </div>
            <div className="flex gap-2">
              {isConnected ? (
                <button
                  type="button"
                  onClick={() => void disconnect()}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Disconnect
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void connect()}
                  disabled={isBusy}
                  className="flex items-center gap-1.5 rounded-lg bg-[#C49A45] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#a07a2e] disabled:opacity-60"
                >
                  {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                  Connect
                </button>
              )}
            </div>
          </div>

          {/* Error message */}
          {errorMessage && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
              <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
              <p className="text-xs text-red-700">{errorMessage}</p>
            </div>
          )}

          {/* Printer selector */}
          {isConnected && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-slate-600">Select Thermal Printer</p>
                <button
                  type="button"
                  onClick={() => void refreshPrinters()}
                  className="flex items-center gap-1 text-xs text-[#C49A45] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" /> Refresh
                </button>
              </div>

              {printers.length === 0 ? (
                <p className="text-xs text-slate-500">No printers found. Make sure your thermal printer is connected and powered on.</p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {printers.map(p => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => selectPrinter(p)}
                      className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 text-sm text-left transition ${
                        selectedPrinter === p
                          ? 'border-[#C49A45] bg-[#FFF8EB] text-[#53351E] font-medium'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-[#C49A45]'
                      }`}
                    >
                      <span className="truncate">{p}</span>
                      {selectedPrinter === p && (
                        <CheckCircle2 className="h-4 w-4 text-[#C49A45] shrink-0 ml-2" />
                      )}
                    </button>
                  ))}
                </div>
              )}

              {selectedPrinter && (
                <p className="text-xs text-green-700 bg-green-50 rounded-lg px-3 py-2">
                  ✓ Active printer: <strong>{selectedPrinter}</strong>
                </p>
              )}
            </div>
          )}

          {/* QZ Tray install hint */}
          {(status === 'idle' || status === 'error' || status === 'disconnected') && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 space-y-1">
              <p className="text-xs font-semibold text-amber-800">QZ Tray not running?</p>
              <p className="text-xs text-amber-700">
                Download and install QZ Tray from{' '}
                <a
                  href="https://qz.io/download/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium"
                >
                  qz.io/download
                </a>
                , then launch it before printing.
              </p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
