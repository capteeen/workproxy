-- Free AI Trainer Course progress.
-- Creates new tables only. Does not alter or drop existing data.
-- RLS is enabled with no policies, matching production: the app connects
-- through Prisma as the database owner, which bypasses RLS.

CREATE TABLE "AcademyLessonProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleSlug" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcademyLessonProgress_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyQuizAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "moduleSlug" TEXT NOT NULL,
    "correct" INTEGER NOT NULL,
    "total" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AcademyQuizAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "AcademyExamAttempt" (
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
);

CREATE UNIQUE INDEX "AcademyLessonProgress_userId_moduleSlug_key" ON "AcademyLessonProgress"("userId", "moduleSlug");
CREATE INDEX "AcademyLessonProgress_userId_idx" ON "AcademyLessonProgress"("userId");
CREATE INDEX "AcademyQuizAttempt_userId_moduleSlug_createdAt_idx" ON "AcademyQuizAttempt"("userId", "moduleSlug", "createdAt");
CREATE INDEX "AcademyExamAttempt_userId_submittedAt_idx" ON "AcademyExamAttempt"("userId", "submittedAt");

ALTER TABLE "AcademyLessonProgress" ADD CONSTRAINT "AcademyLessonProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyQuizAttempt" ADD CONSTRAINT "AcademyQuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AcademyExamAttempt" ADD CONSTRAINT "AcademyExamAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "AcademyLessonProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademyQuizAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademyExamAttempt" ENABLE ROW LEVEL SECURITY;
