import type { ReactNode } from "react";

export function Heading({
  eyebrow,
  title,
  lede,
  as = "h1",
}: {
  eyebrow?: ReactNode;
  title: string;
  lede?: ReactNode;
  as?: "h1" | "h2";
}) {
  const Tag = as;
  return (
    <header className="wp-heading">
      {eyebrow ? <div className="wp-eyebrow">{eyebrow}</div> : null}
      <Tag>{title}</Tag>
      {lede ? <p>{lede}</p> : null}
    </header>
  );
}
