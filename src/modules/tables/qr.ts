import "server-only";

import { PDFDocument, PageSizes, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { formatTableLabel } from "./format";

const QR_OPTIONS = {
  errorCorrectionLevel: "M",
  margin: 2,
  width: 768,
} as const;

export async function generateTableQrPng(orderUrl: string): Promise<Buffer> {
  return QRCode.toBuffer(orderUrl, { ...QR_OPTIONS, type: "png" });
}

export type PrintableTable = { tableNumber: number; orderUrl: string };

// Vector QR for the PDF: avoids pdf-lib's slow pure-JS PNG decoding and prints sharply.
function qrSvgPath(orderUrl: string): { path: string; moduleCount: number } {
  const { modules } = QRCode.create(orderUrl, {
    errorCorrectionLevel: QR_OPTIONS.errorCorrectionLevel,
  });
  const margin = QR_OPTIONS.margin;
  const parts: string[] = [];
  for (let row = 0; row < modules.size; row++) {
    for (let col = 0; col < modules.size; col++) {
      if (modules.get(row, col)) {
        parts.push(`M${col + margin} ${row + margin}h1v1h-1z`);
      }
    }
  }
  return { path: parts.join(""), moduleCount: modules.size + margin * 2 };
}

/** A4 PDF with one table per page: label, large QR, and the URL as fallback. */
export async function buildTableQrPdf(
  tables: readonly PrintableTable[],
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle("QR Meja");
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const regular = await pdf.embedFont(StandardFonts.Helvetica);

  for (const table of tables) {
    const page = pdf.addPage(PageSizes.A4);
    const { width, height } = page.getSize();

    const label = formatTableLabel(table.tableNumber);
    const labelSize = 48;
    page.drawText(label, {
      x: (width - bold.widthOfTextAtSize(label, labelSize)) / 2,
      y: height - 140,
      size: labelSize,
      font: bold,
      color: rgb(0, 0, 0),
    });

    const qrSize = 400;
    const qrY = (height - qrSize) / 2 - 20;
    const { path, moduleCount } = qrSvgPath(table.orderUrl);
    // Origin is the QR's top-left corner; SVG paths draw downward from it.
    page.drawSvgPath(path, {
      x: (width - qrSize) / 2,
      y: qrY + qrSize,
      scale: qrSize / moduleCount,
      color: rgb(0, 0, 0),
      borderWidth: 0,
    });

    const hint = "Pindai untuk melihat menu dan memesan";
    page.drawText(hint, {
      x: (width - regular.widthOfTextAtSize(hint, 16)) / 2,
      y: qrY - 40,
      size: 16,
      font: regular,
      color: rgb(0.2, 0.2, 0.2),
    });

    const urlSize = 9;
    page.drawText(table.orderUrl, {
      x: (width - regular.widthOfTextAtSize(table.orderUrl, urlSize)) / 2,
      y: qrY - 64,
      size: urlSize,
      font: regular,
      color: rgb(0.4, 0.4, 0.4),
    });
  }

  return pdf.save();
}
