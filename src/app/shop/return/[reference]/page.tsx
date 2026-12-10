import { redirect } from "next/navigation";
import { confirmReturnedCheckout } from "@/lib/billing/events";
import { currentUser } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function ShopReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ checkout_id?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/auth/login?next=/shop/purchases");
  const [{ reference }, query] = await Promise.all([params, searchParams]);
  await confirmReturnedCheckout({ reference, checkoutId: query.checkout_id }).catch(() => undefined);
  redirect("/shop/purchases");
}
