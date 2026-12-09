import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { confirmReturnedCheckout } from "@/lib/billing/events";
import { cleanReference } from "@/lib/billing/paid";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProxyReturnReferencePage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ checkout_id?: string }>;
}) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const [{ reference: pathReference }, query] = await Promise.all([params, searchParams]);
  const confirmed = await confirmReturnedCheckout({ reference: pathReference, checkoutId: query.checkout_id }).catch(() => null);
  const reference = confirmed?.reference ?? cleanReference(pathReference);
  const payment = reference
    ? await prisma.proxyPayment.findUnique({ where: { reference } })
    : query.checkout_id
      ? await prisma.proxyPayment.findUnique({ where: { checkoutId: query.checkout_id } })
      : null;
  if (payment?.orderId) redirect(`/proxies/orders/${payment.orderId}`);
  redirect("/proxies/mine");
}
