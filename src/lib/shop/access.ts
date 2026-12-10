import "server-only";
import { prisma } from "@/lib/prisma";

export async function hasAccess(userId: string, productId: string): Promise<boolean> {
  const grant = await prisma.productPurchase.findFirst({
    where: { userId, productId, paymentStatus: "paid" },
    select: { id: true },
  });
  return grant != null;
}
