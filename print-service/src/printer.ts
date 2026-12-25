import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { config } from './config';

const execAsync = promisify(exec);

// Absolute path to the PowerShell raw-print helper (print-service/raw-print.ps1)
const PS_SCRIPT = path.resolve(__dirname, '..', 'raw-print.ps1');

// ── ESC/POS constants ─────────────────────────────────────────────────────────
const ESC = 0x1b;
const GS  = 0x1d;

const CMD_INIT        = Buffer.from([ESC, 0x40]);
const CMD_ALIGN_LEFT  = Buffer.from([ESC, 0x61, 0x00]);
const CMD_ALIGN_CTR   = Buffer.from([ESC, 0x61, 0x01]);
const CMD_BOLD_ON     = Buffer.from([ESC, 0x45, 0x01]);
const CMD_BOLD_OFF    = Buffer.from([ESC, 0x45, 0x00]);
const CMD_FEED        = Buffer.from([ESC, 0x64, 0x04]);   // feed 4 lines
const CMD_CUT         = Buffer.from([GS,  0x56, 0x42, 0x03]); // partial cut

function txt(s: string): Buffer {
  return Buffer.from(s + '\n', 'latin1');
}

/**
 * Convert the plain-text receipt produced by receiptFormatter.ts into a
 * raw ESC/POS byte buffer suitable for the Shreyans SRS89C-U (80mm, 42 cols).
 */
// Lines the receiptFormatter explicitly centers by padding with spaces.
// We detect them by exact match rather than fragile heuristics.
const BOLD_CENTER_LINES = new Set([
  'ARIHANT HOTEL',
  'KITCHEN ORDER TICKET',
  'TAX INVOICE',
  '*** KITCHEN COPY ***',
  '*** NEW ORDER ***',
  '*** ADDITIONAL ORDER ***',
  '** DUPLICATE COPY **',
  'CUSTOMER BILL',
  'PURE VEG FAMILY RESTAURANT',
]);

// Lines that should be centered but not bold
const CENTER_LINES = new Set([
  'THANK YOU FOR VISITING!',
  'Visit us again.',
]);

// KOT lines that need double-height bold (TABLE:, KOT:)
function isKotLargeLine(trimmed: string): boolean {
  return /^TABLE:\s*\S/.test(trimmed) || /^KOT:\s*\S/.test(trimmed);
}

// KOT item lines: QTY(1-3 digits) followed by spaces then item name
function isKotItemLine(line: string): boolean {
  return /^\d{1,3}\s{2,}\S/.test(line);
}

function buildEscpos(content: string): Buffer {
  const parts: Buffer[] = [CMD_INIT];

  for (const raw of content.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const trimmed = line.trim();

    if (!trimmed) {
      parts.push(Buffer.from([0x0a]));
      continue;
    }

    // Double-height bold for TABLE: and KOT: lines
    if (isKotLargeLine(trimmed)) {
      const CMD_DH_ON  = Buffer.from([ESC, 0x21, 0x10]); // double height
      const CMD_DH_OFF = Buffer.from([ESC, 0x21, 0x00]);
      parts.push(CMD_ALIGN_CTR, CMD_BOLD_ON, CMD_DH_ON, txt(trimmed), CMD_DH_OFF, CMD_BOLD_OFF, CMD_ALIGN_LEFT);
      continue;
    }

    // Bold for KOT item lines (qty + item name)
    if (isKotItemLine(line)) {
      parts.push(CMD_BOLD_ON, txt(line), CMD_BOLD_OFF);
      continue;
    }

    if (BOLD_CENTER_LINES.has(trimmed)) {
      parts.push(CMD_ALIGN_CTR, CMD_BOLD_ON, txt(trimmed), CMD_BOLD_OFF, CMD_ALIGN_LEFT);
      continue;
    }

    if (CENTER_LINES.has(trimmed)) {
      parts.push(CMD_ALIGN_CTR, txt(trimmed), CMD_ALIGN_LEFT);
      continue;
    }

    const isAddressLine =
      line.startsWith('  ') &&
      !trimmed.includes(':') &&
      !/\d$/.test(trimmed) &&
      !trimmed.startsWith('*') &&
      !trimmed.startsWith('-');

    if (isAddressLine) {
      parts.push(CMD_ALIGN_CTR, txt(trimmed), CMD_ALIGN_LEFT);
      continue;
    }

    parts.push(CMD_ALIGN_LEFT, txt(line));
  }

  parts.push(CMD_FEED, CMD_CUT);
  return Buffer.concat(parts);
}

export async function getInstalledPrinters(): Promise<string[]> {
  try {
    const { stdout } = await execAsync(
      'powershell -NoProfile -Command "Get-Printer | Select-Object -ExpandProperty Name"',
      { timeout: 5000 }
    );
    return stdout.split('\n').map(l => l.trim()).filter(Boolean);
  } catch {
    return [];
  }
}

/**
 * Print text to the thermal printer using raw ESC/POS bytes via winspool.drv.
 *
 * Status semantics:
 *   SUBMITTED = data successfully handed to the Windows print spooler.
 *               The spooler queues it for the printer driver; physical printing
 *               is not confirmed (the printer may be offline, out of paper, etc.).
 *   FAILED    = the PowerShell helper exited non-zero before any data was
 *               submitted, OR the binary file could not be written.
 *
 * There is NO automatic fallback to Out-Printer after a raw-print attempt
 * because the spooler may have already accepted the job, and a fallback would
 * cause a duplicate physical receipt.
 */
/**
 * Ensure the printer is not set to Work Offline in Windows.
 * The Shreyans SRS89C-U on Generic/Text Only sometimes gets set offline
 * after a USB reconnect. This clears it before each print job.
 */
async function ensurePrinterOnline(printerName: string): Promise<void> {
  try {
    const escaped = printerName.replace(/'/g, "''");
    await execAsync(
      `powershell -NoProfile -ExecutionPolicy Bypass -Command "$p = Get-WmiObject Win32_Printer -Filter \"Name='${escaped}'\"; if ($p -and $p.WorkOffline) { $p.WorkOffline = $false; $p.Put() | Out-Null }"`,
      { timeout: 5000 }
    );
  } catch { /* non-fatal — proceed with print attempt */ }
}

export async function printText(text: string, printerName: string, copies = 1): Promise<void> {
  const printer = (printerName || config.printerName).trim();

  // Always send RAW ESC/POS.
  // The Generic/Text Only driver on this machine uses PrintJobDataType=RAW
  // which passes bytes unchanged to the Shreyans SRS89C-U hardware.
  // ESC/POS commands are interpreted directly by the printer firmware.
  const data = buildEscpos(text);
  const tmpBin = path.join(os.tmpdir(), `arihant-${Date.now()}.bin`);

  await ensurePrinterOnline(printer);

  try {
    fs.writeFileSync(tmpBin, data);
    for (let i = 0; i < copies; i++) {
      await sendRaw(tmpBin, printer, 'RAW');
    }
  } finally {
    try { fs.unlinkSync(tmpBin); } catch { /* ignore */ }
  }
}

/**
 * Send raw ESC/POS bytes to the printer via the PowerShell winspool.drv helper.
 *
 * Throws on failure. Does NOT fall back to Out-Printer — a failed raw attempt
 * may have already submitted data to the spooler, and a fallback would print twice.
 *
 * If the PS1 script exits non-zero it means OpenPrinter/StartDocPrinter/WritePrinter
 * failed before any bytes were accepted, so the throw is safe.
 */
async function sendRaw(binFile: string, printer: string, datatype = 'RAW'): Promise<void> {
  const printerArg  = printer  ? `-PrinterName "${printer.replace(/"/g, '`"')}"` : '';
  const datatypeArg = `-Datatype "${datatype}"`;
  const psCmd = `powershell -NoProfile -ExecutionPolicy Bypass -File "${PS_SCRIPT}" -FilePath "${binFile}" ${printerArg} ${datatypeArg}`;
  await execAsync(psCmd, { timeout: 20000 });
}
