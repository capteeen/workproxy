import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import imageSizes from "../../../content/academy/image-sizes.json";

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeKatex)
  .use(rehypeStringify);

const sizes = imageSizes as Record<string, { w: number; h: number }>;

const creditPattern = /\s((?:Photo|Screenshot|Source): .+|Illustrative mockup of a fictional annotation tool \(TaskLoom\), created for this course\.)$/;

export function academyImageSrc(src: string): string {
  if (!src) return "";
  if (src.startsWith("https://") || src.startsWith("http://") || src.startsWith("/academy/images/")) return src;
  const file = src.replace(/^\.\//, "").replace(/^images\//, "");
  return `/academy/images/${file}`;
}

/** Split a course image alt into the visible caption and the credit line. */
export function splitImageText(alt: string): { caption: string; credit: string | null } {
  const match = alt.match(creditPattern);
  if (!match || match.index == null) return { caption: alt.trim(), credit: null };
  const caption = alt.slice(0, match.index).trim();
  if (!caption) return { caption: alt.trim(), credit: null };
  return { caption, credit: match[1] };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeHtml(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function figureForImage(tag: string): string {
  const src = tag.match(/\ssrc="([^"]*)"/)?.[1] ?? "";
  const alt = decodeHtml(tag.match(/\salt="([^"]*)"/)?.[1] ?? "");
  if (!src.startsWith("/academy/images/")) return tag;
  const { caption, credit } = splitImageText(alt);
  const file = src.slice("/academy/images/".length);
  const size = sizes[file];
  const dimensions = size ? ` width="${size.w}" height="${size.h}"` : "";
  const creditHtml = credit ? `<span class="academy-credit">${escapeHtml(credit)}</span>` : "";
  return `<figure class="academy-figure"><img src="${escapeHtml(src)}" alt="${escapeHtml(caption)}"${dimensions} loading="lazy" decoding="async"><figcaption><span class="academy-caption">${escapeHtml(caption)}</span>${creditHtml}</figcaption></figure>`;
}

export function renderMarkdown(source: string): string {
  const html = processor.processSync(source).toString();
  return html
    .replace(/(src|href)="(?:\.\/)?images\/([^"]+)"/g, '$1="/academy/images/$2"')
    .replace(/<img\b[^>]*>/g, figureForImage)
    .replace(/<table>/g, '<div class="academy-table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");
}
