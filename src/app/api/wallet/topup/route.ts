import { NextResponse } from "next/server";
import { jsonError, HttpError } from "@/lib/http";
import { requireUser } from "@/lib/access";
import { formatScaled, parseMoney } from "@/lib/money";
import { bachsConfigured, checkoutMode } from "@/lib/billing/config";
import { createBachsCheckout } from "@/lib/billing/bachs";
import { getPricingPolicy } from "@/lib/proxies/pricing";
import { attachCheckout, createPendingDeposit, getOrCreateWallet, settleDeposit } from "@/lib/wallet/service";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const limit = rateLimit(`wallet-topup:${clientIp(request)}`, 10, 10 * 60 * 1000);
  if (!limit.ok) return rateLimitResponse(limit.retryAfterSeconds);
  try {
    const user = await requireUser();
    const body = await request.json() as { amount?: string };
    const policy = await getPricingPolicy();
    const amount = formatScaled(parseMoney(body.amount ?? ""));
    const minimum = policy.currency === "NGN" ? "500.00" : "1.00";
    if (parseMoney(amount) < parseMoney(minimum)) throw new HttpError(400, `Enter at least ${minimum} ${policy.currency}.`);
    if (parseMoney(amount) > parseMoney("5000000")) throw new HttpError(400, "That amount is too large.");
    const wallet = await getOrCreateWallet(user.id, policy.currency);
    if (wallet.currency !== policy.currency) {
      throw new HttpError(409, `This wallet uses ${wallet.currency}.`);
    }
    const mode = checkoutMode();
    if (mode.mode === "test") {
      const txn = await createPendingDeposit({ userId: user.id, amount, currency: wallet.currency, testMode: true });
      await settleDeposit(txn.reference, null);
      return NextResponse.json({ mode: "test", reference: txn.reference, amount, currency: wallet.currency });
    }
    if (!bachsConfigured()) throw new HttpError(503, mode.reason ?? "Card payments are not configured.");
    const txn = await createPendingDeposit({ userId: user.id, amount, currency: wallet.currency, testMode: false });
    const checkout = await createBachsCheckout(request, {
      amount,
      currency: wallet.currency,
      reference: txn.reference,
      email: user.email,
      name: user.name ?? user.email,
      successPath: `/dashboard/wallet/return?reference=${txn.reference}`,
      cancelPath: `/dashboard/wallet/cancelled?reference=${txn.reference}`,
      metadata: { reference: txn.reference, kind: "wallet_deposit" },
    });
    await attachCheckout(txn.reference, checkout.checkoutId);
    return NextResponse.json({ mode: "bachs", checkoutUrl: checkout.checkoutUrl, reference: txn.reference, amount, currency: wallet.currency });
  } catch (error) {
    return jsonError(error);
  }
}
