import "server-only";
import { prisma } from "@/lib/prisma";
import { HttpError } from "@/lib/http";
import type { InboundMessage } from "@/lib/numbers/suppliers/contract";
import { supplierById } from "@/lib/numbers/suppliers";

export async function listInboundMessagesForUser(
  userId: string,
  numberId: string,
): Promise<{
  e164: string;
  supported: boolean;
  expired: boolean;
  messages: InboundMessage[];
  refreshedAt: string;
}> {
  const row = await prisma.virtualNumber.findFirst({
    where: { id: numberId, userId },
  });
  if (!row) throw new HttpError(404, "That number was not found.");
  if (row.demo || row.paymentStatus !== "PAID" || !row.e164) {
    throw new HttpError(409, "This number is not active yet.");
  }
  const now = new Date();
  const expired = row.status === "EXPIRED" || Boolean(row.expiresAt && row.expiresAt <= now);
  if (expired) {
    return {
      e164: row.e164,
      supported: true,
      expired: true,
      messages: [],
      refreshedAt: now.toISOString(),
    };
  }

  const supplier = supplierById(row.supplierId);
  if (!supplier.configured() || typeof supplier.messages !== "function") {
    return {
      e164: row.e164,
      supported: false,
      expired: false,
      messages: [],
      refreshedAt: now.toISOString(),
    };
  }

  const messages = await supplier.messages({
    e164: row.e164,
    since: row.createdAt,
    until: row.expiresAt ?? undefined,
    limit: 30,
  });

  return {
    e164: row.e164,
    supported: true,
    expired: false,
    messages,
    refreshedAt: now.toISOString(),
  };
}

export async function releaseExpiredNumbers(now = new Date()): Promise<{
  checked: number;
  released: number;
  held: number;
}> {
  const expiredRows = await prisma.virtualNumber.findMany({
    where: {
      status: "ACTIVE",
      demo: false,
      expiresAt: { lte: now },
    },
    take: 50,
    orderBy: { expiresAt: "asc" },
  });

  let released = 0;
  let held = 0;

  for (const row of expiredRows) {
    if (!row.supplierNumberId) {
      await prisma.virtualNumber.update({
        where: { id: row.id },
        data: { status: "EXPIRED" },
      });
      released += 1;
      continue;
    }

    const supplier = supplierById(row.supplierId);
    if (!supplier.configured() || typeof supplier.release !== "function") {
      continue;
    }

    try {
      const outcome = await supplier.release({ supplierNumberId: row.supplierNumberId });
      if (outcome.ok) {
        await prisma.virtualNumber.update({
          where: { id: row.id },
          data: { status: "EXPIRED" },
        });
        released += 1;
      } else if (outcome.held) {
        held += 1;
      }
    } catch {
      // Leave row ACTIVE so the next daily cron run retries the supplier DELETE.
    }
  }

  return { checked: expiredRows.length, released, held };
}
