import type { ReactNode } from "react";
import SignedInFrame from "@/components/account/SignedInFrame";

export default function CvLayout({ children }: { children: ReactNode }) {
  return <SignedInFrame>{children}</SignedInFrame>;
}
