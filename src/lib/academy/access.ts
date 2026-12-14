import "server-only";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { hasAccess } from "@/lib/shop/access";
import { allClassesCompleted, course, isPreviewLesson, MASTERCLASS_PRODUCT_ID } from "./course";
import { ensureAcademyTables, isMissingAcademyTableError } from "./progress";

export type Gate = "open" | "login" | "pay";
export type ExamGate = Gate | "incomplete";

export async function openLesson(userId: string | null, slug: string): Promise<Gate> {
  if (isPreviewLesson(slug)) return "open";
  if (!userId) return "login";
  try {
    return (await hasAccess(userId, MASTERCLASS_PRODUCT_ID)) ? "open" : "pay";
  } catch (error) {
    console.error("Academy lesson access check failed", error);
    return "pay";
  }
}

export async function openExam(userId: string | null, completedSlugs?: Iterable<string>): Promise<ExamGate> {
  if (!userId) return "login";
  let paid = false;
  try {
    paid = await hasAccess(userId, MASTERCLASS_PRODUCT_ID);
  } catch (error) {
    console.error("Academy exam access check failed", error);
    return "pay";
  }
  if (!paid) return "pay";
  let slugs: Iterable<string>;
  if (completedSlugs !== undefined) {
    slugs = completedSlugs;
  } else {
    try {
      const rows = await prisma.academyLessonProgress.findMany({
        where: { userId },
        select: { moduleSlug: true },
      });
      slugs = rows.map((row) => row.moduleSlug);
    } catch (error) {
      if (isMissingAcademyTableError(error)) {
        try {
          await ensureAcademyTables();
          const rows = await prisma.academyLessonProgress.findMany({
            where: { userId },
            select: { moduleSlug: true },
          });
          slugs = rows.map((row) => row.moduleSlug);
        } catch (retryError) {
          console.error("Academy exam completion check failed after table bootstrap", retryError);
          return "incomplete";
        }
      } else {
        console.error("Academy exam completion check failed", error);
        return "incomplete";
      }
    }
  }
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
