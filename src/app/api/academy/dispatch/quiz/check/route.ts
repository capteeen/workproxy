import { NextResponse } from "next/server";
import { currentUser } from "@/lib/access";
import { assertDispatchLessonApi } from "@/lib/dispatch/access";
import { getDispatchModule } from "@/lib/dispatch/course";
import { renderMarkdown } from "@/lib/academy/render";
import { gradeQuiz, parseAnswerMap } from "@/lib/academy/score";
import { HttpError, jsonError } from "@/lib/http";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const limited = rateLimit(`dispatch-check:${clientIp(req)}`, 80, 5 * 60_000);
    if (!limited.ok) return rateLimitResponse(limited.retryAfterSeconds);

    const body = await req.json().catch(() => null) as { moduleSlug?: unknown; questionId?: unknown; answer?: unknown } | null;
    if (!body || typeof body.moduleSlug !== "string" || typeof body.questionId !== "string") {
      throw new HttpError(400, "That question could not be checked.");
    }
    const lesson = getDispatchModule(body.moduleSlug);
    const question = lesson?.quiz.questions.find((item) => item.id === body.questionId);
    if (!lesson || !question) throw new HttpError(404, "That question was not found.");
    const user = await currentUser();
    await assertDispatchLessonApi(user?.id ?? null, lesson.slug);

    const answers = parseAnswerMap({ [question.id]: body.answer });
    if (!answers || !(question.id in answers)) throw new HttpError(400, "Enter an answer before checking.");

    const graded = gradeQuiz([question], answers);
    const result = graded.results[0];
    if (!result) throw new HttpError(400, "That question could not be checked.");

    if (result.type === "mcq") {
      return NextResponse.json({
        type: "mcq",
        correct: result.correct,
        correctIndex: result.correctIndex,
        explanationHtml: renderMarkdown(result.explanation),
      });
    }

    if (result.type === "annotation") {
      return NextResponse.json({
        type: "annotation",
        correct: result.correct,
        pointsEarned: result.pointsEarned,
        pointsPossible: result.pointsPossible,
        iou: result.iou,
        goldBox: result.goldBox,
        explanationHtml: renderMarkdown(result.explanation),
      });
    }

    return NextResponse.json({
      type: "written",
      modelAnswerHtml: renderMarkdown(result.modelAnswer),
      explanationHtml: renderMarkdown(result.explanation),
    });
  } catch (error) {
    return jsonError(error);
  }
}
