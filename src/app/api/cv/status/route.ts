import { currentUser } from "@/lib/access";
import { generationConfigured, NOT_CONFIGURED_MESSAGE } from "@/lib/cv/models";
import { CV_PRODUCT_ID } from "@/lib/cv/payment";
import { hasAccess } from "@/lib/shop/access";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const configured = generationConfigured();
  const user = await currentUser().catch(() => null);
  let owned = false;
  if (user) {
    try {
      owned = await hasAccess(user.id, CV_PRODUCT_ID);
    } catch {
      owned = false;
    }
  }
  return Response.json({
    configured,
    message: configured
      ? "Generation is available."
      : NOT_CONFIGURED_MESSAGE,
    payment: {
      productId: CV_PRODUCT_ID,
      signedIn: Boolean(user),
      owned,
    },
  });
}
