import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AccountShell from "@/components/account/AccountShell";
import MyProxies from "@/components/account/MyProxies";
import { shellData } from "@/lib/shell-data";
import { prisma } from "@/lib/prisma";
import { syncPendingOrders } from "@/lib/proxies/fulfilment";
import { toProxyCard } from "@/lib/proxies/records";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My proxies" };

export default async function MyProxiesPage() {
  const data = await shellData();
  if (!data.user) redirect("/auth/login");
  await syncPendingOrders(data.user.id).catch(() => undefined);
  const rows = await prisma.proxyInstance.findMany({
    where: { order: { userId: data.user.id } },
    include: { order: { select: { id: true, serviceId: true, serviceLabel: true, planLabel: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail>
      <MyProxies proxies={rows.map(toProxyCard)} />
    </AccountShell>
  );
}
