import Link from "next/link";
import type { ReactNode } from "react";

type Variant = "primary" | "ghost" | "dark";

export function Button({
  href,
  children,
  variant = "primary",
  className = "",
  type = "button",
}: {
  href?: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
  type?: "button" | "submit";
}) {
  const cls = `wp-btn wp-btn-${variant} ${className}`.trim();
  if (href) return <Link href={href} className={cls}>{children}</Link>;
  return <button type={type} className={cls}>{children}</button>;
}
