import { redirect } from "next/navigation";
import { confirmReturnedCheckout } from "@/lib/billing/events";
import { currentUser } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function WalletReturnPage({ searchParams }: { searchParams: Promise<{ reference?: string; checkout_id?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const query = await searchParams;
  await confirmReturnedCheckout({ reference: query.reference, checkoutId: query.checkout_id }).catch(() => undefined);
  redirect("/dashboard/wallet/history");
}
