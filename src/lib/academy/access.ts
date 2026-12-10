import "server-only";
import { HttpError } from "@/lib/http";
import { hasAccess } from "@/lib/shop/access";
import { isPreviewLesson, MASTERCLASS_PRODUCT_ID } from "./course";

export type Gate = "open" | "login" | "pay";

export async function openLesson(userId: string | null, slug: string): Promise<Gate> {
  if (isPreviewLesson(slug)) return "open";
  if (!userId) return "login";
  return (await hasAccess(userId, MASTERCLASS_PRODUCT_ID)) ? "open" : "pay";
}

export async function openExam(userId: string | null): Promise<Gate> {
  if (!userId) return "login";
  return (await hasAccess(userId, MASTERCLASS_PRODUCT_ID)) ? "open" : "pay";
}

export async function assertLessonApi(userId: string | null, slug: string): Promise<void> {
  const gate = await openLesson(userId, slug);
  if (gate === "login") throw new HttpError(401, "Sign in required.");
  if (gate === "pay") throw new HttpError(403, "Buy the AI Training Master Class to open this class.");
}

export async function assertExamApi(userId: string | null): Promise<void> {
  const gate = await openExam(userId);
  if (gate === "login") throw new HttpError(401, "Sign in required.");
  if (gate === "pay") throw new HttpError(403, "Buy the AI Training Master Class to sit the exam.");
}
