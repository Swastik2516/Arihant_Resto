# raw-print.ps1
# Usage: raw-print.ps1 -FilePath <path> [-PrinterName <name>]
# Sends raw bytes directly to the printer via winspool.drv (bypasses GDI driver).
# Exit codes:
#   0  = bytes accepted by the Windows print spooler (SUBMITTED)
#   1  = failure before any data was submitted (safe to retry / report FAILED)
param(
  [Parameter(Mandatory=$true)]  [string]$FilePath,
  [Parameter(Mandatory=$false)] [string]$PrinterName = "",
  [Parameter(Mandatory=$false)] [string]$Datatype = "RAW"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;

public class WinspoolHelper {
  [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern bool OpenPrinter(string pPrinterName, out IntPtr phPrinter, IntPtr pDefault);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool ClosePrinter(IntPtr hPrinter);

  [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)]
  public struct DOCINFO {
    public int    cbSize;
    public string pDocName;
    public string pOutputFile;
    public string pDatatype;
    public int    fwType;
  }

  [DllImport("winspool.drv", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern int StartDocPrinter(IntPtr hPrinter, int Level, ref DOCINFO pDocInfo);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndDocPrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool StartPagePrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool EndPagePrinter(IntPtr hPrinter);

  [DllImport("winspool.drv", SetLastError=true)]
  public static extern bool WritePrinter(IntPtr hPrinter, byte[] pBytes, int dwCount, out int dwWritten);
}
"@ -ErrorAction Stop

# ── Read file ─────────────────────────────────────────────────────────────────
if (-not (Test-Path $FilePath)) {
  Write-Error "File not found: $FilePath"
  exit 1
}
$bytes = [System.IO.File]::ReadAllBytes($FilePath)

# ── Resolve printer name ──────────────────────────────────────────────────────
if ([string]::IsNullOrWhiteSpace($PrinterName)) {
  try {
    $PrinterName = (Get-CimInstance -ClassName Win32_Printer -Filter "Default=$true" -ErrorAction Stop).Name
  } catch {
    # Fallback for older PowerShell
    $PrinterName = (Get-WmiObject -Query "SELECT * FROM Win32_Printer WHERE Default=$true").Name
  }
  if ([string]::IsNullOrWhiteSpace($PrinterName)) {
    Write-Error "No default printer found."
    exit 1
  }
}

# ── Open printer ──────────────────────────────────────────────────────────────
$hPrinter = [IntPtr]::Zero
$opened = [WinspoolHelper]::OpenPrinter($PrinterName, [ref]$hPrinter, [IntPtr]::Zero)
if (-not $opened) {
  $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
  Write-Error "Cannot open printer '$PrinterName' (Win32 error $err)"
  exit 1
}

# ── Send document ─────────────────────────────────────────────────────────────
# All failures inside this block are after OpenPrinter succeeded.
# We still exit 1 because StartDocPrinter/WritePrinter failures mean
# no bytes were accepted by the spooler.
try {
  $di = New-Object WinspoolHelper+DOCINFO
  $di.cbSize    = [Runtime.InteropServices.Marshal]::SizeOf($di)
  $di.pDocName  = "ArihantResto"
  $di.pOutputFile = $null
  $di.pDatatype = $Datatype
  $di.fwType    = 0

  $docId = [WinspoolHelper]::StartDocPrinter($hPrinter, 1, [ref]$di)
  if ($docId -le 0) {
    $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    throw "StartDocPrinter failed (Win32 error $err)"
  }

  $spStarted = [WinspoolHelper]::StartPagePrinter($hPrinter)
  if (-not $spStarted) {
    $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    throw "StartPagePrinter failed (Win32 error $err)"
  }

  $written = 0
  $ok = [WinspoolHelper]::WritePrinter($hPrinter, $bytes, $bytes.Length, [ref]$written)
  if (-not $ok) {
    $err = [Runtime.InteropServices.Marshal]::GetLastWin32Error()
    throw "WritePrinter failed — wrote $written of $($bytes.Length) bytes (Win32 error $err)"
  }

  $null = [WinspoolHelper]::EndPagePrinter($hPrinter)
  $null = [WinspoolHelper]::EndDocPrinter($hPrinter)

  # Exit 0: bytes accepted by the Windows spooler.
  # NOTE: SUBMITTED status means the spooler accepted the job.
  # Physical printing is not confirmed here — the printer may still be
  # offline or out of paper. Check the printer's own status separately.
  Write-Host "SUBMITTED: $written bytes accepted by spooler for '$PrinterName'"
  exit 0
} catch {
  Write-Error $_
  exit 1
} finally {
  $null = [WinspoolHelper]::ClosePrinter($hPrinter)
}
