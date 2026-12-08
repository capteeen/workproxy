import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import BuyProxies from "@/components/account/BuyProxies";
import { shellData } from "@/lib/shell-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buy proxies" };

export default async function ProxiesPage() {
  const data = await shellData();
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail>
      <BuyProxies name={data.user?.name ?? null} email={data.user?.email ?? null} />
    </AccountShell>
  );
}
