import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import BuyProxies from "@/components/account/BuyProxies";
import { MASTERCLASS_PRODUCT_ID } from "@/lib/academy/course";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";
import { shellData } from "@/lib/shell-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Buy proxies" };

export default async function ProxiesPage() {
  const data = await shellData();
  const academyOffer = await loadCatalogOffer(MASTERCLASS_PRODUCT_ID);
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail>
      <BuyProxies name={data.user?.name ?? null} email={data.user?.email ?? null} academyOffer={academyOffer} />
    </AccountShell>
  );
}
