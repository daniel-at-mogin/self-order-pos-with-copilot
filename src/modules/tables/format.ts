export const TABLE_NUMBER_MIN = 1;
export const TABLE_NUMBER_MAX = 999;

/** Customer-facing label, e.g. `Meja 01`, `Meja 12`, `Meja 105`. */
export function formatTableLabel(tableNumber: number): string {
  return `Meja ${String(tableNumber).padStart(2, "0")}`;
}

/** Permanent customer QR target; independent of number and session changes. */
export function buildTableOrderUrl(baseUrl: string, tableCode: string): string {
  return `${baseUrl.replace(/\/+$/, "")}/order/${encodeURIComponent(tableCode)}`;
}

export function tableQrFileName(tableNumber: number): string {
  return `qr-meja-${String(tableNumber).padStart(2, "0")}.png`;
}

export const TABLE_QR_PDF_FILE_NAME = "qr-meja.pdf";
