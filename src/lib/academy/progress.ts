import "server-only";
import type { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import type { AcademyProgress } from "./types";

export async function readAcademyProgress(userId: string): Promise<AcademyProgress> {
  const [lessons, quizzes, exams] = await Promise.all([
    prisma.academyLessonProgress.findMany({
      where: { userId },
      select: { moduleSlug: true },
    }).catch((error) => {
      console.error("AcademyLessonProgress query failed", error);
      return null;
    }),
    prisma.academyQuizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: { moduleSlug: true, correct: true, total: true },
    }).catch((error) => {
      console.error("AcademyQuizAttempt query failed", error);
      return [];
    }),
    prisma.academyExamAttempt.findMany({
      where: { userId, passed: { not: null } },
      orderBy: { submittedAt: "desc" },
      select: { passed: true, totalPoints: true, mcqCorrect: true, mcqTotal: true },
    }).catch((error) => {
      console.error("AcademyExamAttempt query failed", error);
      return [];
    }),
  ]);

  if (lessons === null) {
    throw new Error("AcademyLessonProgress could not be read");
  }

  const quizBySlug: AcademyProgress["quizzes"] = {};
  for (const quiz of quizzes) {
    if (!quizBySlug[quiz.moduleSlug]) {
      quizBySlug[quiz.moduleSlug] = { correct: quiz.correct, total: quiz.total };
    }
  }

  const passing = exams.find((exam) => exam.passed);
  const latest = passing ?? exams[0] ?? null;

  return {
    completed: lessons.map((lesson) => lesson.moduleSlug),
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

export async function loadViewer(): Promise<{ userId: string | null; progress: AcademyProgress | null }> {
  const user = await currentUser();
  if (!user) return { userId: null, progress: null };
  try {
    return { userId: user.id, progress: await readAcademyProgress(user.id) };
  } catch (error) {
    console.error("Academy progress could not be loaded", error);
    return { userId: user.id, progress: null };
  }
}

export async function saveQuizAttempt(input: {
  userId: string;
  moduleSlug: string;
  correct: number;
  total: number;
  answers: Prisma.InputJsonValue;
}) {
  await prisma.$transaction([
    prisma.academyQuizAttempt.create({
      data: {
        userId: input.userId,
        moduleSlug: input.moduleSlug,
        correct: input.correct,
        total: input.total,
        answers: input.answers,
      },
    }),
    prisma.academyLessonProgress.upsert({
      where: { userId_moduleSlug: { userId: input.userId, moduleSlug: input.moduleSlug } },
      create: { userId: input.userId, moduleSlug: input.moduleSlug },
      update: { completedAt: new Date() },
    }),
  ]);
}

export async function saveExamAttempt(input: {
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
  await prisma.academyExamAttempt.create({
    data: {
      userId: input.userId,
      mcqCorrect: input.mcqCorrect,
      mcqTotal: input.mcqTotal,
      writtenPoints: input.writtenPoints,
      totalPoints: input.totalPoints,
      passed: input.passed,
      passMark: input.passMark,
      withinTime: input.withinTime,
      answers: input.answers,
      startedAt: input.startedAt,
    },
  });
}

export async function markLessonComplete(userId: string, moduleSlug: string) {
  await prisma.academyLessonProgress.upsert({
    where: { userId_moduleSlug: { userId, moduleSlug } },
    create: { userId, moduleSlug },
    update: { completedAt: new Date() },
  });
}
