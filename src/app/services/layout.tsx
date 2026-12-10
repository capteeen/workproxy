import type { ReactNode } from "react";
import SignedInFrame from "@/components/account/SignedInFrame";

export default function ServicesLayout({ children }: { children: ReactNode }) {
  return <SignedInFrame>{children}</SignedInFrame>;
}
