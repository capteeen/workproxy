import "katex/dist/katex.min.css";
import type { ReactNode } from "react";
import SignedInFrame from "@/components/account/SignedInFrame";

export default function AcademyLayout({ children }: { children: ReactNode }) {
  return <SignedInFrame showRail>{children}</SignedInFrame>;
}
