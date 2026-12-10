import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { confirmReturnedCheckout } from "@/lib/billing/events";
import { cleanReference } from "@/lib/billing/paid";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProxyReturnPage({ searchParams }: { searchParams: Promise<{ reference?: string; checkout_id?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const query = await searchParams;
  const confirmed = await confirmReturnedCheckout({ reference: query.reference, checkoutId: query.checkout_id }).catch(() => null);
  const reference = confirmed?.reference ?? cleanReference(query.reference);
  const payment = reference
    ? await prisma.proxyPayment.findUnique({ where: { reference } })
    : query.checkout_id
      ? await prisma.proxyPayment.findUnique({ where: { checkoutId: query.checkout_id } })
      : null;
  if (payment?.orderId) redirect(`/proxies/orders/${payment.orderId}`);
  redirect("/proxies/mine");
}
