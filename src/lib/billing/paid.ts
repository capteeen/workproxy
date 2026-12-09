import { parseMoney } from "@/lib/money";

// GET /v1/checkout-sessions reports a collected payment as payment_status
// "succeeded". checkout.completed uses "paid" for that same fact, and
// "no_payment_required" when the session finished without a charge. status
// "completed" covers both, so a completed session is credited only with a
// collected payment.

export type CheckoutSnapshot = {
  status?: string | null;
  payment_status?: string | null;
  amount?: string | null;
  currency?: string | null;
  reference?: string | null;
  charge?: {
    status?: string | null;
    amount?: string | null;
    amount_paid?: string | null;
    currency?: string | null;
  } | null;
};

export type PaidCheckout = {
  paid: boolean;
  pending: boolean;
  amount: string;
  currency: string;
  reference: string | null;
};

const IN_FLIGHT_PAYMENT = new Set([
  "processing",
  "requires_payment_method",
  "requires_confirmation",
  "requires_action",
]);

const IN_FLIGHT_CHARGE = new Set(["processing", "created", "open"]);

const BLOCKING_CHARGE = new Set([
  "failed",
  "incomplete",
  "underpaid",
  "refunded",
  "partially_refunded",
  "auto_refunded",
  "expired",
  "cancelled",
  "canceled",
]);

function norm(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function lessThan(left: string, right: string): boolean {
  try {
    return parseMoney(left) < parseMoney(right);
  } catch {
    return false;
  }
}

function atLeast(left: string | null | undefined, right: string | null | undefined): boolean {
  if (!left || !right) return false;
  try {
    return parseMoney(left) >= parseMoney(right);
  } catch {
    return false;
  }
}

export function cleanReference(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.trim().split(/[?&#]/, 1)[0]?.trim() ?? "";
  return cleaned || null;
}

export function interpretCheckout(session: CheckoutSnapshot): PaidCheckout {
  const status = norm(session.status);
  const payment = norm(session.payment_status);
  const charge = norm(session.charge?.status);
  const open = status === "open" || status === "";
  const noPayment = payment === "no_payment_required";
  const paymentFailed = payment === "failed" || payment === "canceled" || payment === "cancelled";
  const chargeBlocked = BLOCKING_CHARGE.has(charge);
  const blocked = noPayment || (!open && (paymentFailed || chargeBlocked));
  const paymentCollected = payment === "succeeded" || payment === "paid";
  const acceptedCollected = charge === "accepted" && atLeast(session.charge?.amount_paid, session.amount);
  const chargeCollected = charge === "succeeded" || charge === "overpaid" || acceptedCollected;
  const collected = !blocked && !paymentFailed && !noPayment && (paymentCollected || chargeCollected);
  const paid = status === "completed" && collected;
  const settling = status === "completed" && !paid && !blocked && (
    IN_FLIGHT_PAYMENT.has(payment) || IN_FLIGHT_CHARGE.has(charge)
  );
  const pending = (!paid && !blocked && status !== "completed") || settling;
  const requested = session.amount ?? session.charge?.amount ?? "";
  const received = session.charge?.amount_paid;
  const amount = received && requested && lessThan(received, requested) ? received : requested;
  return {
    paid,
    pending,
    amount,
    currency: (session.currency ?? session.charge?.currency ?? "").toUpperCase(),
    reference: cleanReference(session.reference),
  };
}
