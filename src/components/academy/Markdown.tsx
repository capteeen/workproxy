import styles from "./academy.module.css";
import { renderMarkdown } from "@/lib/academy/render";

export function Markdown({ source, className }: { source: string; className?: string }) {
  const html = renderMarkdown(source);
  return <div className={className ? `${styles.md} ${className}` : styles.md} dangerouslySetInnerHTML={{ __html: html }} />;
}
