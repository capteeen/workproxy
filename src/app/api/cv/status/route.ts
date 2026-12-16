import { currentUser } from "@/lib/access";
import { getCvCreditSummary } from "@/lib/cv/credits";
import { generationConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/cv/models";
import {
  CV_BASE_CREDITS,
  CV_PRODUCT_ID,
  CV_PROMO_BONUS_CREDITS,
  CV_TOTAL_CREDITS_PER_PURCHASE,
  computeCvCredits,
} from "@/lib/cv/payment";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = generationConfigured();
  const user = await currentUser().catch(() => null);
  let credits = computeCvCredits(0, 0);
  if (user) {
    try {
      credits = await getCvCreditSummary(user.id);
    } catch {
      credits = computeCvCredits(0, 0);
    }
  }
  return Response.json({
    configured,
    message: configured
      ? "Generation is available."
      : NOT_CONFIGURED_MESSAGE,
    promo: {
      active: true,
      baseCredits: CV_BASE_CREDITS,
      bonusCredits: CV_PROMO_BONUS_CREDITS,
      totalCredits: CV_TOTAL_CREDITS_PER_PURCHASE,
    },
    payment: {
      productId: CV_PRODUCT_ID,
      signedIn: Boolean(user),
      owned: credits.owned,
      totalCredits: credits.totalCredits,
      usedCredits: credits.usedCredits,
      remainingCredits: credits.remainingCredits,
      bonusCredits: credits.bonusCredits,
    },
  });
}
