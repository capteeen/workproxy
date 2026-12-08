import { redirect } from "next/navigation";
import { confirmCheckoutReference } from "@/lib/billing/events";
import { currentUser } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function WalletReturnPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const { reference } = await searchParams;
  if (reference) await confirmCheckoutReference(reference).catch(() => undefined);
  redirect("/dashboard/wallet/history");
}
