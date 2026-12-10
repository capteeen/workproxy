import fs from "node:fs";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { TARGET_BANNER, TARGET_FOOTER } from "./format";
import type { RenderModel } from "./types";

const NAVY = rgb(31 / 255, 78 / 255, 121 / 255);
const RED = rgb(192 / 255, 0, 0);
const INK = rgb(26 / 255, 26 / 255, 26 / 255);
const MUTED = rgb(71 / 255, 85 / 255, 105 / 255);
const PAGE_W = 612;
const PAGE_H = 792;
const MARGIN_X = 54;

type Cursor = { page: PDFPage; y: number; pages: PDFPage[] };

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

export async function renderPdf(model: RenderModel): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const regular = await pdf.embedFont(fs.readFileSync(path.join(process.cwd(), "assets/fonts/Carlito-Regular.ttf")), { subset: true });
  const bold = await pdf.embedFont(fs.readFileSync(path.join(process.cwd(), "assets/fonts/Carlito-Bold.ttf")), { subset: true });
  pdf.setTitle(model.name);
  pdf.setAuthor(model.name);
  const target = model.kind === "target";
  const top = target ? 742 : 752;
  const bottom = target ? 64 : 48;
  const width = PAGE_W - MARGIN_X * 2;

  const cursor: Cursor = { page: pdf.addPage([PAGE_W, PAGE_H]), y: top, pages: [] };
  cursor.pages.push(cursor.page);

  const newPage = () => {
    cursor.page = pdf.addPage([PAGE_W, PAGE_H]);
    cursor.pages.push(cursor.page);
    cursor.y = top;
  };

  const ensure = (height: number) => {
    if (cursor.y - height < bottom) newPage();
  };

  const drawLines = (lines: string[], font: PDFFont, size: number, color: typeof INK, gap = 2, align: "left" | "center" = "left") => {
    ensure(lines.length * (size + gap) + 4);
    for (const line of lines) {
      const textWidth = font.widthOfTextAtSize(line, size);
      const x = align === "center" ? (PAGE_W - textWidth) / 2 : MARGIN_X;
      cursor.page.drawText(line, { x, y: cursor.y - size, size, font, color });
      cursor.y -= size + gap;
    }
  };

  const text = (value: string, font: PDFFont, size: number, color: typeof INK, align: "left" | "center" = "left", gap = 3) => {
    if (!value.trim()) return;
    drawLines(wrap(value, font, size, width), font, size, color, gap, align);
  };

  if (model.name) text(model.name, bold, 18, NAVY, "center", 4);
  if (model.contact) text(model.contact, regular, 10, MUTED, "center", 4);
  if (model.headline) {
    cursor.y -= 4;
    text(model.headline, bold, 11, NAVY, "center", 4);
  }
  cursor.y -= 6;

  for (const section of model.sections) {
    cursor.y -= 8;
    text(section.title, bold, 11, NAVY, "left", 2);
    cursor.page.drawLine({
      start: { x: MARGIN_X, y: cursor.y },
      end: { x: PAGE_W - MARGIN_X, y: cursor.y },
      thickness: 0.6,
      color: NAVY,
    });
    cursor.y -= 8;
    if (section.note) text(section.note, regular, 9, MUTED);
    for (const paragraph of section.paragraphs ?? []) text(paragraph, regular, 10.5, INK);
    for (const bullet of section.bullets ?? []) text(`•  ${bullet}`, regular, 10.5, INK);
    for (const job of section.jobs ?? []) {
      cursor.y -= 4;
      text(job.heading, bold, 10.5, NAVY);
      if (job.meta) text(job.meta, regular, 10, MUTED);
      for (const bullet of job.bullets) text(`•  ${bullet}`, regular, 10.5, INK);
    }
    for (const line of section.lines ?? []) text(line, regular, 10.5, INK, "left", 2);
  }
  if (model.closing) {
    cursor.y -= 8;
    text(model.closing, regular, 10, INK);
  }

  if (target) {
    for (const page of cursor.pages) {
      const bannerSize = 8;
      const bannerWidth = bold.widthOfTextAtSize(TARGET_BANNER, bannerSize);
      page.drawText(TARGET_BANNER, {
        x: (PAGE_W - bannerWidth) / 2,
        y: PAGE_H - 32,
        size: bannerSize,
        font: bold,
        color: RED,
      });
      const footerLines = wrap(TARGET_FOOTER, bold, 8, width);
      let footerY = 28 + (footerLines.length - 1) * 10;
      for (const line of footerLines) {
        const lineWidth = bold.widthOfTextAtSize(line, 8);
        page.drawText(line, { x: (PAGE_W - lineWidth) / 2, y: footerY, size: 8, font: bold, color: RED });
        footerY -= 10;
      }
    }
  }

  return pdf.save();
}
