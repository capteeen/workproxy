import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { formatScaled, moneyAdd, moneySub, parseMoney } from "@/lib/money";
import { HttpError } from "@/lib/http";
import { decideDeposit } from "@/lib/wallet/decision";

type Db = Prisma.TransactionClient;

export async function getOrCreateWallet(userId: string, currency: string) {
  const existing = await prisma.wallet.findUnique({ where: { userId } });
  if (existing) return existing;
  try {
    return await prisma.wallet.create({
      data: { userId, currency, balance: "0.00", updatedAt: new Date() },
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return prisma.wallet.findUniqueOrThrow({ where: { userId } });
    }
    throw error;
  }
}

export async function listTransactions(userId: string, take = 50) {
  return prisma.walletTransaction.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take,
  });
}

export async function createPendingDeposit(input: { userId: string; amount: string; currency: string; testMode: boolean }) {
  const amount = formatScaled(parseMoney(input.amount));
  const wallet = await getOrCreateWallet(input.userId, input.currency);
  if (wallet.currency !== input.currency) {
    throw new HttpError(409, `This wallet uses ${wallet.currency}. Add money in that currency.`);
  }
  return prisma.walletTransaction.create({
    data: {
      walletId: wallet.id,
      userId: input.userId,
      kind: "DEPOSIT",
      direction: "CREDIT",
      product: "wallet",
      amount,
      currency: input.currency,
      description: input.testMode ? "Test wallet top-up" : "Wallet top-up",
      status: "PENDING",
      reference: `wal_${crypto.randomUUID()}`,
      testMode: input.testMode,
    },
  });
}

export async function attachCheckout(reference: string, checkoutId: string) {
  await prisma.walletTransaction.update({ where: { reference }, data: { checkoutId } });
}

export async function settleDeposit(reference: string, checkoutId: string | null): Promise<"posted" | "duplicate" | "missing" | "blocked"> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      return await prisma.$transaction(async (tx) => {
        const txn = await tx.walletTransaction.findUnique({ where: { reference } });
        if (!txn) return "missing";
        if (txn.status === "POSTED") return "duplicate";
        if (txn.status !== "PENDING" && txn.status !== "EXPIRED") return "blocked";
        const wallet = await tx.wallet.findUnique({ where: { id: txn.walletId } });
        if (!wallet) return "missing";
        const next = moneyAdd(wallet.balance, txn.amount);
        const claimed = await tx.walletTransaction.updateMany({
          where: { id: txn.id, status: { in: ["PENDING", "EXPIRED"] } },
          data: {
            status: "POSTED",
            balanceAfter: next,
            postedAt: new Date(),
            checkoutId: checkoutId ?? txn.checkoutId,
          },
        });
        if (claimed.count !== 1) return "duplicate";
        const bumped = await tx.wallet.updateMany({
          where: { id: wallet.id, balance: wallet.balance },
          data: { balance: next },
        });
        if (bumped.count !== 1) throw new Error("BALANCE_CONFLICT");
        return "posted";
      });
    } catch (error) {
      if (error instanceof Error && error.message === "BALANCE_CONFLICT") continue;
      throw error;
    }
  }
  throw new Error("Could not update the wallet.");
}

export async function applyVerifiedDeposit(reference: string, paid: { paid: boolean; amount: string; currency: string }, checkoutId: string | null) {
  const txn = await prisma.walletTransaction.findUnique({ where: { reference } });
  const decision = decideDeposit(txn, paid);
  if (decision === "duplicate") return "duplicate" as const;
  if (decision === "hold") {
    await prisma.walletTransaction.updateMany({
      where: { reference, status: "PENDING" },
      data: { status: "HELD", heldReason: `Payment ${paid.amount} ${paid.currency} does not match this top-up.` },
    });
    return "held" as const;
  }
  if (decision !== "post") return "rejected" as const;
  return settleDeposit(reference, checkoutId);
}

export async function expireDeposit(reference: string) {
  await prisma.walletTransaction.updateMany({
    where: { reference, status: "PENDING" },
    data: { status: "EXPIRED" },
  });
}

export async function debitWallet(tx: Db, input: {
  userId: string;
  amount: string;
  currency: string;
  product: string;
  kind: string;
  description: string;
  reference: string;
  externalType?: string;
  externalId?: string;
  testMode?: boolean;
}): Promise<{ id: string; balanceAfter: string }> {
  const existing = await tx.walletTransaction.findUnique({ where: { reference: input.reference } });
  if (existing?.status === "POSTED" && existing.direction === "DEBIT") {
    return { id: existing.id, balanceAfter: existing.balanceAfter ?? "0.00" };
  }
  const wallet = await tx.wallet.findUnique({ where: { userId: input.userId } });
  if (!wallet) throw new HttpError(402, "Fund your wallet before paying.");
  if (wallet.currency !== input.currency) {
    throw new HttpError(409, `This wallet is in ${wallet.currency}, and this price is in ${input.currency}.`);
  }
  const amount = formatScaled(parseMoney(input.amount));
  if (parseMoney(wallet.balance) < parseMoney(amount)) {
    throw new HttpError(402, "Your wallet does not have enough for this. Add money and try again.");
  }
  const next = moneySub(wallet.balance, amount);
  const bumped = await tx.wallet.updateMany({
    where: { id: wallet.id, balance: wallet.balance },
    data: { balance: next },
  });
  if (bumped.count !== 1) throw new HttpError(409, "The wallet changed while paying. Try again.");
  const row = await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      userId: input.userId,
      kind: input.kind,
      direction: "DEBIT",
      product: input.product,
      amount,
      currency: input.currency,
      balanceAfter: next,
      description: input.description,
      status: "POSTED",
      reference: input.reference,
      externalType: input.externalType,
      externalId: input.externalId,
      testMode: input.testMode ?? false,
      postedAt: new Date(),
    },
  });
  return { id: row.id, balanceAfter: next };
}

export async function creditWallet(input: {
  userId: string;
  amount: string;
  currency: string;
  product: string;
  kind: string;
  description: string;
  reference: string;
  externalType?: string;
  externalId?: string;
  testMode?: boolean;
}) {
  const existing = await prisma.walletTransaction.findUnique({ where: { reference: input.reference } });
  if (existing?.status === "POSTED") return existing;
  const wallet = await getOrCreateWallet(input.userId, input.currency);
  const amount = formatScaled(parseMoney(input.amount));
  return prisma.$transaction(async (tx) => {
    const again = await tx.walletTransaction.findUnique({ where: { reference: input.reference } });
    if (again?.status === "POSTED") return again;
    const current = await tx.wallet.findUniqueOrThrow({ where: { id: wallet.id } });
    const balanceAfter = moneyAdd(current.balance, amount);
    const bumped = await tx.wallet.updateMany({
      where: { id: current.id, balance: current.balance },
      data: { balance: balanceAfter },
    });
    if (bumped.count !== 1) throw new Error("BALANCE_CONFLICT");
    return tx.walletTransaction.create({
      data: {
        walletId: current.id,
        userId: input.userId,
        kind: input.kind,
        direction: "CREDIT",
        product: input.product,
        amount,
        currency: input.currency,
        balanceAfter,
        description: input.description,
        status: "POSTED",
        reference: input.reference,
        externalType: input.externalType,
        externalId: input.externalId,
        testMode: input.testMode ?? false,
        postedAt: new Date(),
      },
    });
  }).catch(async (error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return prisma.walletTransaction.findUniqueOrThrow({ where: { reference: input.reference } });
    }
    throw error;
  });
}

export function toTxnView(row: {
  id: string;
  kind: string;
  direction: string;
  product: string;
  amount: string;
  currency: string;
  description: string;
  status: string;
  testMode: boolean;
  createdAt: Date;
}) {
  return {
    id: row.id,
    kind: row.kind,
    direction: row.direction,
    product: row.product,
    amount: row.amount,
    currency: row.currency,
    description: row.description,
    status: row.status,
    testMode: row.testMode,
    createdAt: row.createdAt.toISOString(),
  };
}
