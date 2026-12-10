import AccountShell from "./AccountShell";
import { shellData } from "@/lib/shell-data";

export default async function SignedInFrame({
  children,
  showRail = false,
}: {
  children: React.ReactNode;
  showRail?: boolean;
}) {
  const data = await shellData();
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail={showRail}>
      {children}
    </AccountShell>
  );
}
