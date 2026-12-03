/** Convert rupees (float) to paise (integer) */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Convert paise (integer) to rupees (float, 2dp) */
export function toRupees(paise: number): number {
  return paise / 100;
}

/** Format paise as ₹ string */
export function formatRupees(paise: number): string {
  return `₹${toRupees(paise).toFixed(2)}`;
}

/** Round paise to nearest rupee */
export function roundOff(paise: number): number {
  return Math.round(paise / 100) * 100;
}

/**
 * Calculate GST from an inclusive price.
 * Returns { taxPaise, basePaise }
 */
export function extractInclusiveGST(
  totalPaise: number,
  ratePercent: number
): { taxPaise: number; basePaise: number } {
  const taxPaise = Math.round((totalPaise * ratePercent) / (100 + ratePercent));
  return { taxPaise, basePaise: totalPaise - taxPaise };
}

/**
 * Calculate GST on top of an exclusive price.
 * Returns { taxPaise, totalPaise }
 */
export function addExclusiveGST(
  basePaise: number,
  ratePercent: number
): { taxPaise: number; totalPaise: number } {
  const taxPaise = Math.round((basePaise * ratePercent) / 100);
  return { taxPaise, totalPaise: basePaise + taxPaise };
}

/** Split GST into CGST + SGST (equal halves) */
export function splitGST(totalGstPaise: number): { cgstPaise: number; sgstPaise: number } {
  const cgstPaise = Math.floor(totalGstPaise / 2);
  return { cgstPaise, sgstPaise: totalGstPaise - cgstPaise };
}
