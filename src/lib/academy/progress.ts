import "server-only";
import type { Prisma } from "@prisma/client";
import { currentUser } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import type { AcademyProgress } from "./types";

const ACADEMY_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "AcademyLessonProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleSlug" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcademyLessonProgress_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "AcademyQuizAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleSlug" TEXT NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcademyQuizAttempt_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE TABLE IF NOT EXISTS "AcademyExamAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "mcqCorrect" INTEGER NOT NULL,
    "mcqTotal" INTEGER NOT NULL,
    "writtenPoints" INTEGER,
    "totalPoints" INTEGER,
    "passed" BOOLEAN,
    "passMark" INTEGER NOT NULL,
    "withinTime" BOOLEAN NOT NULL DEFAULT true,
    "answers" JSONB NOT NULL,
    "startedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcademyExamAttempt_pkey" PRIMARY KEY ("id")
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "AcademyLessonProgress_userId_moduleSlug_key" ON "AcademyLessonProgress"("userId", "moduleSlug")`,
  `CREATE INDEX IF NOT EXISTS "AcademyLessonProgress_userId_idx" ON "AcademyLessonProgress"("userId")`,
  `CREATE INDEX IF NOT EXISTS "AcademyQuizAttempt_userId_moduleSlug_createdAt_idx" ON "AcademyQuizAttempt"("userId", "moduleSlug", "createdAt")`,
  `CREATE INDEX IF NOT EXISTS "AcademyExamAttempt_userId_submittedAt_idx" ON "AcademyExamAttempt"("userId", "submittedAt")`,
  `DO $$ BEGIN
    ALTER TABLE "AcademyLessonProgress" ADD CONSTRAINT "AcademyLessonProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
    ALTER TABLE "AcademyQuizAttempt" ADD CONSTRAINT "AcademyQuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `DO $$ BEGIN
    ALTER TABLE "AcademyExamAttempt" ADD CONSTRAINT "AcademyExamAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `ALTER TABLE "AcademyLessonProgress" ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE "AcademyQuizAttempt" ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE "AcademyExamAttempt" ENABLE ROW LEVEL SECURITY`,
];

let ensurePromise: Promise<void> | null = null;

export function isMissingAcademyTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as {
    code?: unknown;
    message?: unknown;
    cause?: { code?: unknown; message?: unknown };
    meta?: { driverAdapterError?: { cause?: { originalCode?: unknown; code?: unknown; message?: unknown } } };
  };
  const codes = [
    err.code,
    err.cause?.code,
    err.meta?.driverAdapterError?.cause?.code,
    err.meta?.driverAdapterError?.cause?.originalCode,
  ];
  if (codes.some((code) => code === "P2021" || code === "42P01")) return true;
  const msg = `${typeof err.message === "string" ? err.message : ""} ${typeof err.cause?.message === "string" ? err.cause.message : ""}`;
  return /Academy(?:LessonProgress|QuizAttempt|ExamAttempt)/i.test(msg) && /does not exist/i.test(msg);
}

/**
 * Ensures the Academy progress tables exist when production migrations have not
 * yet created them. Statements mirror 20261210_academy_ai_trainer/migration.sql
 * and are idempotent.
 */
export async function ensureAcademyTables(): Promise<void> {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      for (const sql of ACADEMY_DDL) {
        await prisma.$executeRawUnsafe(sql);
      }
    })().catch((error) => {
      ensurePromise = null;
      throw error;
    });
  }
  await ensurePromise;
}

async function withAcademyTables<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (!isMissingAcademyTableError(error)) throw error;
    console.warn("Academy tables missing in database; bootstrapping schema automatically.");
    await ensureAcademyTables();
    return fn();
  }
}

async function queryAcademyProgress(userId: string): Promise<AcademyProgress> {
  const [lessons, quizzes, exams] = await Promise.all([
    prisma.academyLessonProgress.findMany({
      where: { userId, NOT: { moduleSlug: { startsWith: "dispatch:" } } },
      select: { moduleSlug: true },
    }),
    prisma.academyQuizAttempt.findMany({
      where: { userId, NOT: { moduleSlug: { startsWith: "dispatch:" } } },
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
    if (!quizBySlug[quiz.moduleSlug]) {
      quizBySlug[quiz.moduleSlug] = { correct: quiz.correct, total: quiz.total };
    }
  }

  const aiExams = exams.filter(
    (row) => !(row.answers && typeof row.answers === "object" && (row.answers as { course?: unknown }).course === "dispatch-bible"),
  );
  const passing = aiExams.find((exam) => exam.passed);
  const latest = passing ?? aiExams[0] ?? null;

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

export async function readAcademyProgress(userId: string): Promise<AcademyProgress> {
  return withAcademyTables(() => queryAcademyProgress(userId));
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
  await withAcademyTables(() =>
    prisma.$transaction([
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
    ]),
  );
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
  await withAcademyTables(() =>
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
        answers: input.answers,
        startedAt: input.startedAt,
      },
    }),
  );
}

export async function markLessonComplete(userId: string, moduleSlug: string) {
  await withAcademyTables(() =>
    prisma.academyLessonProgress.upsert({
      where: { userId_moduleSlug: { userId, moduleSlug } },
      create: { userId, moduleSlug },
      update: { completedAt: new Date() },
    }),
  );
}
