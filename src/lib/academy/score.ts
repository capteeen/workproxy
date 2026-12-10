import type { QuizQuestion } from "./types";

/** Each practical rating task is worth 5 points. The pass rule needs 3 of 5 on each. */
export const WRITTEN_POINT_MAX = 5;
export const WRITTEN_POINT_MINIMUM = 3;

export type AnswerMap = Record<string, number | string>;

export function scoreMcq(correctIndex: number | null, answer: unknown): boolean {
  return typeof answer === "number" && Number.isInteger(answer) && answer === correctIndex;
}

export function parseAnswerMap(value: unknown): AnswerMap | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const out: AnswerMap = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!/^[a-z0-9-]{1,80}$/i.test(key)) return null;
    if (typeof raw === "number" && Number.isInteger(raw) && raw >= 0 && raw < 20) {
      out[key] = raw;
      continue;
    }
    if (typeof raw === "string") {
      const text = raw.trim();
      if (text.length < 1 || text.length > 8000) return null;
      out[key] = text;
      continue;
    }
    return null;
  }
  return out;
}

export function parseWrittenScore(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  if (value < 0 || value > WRITTEN_POINT_MAX) return null;
  return value;
}

export function parseWrittenScoreMap(value: unknown, ids: string[]): Record<string, number> | null {
  if (value == null) return {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const allowed = new Set(ids);
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!allowed.has(key)) return null;
    const score = parseWrittenScore(raw);
    if (score == null) return null;
    out[key] = score;
  }
  return out;
}

export type QuizGrade = {
  correct: number;
  total: number;
  missingMcq: string[];
  results: Array<
    | {
        id: string;
        type: "mcq";
        selected: number | null;
        correct: boolean;
        correctIndex: number;
        explanation: string;
      }
    | {
        id: string;
        type: "written";
        answer: string;
        explanation: string;
        modelAnswer: string;
      }
  >;
};

export function gradeQuiz(questions: QuizQuestion[], answers: AnswerMap): QuizGrade {
  let correct = 0;
  let total = 0;
  const missingMcq: string[] = [];
  const results = questions.map((question) => {
    const answer = answers[question.id];
    if (question.type === "written") {
      return {
        id: question.id,
        type: "written" as const,
        answer: typeof answer === "string" ? answer : "",
        explanation: question.explanation,
        modelAnswer: question.modelAnswer ?? "",
      };
    }
    total += 1;
    const selected = typeof answer === "number" ? answer : null;
    if (selected == null || selected >= question.options.length) missingMcq.push(question.id);
    const right = scoreMcq(question.correctIndex, selected);
    if (right) correct += 1;
    return {
      id: question.id,
      type: "mcq" as const,
      selected,
      correct: right,
      correctIndex: question.correctIndex ?? 0,
      explanation: question.explanation,
    };
  });
  return { correct, total, missingMcq, results };
}

export function examOutcome(input: {
  mcqCorrect: number;
  writtenScores: Array<number | null>;
  passPoints: number;
  writtenMinimum?: number;
}): {
  writtenPoints: number | null;
  totalPoints: number | null;
  passed: boolean | null;
  eachWrittenMeetsMinimum: boolean | null;
} {
  const minimum = input.writtenMinimum ?? WRITTEN_POINT_MINIMUM;
  if (input.writtenScores.some((score) => score == null)) {
    return {
      writtenPoints: null,
      totalPoints: null,
      passed: null,
      eachWrittenMeetsMinimum: null,
    };
  }
  const scores = input.writtenScores as number[];
  const writtenPoints = scores.reduce((sum, score) => sum + score, 0);
  const totalPoints = input.mcqCorrect + writtenPoints;
  const eachWrittenMeetsMinimum = scores.every((score) => score >= minimum);
  return {
    writtenPoints,
    totalPoints,
    passed: totalPoints >= input.passPoints && eachWrittenMeetsMinimum,
    eachWrittenMeetsMinimum,
  };
}

export function examWithinTime(startedAtIso: string | null, limitMinutes: number, now = Date.now()): boolean {
  if (!startedAtIso) return true;
  const started = Date.parse(startedAtIso);
  if (!Number.isFinite(started)) return true;
  const elapsed = now - started;
  if (elapsed < 0) return true;
  const graceMs = 90_000;
  return elapsed <= limitMinutes * 60_000 + graceMs;
}
