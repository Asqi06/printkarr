import { PDFDocument, rgb } from 'pdf-lib';

const A4_W = 595.28; // 210mm in PDF points
const A4_H = 841.89; // 297mm in PDF points

// Authoritative PDF page counter for Cloudflare Workers & Node.
// Uses pdf-lib so PDF 1.5+ compressed object streams (/ObjStm) and incremental updates
// match SumatraPDF's exact rendered page count.
export async function countPdfPages(bytes: Uint8Array): Promise<number> {
  try {
    const doc = await PDFDocument.load(bytes, {
      updateMetadata: false,
      ignoreEncryption: true,
    });
    const count = doc.getPageCount();
    if (count > 0) return count;
  } catch {
    // Fallback below for non-standard PDFs that pdf-lib declines to parse
  }

  const pdfText = new TextDecoder('latin1').decode(bytes);
  const matches = pdfText.match(/\/Type\s*\/Page[^s]/g);
  if (matches && matches.length > 0) return matches.length;

  throw new Error('Could not read pages from this PDF. Please upload an unlocked, printable PDF.');
}

// Parses strings like "1-3, 5, 8-10" into sorted unique 1-based page numbers within [1, totalPages].
export function parsePageRange(rangeStr: string, totalPages: number): number[] {
  const clean = String(rangeStr || '').replace(/\s+/g, '');
  if (!clean) return Array.from({ length: totalPages }, (_, i) => i + 1);
  if (!/^\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*$/.test(clean)) {
    throw new Error('Invalid page range. Use format like "1-3, 5".');
  }
  const picked = new Set<number>();
  for (const part of clean.split(',')) {
    const [rawFrom, rawTo] = part.split('-');
    const from = Number(rawFrom);
    const to = rawTo ? Number(rawTo) : from;
    if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < 1) {
      throw new Error('Page numbers must be at least 1.');
    }
    const lo = Math.min(from, to);
    const hi = Math.max(from, to);
    if (hi > totalPages) {
      throw new Error(`Page ${hi} is outside this ${totalPages}-page PDF.`);
    }
    for (let p = lo; p <= hi; p++) picked.add(p);
  }
  const sorted = [...picked].sort((a, b) => a - b);
  if (!sorted.length) throw new Error('Select at least one page.');
  return sorted;
}

// Extracts only the requested pages into a fresh PDF 1.4 so SumatraPDF prints the exact billed count.
export async function extractPdfPageRange(
  bytes: Uint8Array,
  rangeStr: string
): Promise<{ bytes: Uint8Array; pages: number }> {
  const src = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  const total = src.getPageCount();
  const wanted = parsePageRange(rangeStr, total);
  if (wanted.length === total && wanted.every((p, idx) => p === idx + 1)) {
    return { bytes, pages: total };
  }
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    src,
    wanted.map((p) => p - 1)
  );
  for (const page of copied) out.addPage(page);
  const saved = await out.save({ useObjectStreams: false });
  return { bytes: new Uint8Array(saved), pages: wanted.length };
}

export function formatPageList(pages: number[]): string {
  if (!pages.length) return '';
  const sorted = [...new Set(pages)].sort((a, b) => a - b);
  const parts: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      parts.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  parts.push(start === prev ? `${start}` : `${start}-${prev}`);
  return parts.join(', ');
}

export interface PageSplitPlan {
  selectedPages: number[];
  colorPages: number[];
  bwPages: number[];
  effectivePrintType: 'bw' | 'color' | 'mixed';
  isSubset: boolean;
}

// Authoritative planner for custom page ranges & Mixed (Colour + B&W) document splitting.
export function resolveMixedPagePlan(input: {
  totalPages: number;
  printType: 'bw' | 'color' | 'mixed';
  pageRange?: string;
  colorRange?: string;
  bwRange?: string;
}): PageSplitPlan {
  const total = Math.max(1, Math.floor(Number(input.totalPages) || 1));
  const selectedPages = input.pageRange?.trim()
    ? parsePageRange(input.pageRange, total)
    : Array.from({ length: total }, (_, i) => i + 1);

  const isSubset = selectedPages.length !== total;

  if (input.printType === 'bw') {
    return { selectedPages, colorPages: [], bwPages: selectedPages, effectivePrintType: 'bw', isSubset };
  }
  if (input.printType === 'color') {
    return { selectedPages, colorPages: selectedPages, bwPages: [], effectivePrintType: 'color', isSubset };
  }

  // Mixed (Colour + B&W)
  const selectedSet = new Set(selectedPages);
  const hasColor = Boolean(input.colorRange?.trim());
  const hasBw = Boolean(input.bwRange?.trim());

  let colorPages: number[] = [];
  let bwPages: number[] = [];

  if (hasColor && hasBw) {
    colorPages = parsePageRange(input.colorRange!, total).filter((p) => selectedSet.has(p));
    bwPages = parsePageRange(input.bwRange!, total).filter((p) => selectedSet.has(p));
    const colorSet = new Set(colorPages);
    const overlap = bwPages.filter((p) => colorSet.has(p));
    if (overlap.length > 0) {
      throw new Error(`Pages ${formatPageList(overlap)} cannot be in both Colour and B&W sets.`);
    }
  } else if (hasColor) {
    colorPages = parsePageRange(input.colorRange!, total).filter((p) => selectedSet.has(p));
    const colorSet = new Set(colorPages);
    bwPages = selectedPages.filter((p) => !colorSet.has(p));
  } else if (hasBw) {
    bwPages = parsePageRange(input.bwRange!, total).filter((p) => selectedSet.has(p));
    const bwSet = new Set(bwPages);
    colorPages = selectedPages.filter((p) => !bwSet.has(p));
  } else {
    throw new Error('Select at least one Colour page or B&W page range for Mixed printing.');
  }

  const combined = [...colorPages, ...bwPages].sort((a, b) => a - b);
  if (!combined.length) {
    throw new Error('Select at least one page to print.');
  }

  const effectivePrintType: 'bw' | 'color' | 'mixed' =
    colorPages.length > 0 && bwPages.length > 0 ? 'mixed' : colorPages.length > 0 ? 'color' : 'bw';

  return {
    selectedPages: combined,
    colorPages,
    bwPages,
    effectivePrintType,
    isSubset: combined.length !== total,
  };
}

export async function splitPdfByPages(
  bytes: Uint8Array,
  pageNumbers: number[]
): Promise<{ bytes: Uint8Array; pages: number }> {
  if (!pageNumbers.length) throw new Error('Cannot build an empty PDF split.');
  const src = await PDFDocument.load(bytes, { updateMetadata: false, ignoreEncryption: true });
  const total = src.getPageCount();
  const valid = [...new Set(pageNumbers)]
    .filter((p) => Number.isInteger(p) && p >= 1 && p <= total)
    .sort((a, b) => a - b);
  if (!valid.length) throw new Error('Selected pages are out of bounds for this PDF.');
  const out = await PDFDocument.create();
  const copied = await out.copyPages(
    src,
    valid.map((p) => p - 1)
  );
  for (const page of copied) out.addPage(page);
  const saved = await out.save({ useObjectStreams: false });
  return { bytes: new Uint8Array(saved), pages: valid.length };
}

async function embedImageAuto(pdf: PDFDocument, bytes: Uint8Array, mime: string) {
  return mime === 'image/png' ? pdf.embedPng(bytes) : pdf.embedJpg(bytes);
}

// Merges multiple uploaded PDFs and JPG/PNG images into a single print-ready A4 PDF.
export async function mergeFilesToPdf(
  files: Array<{ bytes: Uint8Array; mime: string; name: string }>
): Promise<{ bytes: Uint8Array; pages: number }> {
  const out = await PDFDocument.create();
  for (const file of files) {
    if (file.mime === 'application/pdf') {
      const src = await PDFDocument.load(file.bytes, { updateMetadata: false, ignoreEncryption: true });
      const indices = src.getPageIndices();
      const copied = await out.copyPages(src, indices);
      for (const page of copied) out.addPage(page);
    } else {
      const img = await embedImageAuto(out, file.bytes, file.mime);
      const page = out.addPage([A4_W, A4_H]);
      const margin = 24;
      const maxW = A4_W - margin * 2;
      const maxH = A4_H - margin * 2;
      const scale = Math.min(maxW / img.width, maxH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      page.drawImage(img, {
        x: (A4_W - drawW) / 2,
        y: (A4_H - drawH) / 2,
        width: drawW,
        height: drawH,
      });
    }
  }
  const pages = out.getPageCount();
  if (pages < 1) throw new Error('No printable pages found in uploaded files.');
  const saved = await out.save({ useObjectStreams: false });
  return { bytes: new Uint8Array(saved), pages };
}

// Arranges Aadhaar/PAN/Driving License Front + Back onto a single crisp A4 sheet at CR80 card size (85.6mm x 54mm).
export async function buildIdCardPdf(
  front: { bytes: Uint8Array; mime: string },
  back?: { bytes: Uint8Array; mime: string } | null
): Promise<{ bytes: Uint8Array; pages: number }> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([A4_W, A4_H]);

  // Standard ID card ~86mm x 54mm (244pt x 153pt) with generous top/center placement for easy cutting/lamination
  const cardW = 244;
  const cardH = 154;
  const x = (A4_W - cardW) / 2;
  const cards = [
    { file: front, y: A4_H - 90 - cardH },
    ...(back ? [{ file: back, y: A4_H - 90 - cardH * 2 - 42 }] : []),
  ];

  for (const slot of cards) {
    const img = await embedImageAuto(pdf, slot.file.bytes, slot.file.mime);
    const scale = Math.min(cardW / img.width, cardH / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const drawX = x + (cardW - drawW) / 2;
    const drawY = slot.y + (cardH - drawH) / 2;

    page.drawImage(img, { x: drawX, y: drawY, width: drawW, height: drawH });
    page.drawRectangle({
      x: drawX - 1,
      y: drawY - 1,
      width: drawW + 2,
      height: drawH + 2,
      borderColor: rgb(0.75, 0.75, 0.75),
      borderWidth: 0.6,
    });
  }

  const saved = await pdf.save({ useObjectStreams: false });
  return { bytes: new Uint8Array(saved), pages: 1 };
}

// Tiles 1..20 Indian Passport Photos (35mm x 45mm = 99.2pt x 127.6pt) on a single A4 sheet with thin cut borders.
export async function buildPassportSheetPdf(
  photo: { bytes: Uint8Array; mime: string },
  count = 8
): Promise<{ bytes: Uint8Array; pages: number }> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([A4_W, A4_H]);
  const img = await embedImageAuto(pdf, photo.bytes, photo.mime);

  const photoW = 99.2; // 35mm
  const photoH = 127.6; // 45mm
  const cols = 4;
  const total = Math.max(1, Math.min(20, Math.floor(Number(count) || 8)));
  const gapX = 18;
  const gapY = 16;
  const gridW = cols * photoW + (cols - 1) * gapX;
  const startX = (A4_W - gridW) / 2;
  const topY = A4_H - 42 - photoH;

  // Cover-fit aspect ratio inside the passport frame (center crop via clip or clean fit without distortion)
  const scale = Math.min(photoW / img.width, photoH / img.height);
  const drawW = img.width * scale;
  const drawH = img.height * scale;

  for (let i = 0; i < total; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const cellX = startX + col * (photoW + gapX);
    const cellY = topY - row * (photoH + gapY);

    page.drawRectangle({
      x: cellX,
      y: cellY,
      width: photoW,
      height: photoH,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.72, 0.72, 0.72),
      borderWidth: 0.6,
    });
    page.drawImage(img, {
      x: cellX + (photoW - drawW) / 2,
      y: cellY + (photoH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  }

  const saved = await pdf.save({ useObjectStreams: false });
  return { bytes: new Uint8Array(saved), pages: 1 };
}
