const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000; // UTC+5:30

/** Get current IST Date object (fields shifted to UTC accessors) */
export function nowIST(): Date {
  return new Date(Date.now() + IST_OFFSET_MS);
}

/** Get YYYYMMDD string in IST */
export function istDateKey(date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

/** Get YYYY-MM-DD string in IST */
export function istIsoDate(date = new Date()): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Get start of today in IST as UTC Date */
export function startOfTodayIST(): Date {
  const ist = nowIST();
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  return new Date(Date.UTC(y, m, d) - IST_OFFSET_MS);
}

/** Get end of today in IST as UTC Date */
export function endOfTodayIST(): Date {
  const start = startOfTodayIST();
  return new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
}

/** Get start and end of yesterday in IST */
export function yesterdayRangeIST(): { start: Date; end: Date } {
  const todayStart = startOfTodayIST();
  const start = new Date(todayStart.getTime() - 24 * 60 * 60 * 1000);
  const end = new Date(todayStart.getTime() - 1);
  return { start, end };
}

/** Get start of a given UTC date's IST day */
export function startOfDayIST(date: Date): Date {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  const d = ist.getUTCDate();
  return new Date(Date.UTC(y, m, d) - IST_OFFSET_MS);
}

/** Get start of last 7 days (including today) in IST */
export function startOfLast7DaysIST(): Date {
  return new Date(startOfTodayIST().getTime() - 6 * 24 * 60 * 60 * 1000);
}

/** Get start of current IST month */
export function startOfMonthIST(): Date {
  const ist = nowIST();
  const y = ist.getUTCFullYear();
  const m = ist.getUTCMonth();
  return new Date(Date.UTC(y, m, 1) - IST_OFFSET_MS);
}

/** Get start of current IST year */
export function startOfYearIST(): Date {
  const ist = nowIST();
  const y = ist.getUTCFullYear();
  return new Date(Date.UTC(y, 0, 1) - IST_OFFSET_MS);
}

/** Parse YYYY-MM-DD strings into UTC start/end bounds in IST */
export function parseISTDateRange(fromStr?: string, toStr?: string): { start?: Date; end?: Date } {
  const result: { start?: Date; end?: Date } = {};
  if (fromStr && /^\d{4}-\d{2}-\d{2}$/.test(fromStr)) {
    const [y, m, d] = fromStr.split('-').map(Number);
    result.start = new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS);
  }
  if (toStr && /^\d{4}-\d{2}-\d{2}$/.test(toStr)) {
    const [y, m, d] = toStr.split('-').map(Number);
    result.end = new Date(Date.UTC(y, m - 1, d) - IST_OFFSET_MS + 24 * 60 * 60 * 1000 - 1);
  }
  return result;
}

/** Current financial year string e.g. "2026-27" */
export function currentFinancialYear(): string {
  const ist = nowIST();
  const y = ist.getUTCFullYear();
  const month = ist.getUTCMonth() + 1; // 1-12
  const fyStart = month >= 4 ? y : y - 1;
  return `${fyStart}-${String(fyStart + 1).slice(-2)}`;
}
