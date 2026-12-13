import "server-only";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { hasAccess } from "@/lib/shop/access";
import { allClassesCompleted, course, isPreviewLesson, MASTERCLASS_PRODUCT_ID } from "./course";

export type Gate = "open" | "login" | "pay";
export type ExamGate = Gate | "incomplete";

export async function openLesson(userId: string | null, slug: string): Promise<Gate> {
  if (isPreviewLesson(slug)) return "open";
  if (!userId) return "login";
  return (await hasAccess(userId, MASTERCLASS_PRODUCT_ID)) ? "open" : "pay";
}

export async function openExam(userId: string | null, completedSlugs?: Iterable<string>): Promise<ExamGate> {
  if (!userId) return "login";
  const paid = await hasAccess(userId, MASTERCLASS_PRODUCT_ID);
  if (!paid) return "pay";
  const slugs = completedSlugs ?? (
    await prisma.academyLessonProgress.findMany({
      where: { userId },
      select: { moduleSlug: true },
    })
  ).map((row) => row.moduleSlug);
  return allClassesCompleted(slugs) ? "open" : "incomplete";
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
  if (gate === "incomplete") {
    throw new HttpError(
      403,
      `Complete all ${course.modules.length} classes and their quizzes before taking the Final Exam.`,
    );
  }
}
