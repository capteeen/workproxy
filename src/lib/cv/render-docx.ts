import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  LevelFormat,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { TARGET_BANNER, TARGET_FOOTER } from "./format";
import type { RenderModel } from "./types";

const NAVY = "1F4E79";
const RED = "C00000";
const BODY = "1A1A1A";

function run(text: string, options: { bold?: boolean; size?: number; color?: string; italics?: boolean } = {}) {
  return new TextRun({
    text,
    font: "Calibri",
    bold: options.bold,
    italics: options.italics,
    size: options.size ?? 21,
    color: options.color ?? BODY,
  });
}

function para(children: TextRun[], options: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number; bullet?: boolean; border?: boolean } = {}) {
  return new Paragraph({
    alignment: options.align,
    spacing: { before: options.before ?? 0, after: options.after ?? 60, line: 240 },
    numbering: options.bullet ? { reference: "cv-bullets", level: 0 } : undefined,
    border: options.border
      ? { bottom: { color: NAVY, space: 1, style: BorderStyle.SINGLE, size: 8 } }
      : undefined,
    children,
  });
}

function banner(text: string) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 40 },
    children: [run(text, { bold: true, size: 16, color: RED })],
  });
}

export async function renderDocx(model: RenderModel): Promise<Buffer> {
  const target = model.kind === "target";
  const children: Paragraph[] = [];
  if (model.name) {
    children.push(para([run(model.name, { bold: true, size: 36, color: NAVY })], { align: AlignmentType.CENTER, after: 40 }));
  }
  if (model.contact) {
    children.push(para([run(model.contact, { size: 20, color: "334155" })], { align: AlignmentType.CENTER, after: 80 }));
  }
  if (model.headline) {
    children.push(para([run(model.headline, { bold: true, size: 22, color: NAVY })], { align: AlignmentType.CENTER, after: 120 }));
  }
  for (const section of model.sections) {
    children.push(para([run(section.title, { bold: true, size: 22, color: NAVY })], { before: 160, after: 60, border: true }));
    if (section.note) children.push(para([run(section.note, { italics: true, size: 20, color: "475569" })]));
    for (const paragraph of section.paragraphs ?? []) {
      children.push(para([run(paragraph)]));
    }
    for (const bullet of section.bullets ?? []) {
      children.push(para([run(bullet)], { bullet: true }));
    }
    for (const job of section.jobs ?? []) {
      children.push(para([run(job.heading, { bold: true, size: 21, color: NAVY })], { before: 80, after: 20 }));
      if (job.meta) children.push(para([run(job.meta, { italics: true, size: 20, color: "475569" })], { after: 20 }));
      for (const bullet of job.bullets) children.push(para([run(bullet)], { bullet: true }));
    }
    for (const line of section.lines ?? []) children.push(para([run(line)], { after: 40 }));
  }
  if (model.closing) {
    children.push(para([run(model.closing, { size: 20 })], { before: 160 }));
  }

  const doc = new Document({
    creator: model.name,
    title: model.name,
    description: model.name,
    styles: { default: { document: { run: { font: "Calibri", size: 21 } } } },
    numbering: {
      config: [{
        reference: "cv-bullets",
        levels: [{
          level: 0,
          format: LevelFormat.BULLET,
          text: "•",
          alignment: AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 420, hanging: 220 } } },
        }],
      }],
    },
    sections: [{
      properties: {
        page: {
          margin: { top: target ? 1000 : 720, bottom: target ? 900 : 720, left: 860, right: 860, header: 360, footer: 360 },
        },
      },
      headers: target ? { default: new Header({ children: [banner(TARGET_BANNER)] }) } : undefined,
      footers: target ? { default: new Footer({ children: [banner(TARGET_FOOTER)] }) } : undefined,
      children,
    }],
  });
  return Packer.toBuffer(doc);
}
