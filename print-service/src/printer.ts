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
function buildEscpos(content: string): Buffer {
  const parts: Buffer[] = [CMD_INIT];

  for (const raw of content.split('\n')) {
    const line = raw.replace(/\r$/, '');
    const trimmed = line.trim();

    // Bold + centered headings
    if (
      trimmed === 'ARIHANT RESTO' ||
      trimmed === 'KITCHEN ORDER TICKET' ||
      trimmed === 'TAX INVOICE' ||
      trimmed === 'KITCHEN COPY' ||
      trimmed.includes('NEW ORDER') ||
      trimmed.includes('ADDITIONAL ORDER') ||
      trimmed.includes('DUPLICATE COPY')
    ) {
      parts.push(CMD_ALIGN_CTR, CMD_BOLD_ON, txt(trimmed), CMD_BOLD_OFF, CMD_ALIGN_LEFT);
      continue;
    }

    // Center-aligned lines (receiptFormatter pads with leading spaces)
    if (line.startsWith('  ') && trimmed.length > 0 && !trimmed.includes(':')) {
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
export async function printText(text: string, printerName: string, copies = 1): Promise<void> {
  const printer = (printerName || config.printerName).trim();
  const escposData = buildEscpos(text);
  const tmpBin = path.join(os.tmpdir(), `arihant-${Date.now()}.bin`);

  try {
    fs.writeFileSync(tmpBin, escposData);

    for (let i = 0; i < copies; i++) {
      await sendRaw(tmpBin, printer);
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
async function sendRaw(binFile: string, printer: string): Promise<void> {
  const printerArg = printer ? `-PrinterName "${printer.replace(/"/g, '`"')}"` : '';
  const psCmd = `powershell -NoProfile -ExecutionPolicy Bypass -File "${PS_SCRIPT}" -FilePath "${binFile}" ${printerArg}`;
  // Throws if the script exits non-zero (OpenPrinter/WritePrinter failed)
  await execAsync(psCmd, { timeout: 20000 });
}
