import { NextResponse } from "next/server";
import { currentUser } from "@/lib/access";
import { assertLessonApi } from "@/lib/academy/access";
import { getModule } from "@/lib/academy/course";
import { saveQuizAttempt } from "@/lib/academy/progress";
import { gradeQuiz, parseAnswerMap } from "@/lib/academy/score";
import { HttpError, jsonError } from "@/lib/http";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(`academy-quiz:${clientIp(req)}`, 30, 10 * 60_000);
    if (!limited.ok) return rateLimitResponse(limited.retryAfterSeconds);

    const body = await req.json().catch(() => null) as { moduleSlug?: unknown; answers?: unknown } | null;
    if (!body || typeof body.moduleSlug !== "string") throw new HttpError(400, "Choose a class quiz.");
    const lesson = getModule(body.moduleSlug);
    if (!lesson) throw new HttpError(404, "That class was not found.");
    const user = await currentUser();
    await assertLessonApi(user?.id ?? null, lesson.slug);

    const answers = parseAnswerMap(body.answers);
    if (!answers) throw new HttpError(400, "Those answers could not be read.");

    const graded = gradeQuiz(lesson.quiz.questions, answers);
    if (graded.missingMcq.length > 0) {
      throw new HttpError(400, "Answer every multiple-choice question before saving.");
    }

    let saved = false;
    if (user) {
      await saveQuizAttempt({
        userId: user.id,
        moduleSlug: lesson.slug,
        correct: graded.correct,
        total: graded.total,
        answers,
      });
      saved = true;
    }

    return NextResponse.json({ saved, correct: graded.correct, total: graded.total });
  } catch (error) {
    return jsonError(error);
  }
}
