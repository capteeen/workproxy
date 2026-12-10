import rehypeKatex from "rehype-katex";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkMath)
  .use(remarkRehype)
  .use(rehypeKatex)
  .use(rehypeStringify);

export function academyImageSrc(src: string): string {
  if (!src) return "";
  if (src.startsWith("https://") || src.startsWith("http://") || src.startsWith("/academy/images/")) return src;
  const file = src.replace(/^\.\//, "").replace(/^images\//, "");
  return `/academy/images/${file}`;
}

export function renderMarkdown(source: string): string {
  const html = processor.processSync(source).toString();
  return html
    .replace(/(src|href)="(?:\.\/)?images\/([^"]+)"/g, '$1="/academy/images/$2"')
    .replace(/<table>/g, '<div class="academy-table-wrap"><table>')
    .replace(/<\/table>/g, "</table></div>");
}
