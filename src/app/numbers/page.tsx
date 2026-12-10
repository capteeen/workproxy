import type { Metadata } from "next";
import AccountShell from "@/components/account/AccountShell";
import NumbersShop from "@/components/numbers/NumbersShop";
import { bachsConfigured } from "@/lib/billing/config";
import { loadShopCountries, loadShopPlans } from "@/lib/numbers/purchase";
import { shellData } from "@/lib/shell-data";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Virtual numbers" };

export default async function NumbersPage() {
  const [data, plans, countries] = await Promise.all([
    shellData(),
    loadShopPlans(),
    loadShopCountries(),
  ]);
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions}>
      <NumbersShop
        plans={plans}
        countries={countries}
        signedIn={Boolean(data.user)}
        balance={data.wallet?.balance ?? null}
        currency={data.wallet?.currency ?? plans[0]?.currency ?? "NGN"}
        cardPayments={bachsConfigured()}
      />
    </AccountShell>
  );
}
