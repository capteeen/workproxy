import { redirect } from "next/navigation";
import { confirmReturnedCheckout } from "@/lib/billing/events";
import { currentUser } from "@/lib/access";
import { MASTERCLASS_PRODUCT_ID } from "@/lib/academy/course";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ShopReturnPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ checkout_id?: string }>;
}) {
  const [{ reference }, query] = await Promise.all([params, searchParams]);
  const purchase = await prisma.productPurchase.findUnique({
    where: { reference },
    select: { productId: true },
  }).catch(() => null);
  const destination = purchase?.productId === MASTERCLASS_PRODUCT_ID ? "/academy" : "/shop/purchases";
  const user = await currentUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(destination)}`);
  await confirmReturnedCheckout({ reference, checkoutId: query.checkout_id }).catch(() => undefined);
  redirect(destination);
}
