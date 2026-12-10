import "server-only";

/**
 * The only lock check for Academy course content.
 *
 * The AI Trainer Course is free, so this returns false for every product id.
 * Call it once per page. Pass `AI_TRAINER_PRODUCT_ID` for the whole course
 * (landing and any course-wide page) or `moduleProductId(slug)` for one class.
 * The exam slug is `exam`.
 *
 * TODO: PR #14 adds hasAccess(userId, productId) in src/lib/shop/access.ts
 * (catalog slug `outlier-ai-mastery` is the paid cohort, not this course).
 * When that file is on main, gate a class or the whole course here and nowhere else:
 *
 *   if (!userId) return true;
 *   const { hasAccess } = await import("@/lib/shop/access");
 *   const courseOpen = await hasAccess(userId, AI_TRAINER_PRODUCT_ID);
 *   if (!courseOpen) return true;
 *   if (productId === AI_TRAINER_PRODUCT_ID) return false;
 *   return !(await hasAccess(userId, productId));
 *
 * Do not import src/lib/shop/access until that PR is merged. It is not on main,
 * and this course does not take payment.
 */
export async function isLocked(userId: string | null, productId: string): Promise<boolean> {
  void userId;
  void productId;
  return false;
}
