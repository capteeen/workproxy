import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import FundWallet from "@/components/account/FundWallet";
import { shellData } from "@/lib/shell-data";
import { bachsConfigured, checkoutMode } from "@/lib/billing/config";
import { getPricingPolicy } from "@/lib/proxies/pricing";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fund wallet" };

export default async function FundWalletPage() {
  const data = await shellData();
  if (!data.user) redirect("/auth/login");
  const policy = await getPricingPolicy();
  const mode = checkoutMode();
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions}>
      <FundWallet
        currency={data.wallet?.currency ?? policy.currency}
        testMode={mode.mode === "test"}
        closedReason={!bachsConfigured() && mode.mode !== "test" ? (mode.reason ?? "Card payments are not configured.") : null}
      />
    </AccountShell>
  );
}
