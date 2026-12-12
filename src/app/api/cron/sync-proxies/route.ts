import { NextResponse } from "next/server";
import { syncPendingOrders } from "@/lib/proxies/fulfilment";
import { releaseExpiredNumbers } from "@/lib/numbers/lifecycle";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  await syncPendingOrders();
  const numbers = await releaseExpiredNumbers().catch(() => ({ checked: 0, released: 0, held: 0 }));
  return NextResponse.json({ success: true, numbers });
}
