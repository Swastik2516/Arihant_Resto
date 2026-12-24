/**
 * test-print.ts
 * Run: npm run test:print
 * Prints a sample receipt directly to the configured printer.
 * Does NOT require the website or backend to be running.
 */
import dotenv from 'dotenv';
dotenv.config();

import { config } from './config';
import { printText, getInstalledPrinters } from './printer';

const WIDTH = 42;
const line = (c = '-') => c.repeat(WIDTH);
const center = (s: string) => ' '.repeat(Math.max(0, Math.floor((WIDTH - s.length) / 2))) + s;
const cols = (l: string, r: string) => l + ' '.repeat(Math.max(1, WIDTH - l.length - r.length)) + r;

const now = new Date().toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hour12: true,
});

const receipt = [
  center('ARIHANT RESTO'),
  center('KITCHEN ORDER TICKET'),
  line('='),
  cols('KOT#:', 'KOT-TEST-0001'),
  cols('Table:', 'T01'),
  cols('Time:', now),
  line('='),
  center('*** TEST PRINT ***'),
  line('-'),
  'ITEMS:',
  line('-'),
  cols('  Paneer Butter Masala', 'x2'),
  cols('  Butter Naan', 'x4'),
  cols('  Jeera Rice', 'x1'),
  line('-'),
  cols('Total Qty:', '7'),
  line('='),
  center('KITCHEN COPY'),
  '',
  '',
].join('\n');

async function main() {
  console.log('='.repeat(50));
  console.log('  Arihant Resto — Print Service Test');
  console.log('='.repeat(50));
  console.log(`Backend URL : ${config.backendUrl}`);
  console.log(`Printer     : ${config.printerName || '(Windows default)'}`);
  console.log(`Paper width : ${config.paperWidth}mm`);
  console.log('');

  const printers = await getInstalledPrinters();
  if (printers.length) {
    console.log('Installed printers:');
    printers.forEach(p => console.log(`  - ${p}`));
  } else {
    console.log('No printers detected (PowerShell query failed or no printers installed).');
  }
  console.log('');

  console.log('Sending test receipt to printer…');
  try {
    await printText(receipt, config.printerName, 1);
    console.log('✓ Test receipt sent successfully.');
    console.log('  Check the printer for output.');
  } catch (err) {
    console.error('✗ Print failed:', err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal:', err);
  process.exit(1);
});
