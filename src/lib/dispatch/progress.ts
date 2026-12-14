import "server-only";
import type { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/access";
import { ensureAcademyTables, isMissingAcademyTableError } from "@/lib/academy/progress";
import type { AcademyProgress } from "@/lib/academy/types";
import { prisma } from "@/lib/prisma";
import { DISPATCH_PRODUCT_ID, DISPATCH_SLUG_PREFIX, dispatchDbSlug, stripDispatchDbSlug } from "./course";

async function withTables<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!isMissingAcademyTableError(error)) throw error;
    await ensureAcademyTables();
    return fn();
  }
}

function isDispatchExamRow(answers: unknown): boolean {
  return Boolean(answers && typeof answers === "object" && (answers as { course?: unknown }).course === DISPATCH_PRODUCT_ID);
}

async function queryDispatchProgress(userId: string): Promise<AcademyProgress> {
  const [lessons, quizzes, exams] = await Promise.all([
    prisma.academyLessonProgress.findMany({
      where: { userId, moduleSlug: { startsWith: DISPATCH_SLUG_PREFIX } },
      select: { moduleSlug: true },
    }),
    prisma.academyQuizAttempt.findMany({
      where: { userId, moduleSlug: { startsWith: DISPATCH_SLUG_PREFIX } },
      orderBy: { createdAt: "desc" },
      select: { moduleSlug: true, correct: true, total: true },
    }),
    prisma.academyExamAttempt.findMany({
      where: { userId, passed: { not: null } },
      orderBy: { submittedAt: "desc" },
      select: { passed: true, totalPoints: true, mcqCorrect: true, mcqTotal: true, answers: true },
    }),
  ]);

  const quizBySlug: AcademyProgress["quizzes"] = {};
  for (const quiz of quizzes) {
    const cleanSlug = stripDispatchDbSlug(quiz.moduleSlug);
    if (cleanSlug && !quizBySlug[cleanSlug]) {
      quizBySlug[cleanSlug] = { correct: quiz.correct, total: quiz.total };
    }
  }

  const dispatchExams = exams.filter((row) => isDispatchExamRow(row.answers));
  const passing = dispatchExams.find((exam) => exam.passed);
  const latest = passing ?? dispatchExams[0] ?? null;

  return {
    completed: lessons
      .map((lesson) => stripDispatchDbSlug(lesson.moduleSlug))
      .filter((slug): slug is string => Boolean(slug)),
    quizzes: quizBySlug,
    exam: latest && latest.passed != null && latest.totalPoints != null
      ? {
          passed: latest.passed,
          totalPoints: latest.totalPoints,
          mcqCorrect: latest.mcqCorrect,
          mcqTotal: latest.mcqTotal,
        }
      : null,
  };
}

export async function readDispatchProgress(userId: string): Promise<AcademyProgress> {
  return withTables(() => queryDispatchProgress(userId));
}

export async function loadDispatchViewer(): Promise<{ userId: string | null; progress: AcademyProgress | null }> {
  const user = await currentUser();
  if (!user) return { userId: null, progress: null };
  try {
    return { userId: user.id, progress: await readDispatchProgress(user.id) };
  } catch (error) {
    console.error("Dispatch Bible progress could not be loaded", error);
    return { userId: user.id, progress: null };
  }
}

export async function saveDispatchQuizAttempt(input: {
  userId: string;
  moduleSlug: string;
  correct: number;
  total: number;
  answers: Prisma.InputJsonValue;
}) {
  const dbSlug = dispatchDbSlug(input.moduleSlug);
  await withTables(() =>
    prisma.$transaction([
      prisma.academyQuizAttempt.create({
        data: {
          userId: input.userId,
          moduleSlug: dbSlug,
          correct: input.correct,
          total: input.total,
          answers: input.answers,
        },
      }),
      prisma.academyLessonProgress.upsert({
        where: { userId_moduleSlug: { userId: input.userId, moduleSlug: dbSlug } },
        create: { userId: input.userId, moduleSlug: dbSlug },
        update: { completedAt: new Date() },
      }),
    ]),
  );
}

export async function saveDispatchExamAttempt(input: {
  userId: string;
  mcqCorrect: number;
  mcqTotal: number;
  writtenPoints: number | null;
  totalPoints: number | null;
  passed: boolean | null;
  passMark: number;
  withinTime: boolean;
  answers: Prisma.InputJsonValue;
  startedAt: Date | null;
}) {
  const taggedAnswers: Prisma.InputJsonValue = {
    course: DISPATCH_PRODUCT_ID,
    ...(typeof input.answers === "object" && input.answers !== null && !Array.isArray(input.answers) ? input.answers : { payload: input.answers }),
  };
  await withTables(() =>
    prisma.academyExamAttempt.create({
      data: {
        userId: input.userId,
        mcqCorrect: input.mcqCorrect,
        mcqTotal: input.mcqTotal,
        writtenPoints: input.writtenPoints,
        totalPoints: input.totalPoints,
        passed: input.passed,
        passMark: input.passMark,
        withinTime: input.withinTime,
        answers: taggedAnswers,
        startedAt: input.startedAt,
      },
    }),
  );
}
