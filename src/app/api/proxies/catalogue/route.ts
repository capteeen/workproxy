import { NextResponse } from "next/server";
import { bachsConfigured, checkoutMode, supplierConfigured } from "@/lib/billing/config";
import { loadCatalogue, getPricingPolicy } from "@/lib/proxies/pricing";

export const dynamic = "force-dynamic";

export async function GET() {
  const [catalogue, policy, mode] = await Promise.all([
    loadCatalogue(),
    getPricingPolicy(),
    Promise.resolve(checkoutMode()),
  ]);
  return NextResponse.json({
    source: catalogue.source,
    supplierConfigured: supplierConfigured(),
    paymentConfigured: bachsConfigured(),
    testCheckout: mode.mode === "test",
    purchasesOpen: mode.mode !== "closed",
    currency: policy.currency,
    notice: catalogue.notice ?? mode.reason,
    services: catalogue.services,
  });
}
