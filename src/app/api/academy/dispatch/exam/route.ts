import { NextResponse } from "next/server";
import { currentUser } from "@/lib/access";
import { assertDispatchExamApi } from "@/lib/dispatch/access";
import { dispatchCourse } from "@/lib/dispatch/course";
import { saveDispatchExamAttempt } from "@/lib/dispatch/progress";
import { renderMarkdown } from "@/lib/academy/render";
import {
  examOutcome,
  examWithinTime,
  gradeQuiz,
  parseAnswerMap,
  parseWrittenScoreMap,
  WRITTEN_POINT_MAX,
  WRITTEN_POINT_MINIMUM,
} from "@/lib/academy/score";
import type { ExamGrade } from "@/lib/academy/types";
import { HttpError, jsonError } from "@/lib/http";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";

function parseStartedAt(value: unknown): Date | null {
  if (typeof value !== "string") return null;
  const time = Date.parse(value);
  if (!Number.isFinite(time)) return null;
  const elapsed = Date.now() - time;
  if (elapsed < -60_000 || elapsed > 24 * 60 * 60 * 1000) return null;
  return new Date(time);
}

export async function POST(req: Request) {
  try {
    const limited = rateLimit(`dispatch-exam:${clientIp(req)}`, 20, 10 * 60_000);
    if (!limited.ok) return rateLimitResponse(limited.retryAfterSeconds);

    const body = await req.json().catch(() => null) as {
      answers?: unknown;
      writtenScores?: unknown;
      startedAt?: unknown;
    } | null;
    if (!body) throw new HttpError(400, "The exam could not be read.");
    const user = await currentUser();
    await assertDispatchExamApi(user?.id ?? null);

    const answers = parseAnswerMap(body.answers);
    if (!answers) throw new HttpError(400, "Those answers could not be read.");

    const exam = dispatchCourse.finalExam;
    const writtenIds = exam.questions.filter((question) => question.type === "written").map((question) => question.id);
    const writtenScores = parseWrittenScoreMap(body.writtenScores, writtenIds);
    if (!writtenScores) throw new HttpError(400, "Score each practical task from 0 to 5.");

    const graded = gradeQuiz(exam.questions, answers);
    const scores = writtenIds.map((id) => (Object.prototype.hasOwnProperty.call(writtenScores, id) ? writtenScores[id] : null));
    const outcome = examOutcome({
      mcqCorrect: graded.objectivePoints,
      writtenScores: scores,
      passPoints: exam.passMark.passPoints,
    });
    const startedAt = parseStartedAt(body.startedAt);
    const withinTime = examWithinTime(startedAt ? startedAt.toISOString() : null, exam.timeLimitMinutes);

    const ready = outcome.passed != null;
    let saved = false;
    if (user && ready) {
      await saveDispatchExamAttempt({
        userId: user.id,
        mcqCorrect: graded.objectivePoints,
        mcqTotal: graded.objectivePossible,
        writtenPoints: outcome.writtenPoints,
        totalPoints: outcome.totalPoints,
        passed: outcome.passed,
        passMark: exam.passMark.passPoints,
        withinTime,
        answers: { answers, writtenScores },
        startedAt,
      });
      saved = true;
    }

    const payload: ExamGrade = {
      saved,
      mcqCorrect: graded.correct,
      mcqTotal: graded.total,
      annotationPoints: graded.annotationPoints,
      annotationPossible: graded.annotationPossible,
      objectivePoints: graded.objectivePoints,
      objectivePossible: graded.objectivePossible,
      mcq: graded.results.flatMap((result) => result.type === "mcq" ? [{
        id: result.id,
        selected: result.selected,
        correct: result.correct,
        correctIndex: result.correctIndex,
        explanationHtml: renderMarkdown(result.explanation),
      }] : []),
      annotations: graded.results.flatMap((result) => result.type === "annotation" ? [{
        id: result.id,
        mode: result.mode,
        correct: result.correct,
        pointsEarned: result.pointsEarned,
        pointsPossible: result.pointsPossible,
        iou: result.iou,
        minIou: result.minIou,
        studentBox: result.studentBox,
        studentPoint: result.studentPoint,
        goldBox: result.goldBox,
        explanationHtml: renderMarkdown(result.explanation),
      }] : []),
      written: graded.results.flatMap((result) => result.type === "written" ? [{
        id: result.id,
        modelAnswerHtml: renderMarkdown(result.modelAnswer),
        explanationHtml: renderMarkdown(result.explanation),
      }] : []),
      writtenPoints: outcome.writtenPoints,
      totalPoints: outcome.totalPoints,
      passed: outcome.passed,
      withinTime,
      rule: exam.passMark.rule,
      passPoints: exam.passMark.passPoints,
      totalPossible: exam.passMark.totalPoints,
      perTaskMinimum: WRITTEN_POINT_MINIMUM,
      perTaskMax: WRITTEN_POINT_MAX,
    };

    return NextResponse.json(payload);
  } catch (error) {
    return jsonError(error);
  }
}
