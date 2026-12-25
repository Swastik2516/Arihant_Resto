/*
 * Ambient type declarations for QZ Tray (https://qz.io)
 * QZ Tray is loaded via a <script> tag and exposes a global `qz` object.
 * Only the methods used by this application are declared here.
 */

interface QzPrinterOptions {
  name?: string;
  copies?: number;
}

interface QzPrintData {
  type: 'raw';
  format: 'base64' | 'plain' | 'hex' | 'file';
  data: string;
  options?: { language?: string };
}

interface QzConfig {
  // opaque config object returned by qz.configs.create()
}

interface QzWebsocket {
  connect(options?: { retries?: number; delay?: number }): Promise<void>;
  disconnect(): Promise<void>;
  isActive(): boolean;
  getVersion(): Promise<string>;
}

interface QzConfigs {
  create(printer: string, options?: QzPrinterOptions): QzConfig;
}

interface QzPrinters {
  find(query?: string): Promise<string | string[]>;
  getDefault(): Promise<string>;
}

interface QzPrint {
  (config: QzConfig, data: QzPrintData[]): Promise<void>;
}

interface QzSecurity {
  setCertificatePromise(fn: (resolve: (cert: string) => void, reject: (err: unknown) => void) => void): void;
  setSignatureAlgorithm(algorithm: string): void;
  setSignaturePromise(fn: (toSign: string) => (resolve: (sig: string) => void, reject: (err: unknown) => void) => void): void;
}

interface Qz {
  websocket: QzWebsocket;
  configs: QzConfigs;
  printers: QzPrinters;
  print: QzPrint;
  security: QzSecurity;
}

declare global {
  interface Window {
    qz?: Qz;
  }
}

export {};
