/*
 * qztray.ts — QZ Tray integration helpers.
 *
 * QZ Tray is a desktop application that bridges the browser to USB/network
 * printers via a local WebSocket server (wss://localhost:8181).
 *
 * The qz-tray.js script is loaded dynamically from the QZ Tray CDN or a
 * local copy. It exposes window.qz after loading.
 *
 * SECURITY NOTE:
 * For development / internal LAN use, QZ Tray can run without a signed
 * certificate (the user clicks "Allow" in the QZ Tray prompt).
 * For production, generate a self-signed certificate and configure it in
 * QZ Tray's properties file. Never embed private keys in frontend code.
 */

const QZ_SCRIPT_URL =
  'https://cdn.jsdelivr.net/npm/qz-tray@2.2.4/qz-tray.js';

let scriptLoaded = false;
let scriptLoading: Promise<void> | null = null;

/** Dynamically inject the qz-tray.js script once. */
export function loadQzScript(): Promise<void> {
  if (scriptLoaded) return Promise.resolve();
  if (scriptLoading) return scriptLoading;

  scriptLoading = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(`script[src="${QZ_SCRIPT_URL}"]`);
    if (existing) { scriptLoaded = true; resolve(); return; }

    const s = document.createElement('script');
    s.src = QZ_SCRIPT_URL;
    s.async = true;
    s.onload  = () => { scriptLoaded = true; resolve(); };
    s.onerror = () => reject(new Error('Failed to load qz-tray.js from CDN. Is the internet available?'));
    document.head.appendChild(s);
  });

  return scriptLoading;
}

/** Connect to the local QZ Tray WebSocket. Throws if QZ Tray is not running. */
export async function connectQz(): Promise<void> {
  await loadQzScript();

  const qz = window.qz;
  if (!qz) throw new Error('QZ Tray script loaded but window.qz is undefined.');

  if (qz.websocket.isActive()) return; // already connected

  /*
   * No certificate configured — QZ Tray will show a one-time "Allow" prompt.
   * For production, replace these stubs with your actual certificate/signature.
   * Resolving with null/empty string puts QZ Tray into unsigned mode where
   * the user sees a one-time security prompt in the QZ Tray system tray icon.
   */
  qz.security.setCertificatePromise((resolve) => {
    resolve('');
  });

  qz.security.setSignatureAlgorithm('SHA512');
  qz.security.setSignaturePromise((_toSign) => (resolve) => {
    // No signing in dev/unsigned mode — resolve with empty string.
    resolve('');
  });

  try {
    await qz.websocket.connect({ retries: 2, delay: 1 });
  } catch {
    throw new Error(
      'Cannot connect to QZ Tray. Make sure QZ Tray is installed and running on this computer.'
    );
  }
}

/** Disconnect from QZ Tray WebSocket. Safe to call even if not connected. */
export async function disconnectQz(): Promise<void> {
  try {
    if (window.qz?.websocket.isActive()) {
      await window.qz.websocket.disconnect();
    }
  } catch {
    // ignore disconnect errors
  }
}

/** Returns true if QZ Tray WebSocket is currently active. */
export function isQzConnected(): boolean {
  return window.qz?.websocket.isActive() ?? false;
}

/** List all printers visible to QZ Tray. */
export async function listPrinters(): Promise<string[]> {
  await connectQz();
  const result = await window.qz!.printers.find();
  return Array.isArray(result) ? result : [result];
}

/** Get the system default printer. */
export async function getDefaultPrinter(): Promise<string> {
  await connectQz();
  return window.qz!.printers.getDefault();
}

/**
 * Send a base64-encoded ESC/POS payload to the named printer.
 * @param printerName  Exact printer name as returned by listPrinters()
 * @param base64Data   Output of buildBillEscPos() or buildKotEscPos()
 */
export async function sendRawToPrinter(
  printerName: string,
  base64Data: string
): Promise<void> {
  await connectQz();

  const qz = window.qz!;
  const config = qz.configs.create(printerName);

  await qz.print(config, [
    {
      type: 'raw',
      format: 'base64',
      data: base64Data,
    },
  ]);
}
