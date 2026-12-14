import "server-only";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { hasAccess } from "@/lib/shop/access";
import { ensureAcademyTables, isMissingAcademyTableError } from "@/lib/academy/progress";
import type { ExamGate, Gate } from "@/lib/academy/access";
import {
  DISPATCH_PRODUCT_ID,
  DISPATCH_SLUG_PREFIX,
  allDispatchClassesCompleted,
  dispatchCourse,
  isDispatchPreviewLesson,
  stripDispatchDbSlug,
} from "./course";

export async function openDispatchLesson(userId: string | null, slug: string): Promise<Gate> {
  if (isDispatchPreviewLesson(slug)) return "open";
  if (!userId) return "login";
  try {
    return (await hasAccess(userId, DISPATCH_PRODUCT_ID)) ? "open" : "pay";
  } catch (error) {
    console.error("Dispatch Bible lesson access check failed", error);
    return "pay";
  }
}

export async function openDispatchExam(userId: string | null, completedSlugs?: Iterable<string>): Promise<ExamGate> {
  if (!userId) return "login";
  let paid = false;
  try {
    paid = await hasAccess(userId, DISPATCH_PRODUCT_ID);
  } catch (error) {
    console.error("Dispatch Bible exam access check failed", error);
    return "pay";
  }
  if (!paid) return "pay";

  let slugs: Iterable<string>;
  if (completedSlugs !== undefined) {
    slugs = completedSlugs;
  } else {
    const querySlugs = async () => {
      const rows = await prisma.academyLessonProgress.findMany({
        where: { userId, moduleSlug: { startsWith: DISPATCH_SLUG_PREFIX } },
        select: { moduleSlug: true },
      });
      return rows
        .map((row) => stripDispatchDbSlug(row.moduleSlug))
        .filter((slug): slug is string => Boolean(slug));
    };
    try {
      slugs = await querySlugs();
    } catch (error) {
      if (isMissingAcademyTableError(error)) {
        try {
          await ensureAcademyTables();
          slugs = await querySlugs();
        } catch (retryError) {
          console.error("Dispatch Bible exam completion check failed after table bootstrap", retryError);
          return "incomplete";
        }
      } else {
        console.error("Dispatch Bible exam completion check failed", error);
        return "incomplete";
      }
    }
  }
  return allDispatchClassesCompleted(slugs) ? "open" : "incomplete";
}

export async function assertDispatchLessonApi(userId: string | null, slug: string): Promise<void> {
  const gate = await openDispatchLesson(userId, slug);
  if (gate === "login") throw new HttpError(401, "Sign in required.");
  if (gate === "pay") throw new HttpError(403, "Buy The Dispatch Bible to open this chapter.");
}

export async function assertDispatchExamApi(userId: string | null): Promise<void> {
  const gate = await openDispatchExam(userId);
  if (gate === "login") throw new HttpError(401, "Sign in required.");
  if (gate === "pay") throw new HttpError(403, "Buy The Dispatch Bible to sit the certification exam.");
  if (gate === "incomplete") {
    throw new HttpError(
      403,
      `Complete all ${dispatchCourse.modules.length} chapters and their quizzes before taking The Dispatch Bible Certification Exam.`,
    );
  }
}
