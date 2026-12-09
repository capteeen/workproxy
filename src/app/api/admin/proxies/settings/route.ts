import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { formatScaled, parseMoney } from "@/lib/money";
import { getPricingPolicy, savePricingPolicy } from "@/lib/proxies/pricing";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "admin") throw new HttpError(403, "Admin only.");
    const body = await request.json() as { markupPercent?: string; markupFixed?: string; fxRate?: string; currency?: string };
    const markupPercent = body.markupPercent?.trim() ?? "";
    const markupFixed = body.markupFixed?.trim() ?? "";
    const fxRate = body.fxRate?.trim() ?? "";
    const currency = body.currency?.trim().toUpperCase() ?? "";
    if (!/^\d+(\.\d{1,2})?$/.test(markupPercent) || Number(markupPercent) > 500) throw new HttpError(400, "Markup percent must be from 0 to 500.");
    if (!/^\d+(\.\d{1,2})?$/.test(markupFixed)) throw new HttpError(400, "Fixed markup must be a number.");
    if (!/^\d+(\.\d{1,6})?$/.test(fxRate) || parseMoney(fxRate) <= BigInt(0)) throw new HttpError(400, "The conversion rate must be greater than zero.");
    if (!/^[A-Z]{3}$/.test(currency)) throw new HttpError(400, "Currency must be a 3-letter code.");
    await savePricingPolicy({
      markupPercent,
      markupFixed: formatScaled(parseMoney(markupFixed)),
      fxRate,
      currency,
      source: "admin",
    });
    return NextResponse.json({ policy: await getPricingPolicy() });
  } catch (error) {
    return jsonError(error);
  }
}
