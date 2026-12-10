import "server-only";
import { prisma } from "@/lib/prisma";
import type { StoredPlan } from "@/lib/numbers/retail";

export async function loadStoredPlans(): Promise<StoredPlan[]> {
  try {
    const rows = await prisma.numberRetailPlan.findMany({ orderBy: { sortOrder: "asc" } });
    return rows.map((row) => ({
      id: row.id,
      label: row.label,
      amount: row.amount,
      currency: row.currency,
      durationText: row.durationText,
      features: row.features,
    }));
  } catch {
    return [];
  }
}
