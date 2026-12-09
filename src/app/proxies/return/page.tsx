import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";
import { confirmCheckoutReference } from "@/lib/billing/events";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ProxyReturnPage({ searchParams }: { searchParams: Promise<{ reference?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  const { reference } = await searchParams;
  if (reference) await confirmCheckoutReference(reference).catch(() => undefined);
  const payment = reference ? await prisma.proxyPayment.findUnique({ where: { reference } }) : null;
  if (payment?.orderId) redirect(`/proxies/orders/${payment.orderId}`);
  redirect("/proxies/mine");
}
