import type { AnnotationAnswer, NormalizedBox, NormalizedPoint, QuizQuestion } from "./types";

/** Each practical rating task is worth 5 points. The pass rule needs 3 of 5 on each. */
export const WRITTEN_POINT_MAX = 5;
export const WRITTEN_POINT_MINIMUM = 3;
export const DEFAULT_MIN_IOU = 0.58;

export type AnswerValue = number | string | AnnotationAnswer;
export type AnswerMap = Record<string, AnswerValue>;

export function scoreMcq(correctIndex: number | null, answer: unknown): boolean {
  return typeof answer === "number" && Number.isInteger(answer) && answer === correctIndex;
}

function isUnitNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

export function parseAnnotationAnswer(value: unknown): AnnotationAnswer | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const raw = value as { kind?: unknown; box?: unknown; point?: unknown };
  if (raw.kind === "bbox" && Array.isArray(raw.box) && raw.box.length === 4 && raw.box.every(isUnitNumber)) {
    const [x, y, w, h] = raw.box;
    if (w <= 0.005 || h <= 0.005 || x + w > 1.001 || y + h > 1.001) return null;
    return {
      kind: "bbox",
      box: [x, y, Math.min(w, 1 - x), Math.min(h, 1 - y)],
    };
  }
  if (raw.kind === "point" && Array.isArray(raw.point) && raw.point.length === 2 && raw.point.every(isUnitNumber)) {
    return { kind: "point", point: [raw.point[0], raw.point[1]] };
  }
  return null;
}

export function computeBoxIoU(a: NormalizedBox, b: NormalizedBox): number {
  const ax2 = a[0] + a[2];
  const ay2 = a[1] + a[3];
  const bx2 = b[0] + b[2];
  const by2 = b[1] + b[3];

  const ix1 = Math.max(a[0], b[0]);
  const iy1 = Math.max(a[1], b[1]);
  const ix2 = Math.min(ax2, bx2);
  const iy2 = Math.min(ay2, by2);

  const iw = Math.max(0, ix2 - ix1);
  const ih = Math.max(0, iy2 - iy1);
  const inter = iw * ih;
  if (inter <= 0) return 0;

  const union = a[2] * a[3] + b[2] * b[3] - inter;
  if (union <= 0) return 0;
  return Math.min(1, Math.max(0, inter / union));
}

export function pointInsideBox(point: NormalizedPoint, box: NormalizedBox): boolean {
  const [px, py] = point;
  const [bx, by, bw, bh] = box;
  return px >= bx && px <= bx + bw && py >= by && py <= by + bh;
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
      if (text.length === 0) continue;
      if (text.length > 8000) return null;
      out[key] = text;
      continue;
    }
    const annotation = parseAnnotationAnswer(raw);
    if (annotation) {
      out[key] = annotation;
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
  /** MCQ count correct (1 pt each). */
  correct: number;
  /** MCQ count total (1 pt each). */
  total: number;
  /** Points earned across interactive image annotation tasks. */
  annotationPoints: number;
  /** Points possible across interactive image annotation tasks. */
  annotationPossible: number;
  /** Combined auto-graded objective points (MCQs + interactive annotations). */
  objectivePoints: number;
  /** Combined auto-graded objective points possible. */
  objectivePossible: number;
  missingMcq: string[];
  missingAnnotation: string[];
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
        type: "annotation";
        mode: "bbox" | "point";
        correct: boolean;
        pointsEarned: number;
        pointsPossible: number;
        iou: number | null;
        minIou: number | null;
        studentBox: NormalizedBox | null;
        studentPoint: NormalizedPoint | null;
        goldBox: NormalizedBox;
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
  let annotationPoints = 0;
  let annotationPossible = 0;
  const missingMcq: string[] = [];
  const missingAnnotation: string[] = [];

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

    if (question.type === "annotation" && question.annotation) {
      const spec = question.annotation;
      const pts = spec.points;
      annotationPossible += pts;
      const parsed = parseAnnotationAnswer(answer);
      if (!parsed || parsed.kind !== spec.mode) {
        missingAnnotation.push(question.id);
        return {
          id: question.id,
          type: "annotation" as const,
          mode: spec.mode,
          correct: false,
          pointsEarned: 0,
          pointsPossible: pts,
          iou: spec.mode === "bbox" ? 0 : null,
          minIou: spec.mode === "bbox" ? (spec.minIou ?? DEFAULT_MIN_IOU) : null,
          studentBox: null,
          studentPoint: null,
          goldBox: spec.goldBox,
          explanation: question.explanation,
        };
      }

      if (spec.mode === "bbox" && parsed.kind === "bbox") {
        const minIou = spec.minIou ?? DEFAULT_MIN_IOU;
        const iou = computeBoxIoU(parsed.box, spec.goldBox);
        const right = iou >= minIou;
        const earned = right ? pts : 0;
        annotationPoints += earned;
        return {
          id: question.id,
          type: "annotation" as const,
          mode: "bbox" as const,
          correct: right,
          pointsEarned: earned,
          pointsPossible: pts,
          iou: Math.round(iou * 1000) / 1000,
          minIou,
          studentBox: parsed.box,
          studentPoint: null,
          goldBox: spec.goldBox,
          explanation: question.explanation,
        };
      }

      const pt = parsed.kind === "point" ? parsed.point : ([0, 0] as NormalizedPoint);
      const right = pointInsideBox(pt, spec.goldBox);
      const earned = right ? pts : 0;
      annotationPoints += earned;
      return {
        id: question.id,
        type: "annotation" as const,
        mode: "point" as const,
        correct: right,
        pointsEarned: earned,
        pointsPossible: pts,
        iou: null,
        minIou: null,
        studentBox: null,
        studentPoint: pt,
        goldBox: spec.goldBox,
        explanation: question.explanation,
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

  return {
    correct,
    total,
    annotationPoints,
    annotationPossible,
    objectivePoints: correct + annotationPoints,
    objectivePossible: total + annotationPossible,
    missingMcq,
    missingAnnotation,
    results,
  };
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
