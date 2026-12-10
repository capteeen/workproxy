import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { currentUser, requireUser } from "@/lib/access";
import { bachsConfigured } from "@/lib/billing/config";
import { hasAccess } from "@/lib/shop/access";
import { buyProduct, loadProduct } from "@/lib/shop/purchase";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const productId = new URL(request.url).searchParams.get("productId")?.trim() ?? "";
    if (!productId) throw new HttpError(400, "Choose a product.");
    const product = await loadProduct(productId);
    const user = await currentUser();
    const wallet = user ? await prisma.wallet.findUnique({ where: { userId: user.id } }) : null;
    const owned = user ? await hasAccess(user.id, product.id) : false;
    return NextResponse.json({
      id: product.id,
      title: product.title,
      summary: product.summary,
      amount: product.amount,
      currency: product.currency,
      owned,
      card: bachsConfigured(),
      balance: wallet?.balance ?? null,
      walletCurrency: wallet?.currency ?? null,
    });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: Request) {
  const limit = rateLimit(`shop:${clientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const user = await requireUser();
    const body = await request.json() as { productId?: string; method?: string; note?: string };
    if (!body.productId) throw new HttpError(400, "Choose a product.");
    const method = body.method === "card" ? "card" : "wallet";
    const result = await buyProduct(user, request, { productId: body.productId, method, note: body.note });
    return NextResponse.json(result);
  } catch (error) {
    return jsonError(error);
  }
}
