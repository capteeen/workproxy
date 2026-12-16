import "server-only";
import { prisma } from "@/lib/prisma";
import {
  CV_PRODUCT_ID,
  computeCvCredits,
  type CvCreditSummary,
} from "./payment";

const CV_CREDIT_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "CvCreditUsage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mode" TEXT NOT NULL,
    "target" TEXT NOT NULL DEFAULT '',
    "model" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CvCreditUsage_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE INDEX IF NOT EXISTS "CvCreditUsage_userId_createdAt_idx" ON "CvCreditUsage"("userId", "createdAt")`,
  `DO $$ BEGIN
    ALTER TABLE "CvCreditUsage" ADD CONSTRAINT "CvCreditUsage_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `ALTER TABLE "CvCreditUsage" ENABLE ROW LEVEL SECURITY`,
];

let ensurePromise: Promise<void> | null = null;

function isMissingCreditTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    code?: unknown;
    message?: unknown;
    cause?: { code?: unknown; message?: unknown };
  };
  const code = String(err.code ?? err.cause?.code ?? "");
  const msg = String(err.message ?? err.cause?.message ?? "");
  if (code === "P2021" || code === "42P01") return true;
  return /CvCreditUsage/i.test(msg) && /does not exist|relation/i.test(msg);
}

async function ensureCreditTable(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      for (const stmt of CV_CREDIT_DDL) {
        await prisma.$executeRawUnsafe(stmt);
      }
    })().catch((err) => {
      ensurePromise = null;
      throw err;
    });
  }
  await ensurePromise;
}

async function withCreditTable<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!isMissingCreditTableError(error)) throw error;
    await ensureCreditTable();
    return run();
  }
}

async function countUsedCredits(userId: string): Promise<number> {
  return withCreditTable(async () => {
    const rows = await prisma.$queryRaw<Array<{ count: bigint | number | string }>>`
      SELECT COUNT(*)::bigint AS "count"
      FROM "CvCreditUsage"
      WHERE "userId" = ${userId}
    `;
    return Number(rows[0]?.count ?? 0);
  });
}

export async function getCvCreditSummary(userId: string): Promise<CvCreditSummary> {
  const purchasedPacks = await prisma.productPurchase.count({
    where: { userId, productId: CV_PRODUCT_ID, paymentStatus: "paid" },
  });
  if (purchasedPacks === 0) {
    return computeCvCredits(0, 0);
  }
  let usedCredits = 0;
  try {
    usedCredits = await countUsedCredits(userId);
  } catch {
    usedCredits = 0;
  }
  return computeCvCredits(purchasedPacks, usedCredits);
}

export async function recordCvCreditUsage(
  userId: string,
  meta: { mode: string; target: string; model: string },
): Promise<CvCreditSummary> {
  const id = crypto.randomUUID();
  const mode = meta.mode.slice(0, 32);
  const target = meta.target.slice(0, 120);
  const model = meta.model.slice(0, 120);
  await withCreditTable(async () => {
    await prisma.$executeRaw`
      INSERT INTO "CvCreditUsage" ("id", "userId", "mode", "target", "model")
      VALUES (${id}, ${userId}, ${mode}, ${target}, ${model})
    `;
  });
  return getCvCreditSummary(userId);
}
