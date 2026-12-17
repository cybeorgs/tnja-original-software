/**
 * A TNJA ID as it is put in the ID card's barcode: CBE26A001. IDs given out before December 2026 were
 * written CBE-JUDO26-A-001 and give the same code. Also used to compare IDs, so a scanned card and a typed ID match however they are written.
 */
export const compactId = (id: string) =>
  id.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/JUDO(?=\d{2}[A-Z]\d+$)/, "");
