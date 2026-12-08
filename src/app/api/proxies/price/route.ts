import { NextResponse } from "next/server";
import { jsonError } from "@/lib/http";
import { quoteDraft } from "@/lib/proxies/pricing";
import { loadOptions } from "@/lib/proxies/pricing";
import { assertDraft, parseDraft } from "@/lib/proxies/validate";
import { plansFor } from "@/lib/proxies/catalogue";
import { loadCatalogue, serviceLabel } from "@/lib/proxies/pricing";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`proxy-price:${clientIp(request)}`, 40, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const draft = parseDraft(await request.json());
    const catalogue = await loadCatalogue();
    const service = serviceLabel(catalogue.services, draft.serviceId);
    if (!service) return NextResponse.json({ error: "That proxy type is not available." }, { status: 400 });
    const options = await loadOptions(draft.serviceId, draft.planId);
    assertDraft(draft, options, plansFor(draft.serviceId, service.plans));
    const quote = await quoteDraft(draft);
    return NextResponse.json({
      sellAmount: quote.sellAmount,
      currency: quote.currency,
      sample: quote.sample,
      documentedSample: quote.documentedSample,
      notice: quote.notice,
    });
  } catch (error) {
    return jsonError(error);
  }
}
