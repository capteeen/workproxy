import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { syncPendingOrders } from "@/lib/proxies/fulfilment";
import { toProxyCard } from "@/lib/proxies/records";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await requireUser();
    await syncPendingOrders(user.id);
    const rows = await prisma.proxyInstance.findMany({
      where: { order: { userId: user.id } },
      include: { order: { select: { id: true, serviceId: true, serviceLabel: true, planLabel: true, status: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ proxies: rows.map(toProxyCard) });
  } catch (error) {
    return jsonError(error);
  }
}
