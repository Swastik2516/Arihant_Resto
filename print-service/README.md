# Arihant Resto — Local Print Service

Lightweight Node.js service that runs on the hotel Windows laptop, polls the Render backend for pending print jobs, and sends them to the Shreyans SRS89C-U USB thermal printer via raw ESC/POS bytes.

---

## How it works

```
Browser (Vercel) → Render backend → MongoDB PrintJob (QUEUED)
                                          ↑
                        Print service polls every 1–2 s
                        Claims job → sends ESC/POS bytes → printer
                        Updates job status → SUBMITTED
```

The print service **never** exposes itself to the internet. It only makes outbound HTTPS calls to your Render backend.

---

## Prerequisites

- Windows 10/11 laptop connected to the Shreyans SRS89C-U via USB
- Shreyans printer driver installed (printer visible in **Control Panel → Devices and Printers**)
- Node.js v18+ installed
- Your Render backend URL

---

## One-time setup

### 1. Configure the backend

Add `PRINT_SERVICE_TOKEN` to your Render backend environment variables:

```
PRINT_SERVICE_TOKEN=<generate with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))">
```

### 2. Install the print service

Double-click **`install-printer-service.bat`** in the project root.

This will:
- Copy `.env.example` → `.env`
- Run `npm install`
- Run `npm run build`

### 3. Configure `.env`

Edit `print-service\.env`:

```env
BACKEND_URL=https://your-app.onrender.com
PRINT_SERVICE_TOKEN=<same token as Render backend>
PRINTER_NAME=Shreyans SRS89C-U
PAPER_WIDTH=80
POLL_INTERVAL_MS=1000
LOG_LEVEL=info
```

**`PRINTER_NAME`** must exactly match the name shown in **Control Panel → Devices and Printers**.  
To list all installed printers, run in PowerShell:
```powershell
Get-Printer | Select-Object Name
```

### 4. Test the printer

Double-click **`test-print.bat`** — prints a sample KOT without needing the website.

### 5. Start the service

Double-click **`start-printer-service.bat`**.

---

## Daily operation

| Script | Purpose |
|--------|---------|
| `start-printer-service.bat` | Start the service |
| `stop-printer-service.bat` | Stop the service |
| `restart-printer-service.bat` | Restart the service |
| `test-print.bat` | Print a test receipt |

---

## Auto-start with Windows

1. Press **Win + R**, type `shell:startup`, press Enter.
2. Create a shortcut to `start-printer-service.bat` in that folder.

The service will start silently when Windows boots.

---

## Print job statuses

| Status | Meaning |
|--------|---------|
| `QUEUED` | Waiting to be picked up by the print service |
| `PRINTING` | Claimed by the print service, being sent to printer |
| `SUBMITTED` | Bytes accepted by the Windows print spooler. Physical printing is not confirmed — the printer may still be offline or out of paper. |
| `FAILED` | PowerShell helper exited before any data was submitted. Safe to retry. |

---

## Troubleshooting

**Printer not found**
- Verify `PRINTER_NAME` in `.env` exactly matches the name in Devices and Printers.
- Run `test-print.bat` to see the list of detected printers.

**Jobs stay QUEUED**
- Check the print service console for errors.
- Verify `BACKEND_URL` and `PRINT_SERVICE_TOKEN` match the Render backend.
- Check internet connectivity.

**Jobs go FAILED**
- The print service tried but the printer rejected the job.
- Check the printer is powered on, paper is loaded, and USB is connected.
- Run `test-print.bat` to verify the printer works independently.

**ESC/POS raw print fails (job goes FAILED)**
- Check the PowerShell execution policy: run once as Administrator:
  `Set-ExecutionPolicy RemoteSigned`
- Verify the printer is powered on, USB is connected, and paper is loaded.
- Run `test-print.bat` to test the printer independently.
- There is no automatic fallback to plain text — this prevents duplicate receipts.
  If the raw print fails, the job is marked FAILED and can be retried manually.

---

## Security

- The `PRINT_SERVICE_TOKEN` is only in `print-service/.env` and Render environment variables.
- It is **never** in frontend code or committed to git.
- The print service only makes outbound connections — it is not accessible from the internet.
