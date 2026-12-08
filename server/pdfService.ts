import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export interface BookChapter {
  title: string;
  body: string;
}

export interface BookPdfInput {
  id: string;
  title: string;
  author: string;
  subject: string;
  category: string;
  publicationYear: number;
  language: string;
  description: string;
  pdfFilename: string | null;
  chapters: BookChapter[];
}

function wrapText(text: string, maxCharsPerLine: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCharsPerLine) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function resolveSafeUploadPath(filename: string): string | null {
  const baseName = path.basename(filename);
  const resolved = path.resolve(UPLOADS_DIR, baseName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

export async function getOrGenerateBookPdf(book: BookPdfInput): Promise<Uint8Array> {
  if (book.pdfFilename) {
    const safePath = resolveSafeUploadPath(book.pdfFilename);
    if (safePath && fs.existsSync(safePath)) {
      return fs.readFileSync(safePath);
    }
  }

  const pdfDoc = await PDFDocument.create();
  const serifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const serif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const sans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 612;
  const pageHeight = 792;
  const marginX = 64;

  // Cover / Title Page (Page 1)
  const coverPage = pdfDoc.addPage([pageWidth, pageHeight]);
  coverPage.drawRectangle({
    x: 0,
    y: 0,
    width: pageWidth,
    height: pageHeight,
    color: rgb(0.97, 0.98, 0.99),
  });
  coverPage.drawRectangle({
    x: 0,
    y: pageHeight - 180,
    width: pageWidth,
    height: 180,
    color: rgb(0.071, 0.231, 0.396),
  });
  coverPage.drawText('KITAB SHELF DIGITAL EDITION', {
    x: marginX,
    y: pageHeight - 72,
    size: 10,
    font: sansBold,
    color: rgb(0.078, 0.722, 0.651),
  });
  coverPage.drawText(book.category.toUpperCase() + '  |  ' + book.subject.toUpperCase(), {
    x: marginX,
    y: pageHeight - 102,
    size: 9,
    font: sans,
    color: rgb(0.85, 0.9, 0.96),
  });

  const titleLines = wrapText(book.title, 34);
  let cursorY = pageHeight - 250;
  for (const line of titleLines) {
    coverPage.drawText(line, {
      x: marginX,
      y: cursorY,
      size: 26,
      font: serifBold,
      color: rgb(0.09, 0.169, 0.302),
    });
    cursorY -= 34;
  }

  coverPage.drawText(`By ${book.author}`, {
    x: marginX,
    y: cursorY - 12,
    size: 14,
    font: serif,
    color: rgb(0.145, 0.388, 0.922),
  });

  coverPage.drawLine({
    start: { x: marginX, y: cursorY - 40 },
    end: { x: pageWidth - marginX, y: cursorY - 40 },
    thickness: 1,
    color: rgb(0.82, 0.86, 0.91),
  });

  const descLines = wrapText(book.description, 72);
  let descY = cursorY - 72;
  for (const line of descLines) {
    coverPage.drawText(line, {
      x: marginX,
      y: descY,
      size: 11.5,
      font: serif,
      color: rgb(0.24, 0.3, 0.4),
    });
    descY -= 18;
  }

  coverPage.drawText(
    `Published ${book.publicationYear}  •  Language: ${book.language}  •  Authorized Open Digital Edition`,
    {
      x: marginX,
      y: 72,
      size: 9.5,
      font: sans,
      color: rgb(0.4, 0.46, 0.55),
    }
  );

  // Table of Contents Page (Page 2)
  const tocPage = pdfDoc.addPage([pageWidth, pageHeight]);
  tocPage.drawText('TABLE OF CONTENTS', {
    x: marginX,
    y: pageHeight - 80,
    size: 11,
    font: sansBold,
    color: rgb(0.071, 0.231, 0.396),
  });
  tocPage.drawLine({
    start: { x: marginX, y: pageHeight - 92 },
    end: { x: pageWidth - marginX, y: pageHeight - 92 },
    thickness: 1,
    color: rgb(0.82, 0.86, 0.91),
  });

  let tocY = pageHeight - 130;
  book.chapters.forEach((chapter, index) => {
    tocPage.drawText(`${String(index + 1).padStart(2, '0')}.  ${chapter.title}`, {
      x: marginX,
      y: tocY,
      size: 12.5,
      font: serif,
      color: rgb(0.09, 0.169, 0.302),
    });
    tocPage.drawText(`Page ${index + 3}`, {
      x: pageWidth - marginX - 48,
      y: tocY,
      size: 10.5,
      font: sans,
      color: rgb(0.4, 0.46, 0.55),
    });
    tocY -= 28;
  });

  // Content Pages (1+ pages per chapter)
  let pageNumber = 3;
  for (let i = 0; i < book.chapters.length; i++) {
    const chapter = book.chapters[i];
    let page = pdfDoc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 72;

    const drawHeaderFooter = (p: ReturnType<typeof pdfDoc.addPage>, num: number) => {
      p.drawText(book.title, {
        x: marginX,
        y: pageHeight - 40,
        size: 8.5,
        font: sans,
        color: rgb(0.5, 0.55, 0.62),
      });
      p.drawText(`Page ${num}`, {
        x: pageWidth - marginX - 36,
        y: 36,
        size: 9,
        font: sans,
        color: rgb(0.45, 0.5, 0.58),
      });
    };

    drawHeaderFooter(page, pageNumber);

    page.drawText(`CHAPTER ${i + 1}`, {
      x: marginX,
      y,
      size: 9.5,
      font: sansBold,
      color: rgb(0.078, 0.722, 0.651),
    });
    y -= 24;

    const chTitleLines = wrapText(chapter.title, 44);
    for (const line of chTitleLines) {
      page.drawText(line, {
        x: marginX,
        y,
        size: 18,
        font: serifBold,
        color: rgb(0.09, 0.169, 0.302),
      });
      y -= 24;
    }

    y -= 10;
    const paragraphs = chapter.body.split('\n\n');
    for (const paragraph of paragraphs) {
      const lines = wrapText(paragraph, 74);
      for (const line of lines) {
        if (y < 72) {
          pageNumber += 1;
          page = pdfDoc.addPage([pageWidth, pageHeight]);
          drawHeaderFooter(page, pageNumber);
          y = pageHeight - 72;
        }
        page.drawText(line, {
          x: marginX,
          y,
          size: 11.5,
          font: serif,
          color: rgb(0.14, 0.19, 0.27),
        });
        y -= 18;
      }
      y -= 10;
    }
    pageNumber += 1;
  }

  return await pdfDoc.save();
}
