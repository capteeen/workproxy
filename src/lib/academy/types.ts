export type CourseSection = {
  title: string;
  markdown: string;
};

export type CourseImage = {
  file: string;
  alt: string;
};

export type WorkedExample = {
  title: string;
  setup: string;
  prompt: string;
  responseA: string;
  responseB: string;
  rating: string;
  justification: string;
};

export type Practice = {
  task: string;
  answer: string;
};

/** Normalized [x, y, w, h] in [0, 1] relative to image width and height. */
export type NormalizedBox = [number, number, number, number];
/** Normalized [x, y] in [0, 1] relative to image width and height. */
export type NormalizedPoint = [number, number];

export type AnnotationSpec = {
  mode: "bbox" | "point";
  image: string;
  imageAlt: string;
  targetLabel: string;
  points: number;
  /** Ground-truth box (for bbox IoU) or acceptable hit region (for point click). */
  goldBox: NormalizedBox;
  /** Required IoU in (0, 1] when mode === "bbox". Defaults to 0.58. */
  minIou?: number;
};

export type AnnotationAnswer =
  | { kind: "bbox"; box: NormalizedBox }
  | { kind: "point"; point: NormalizedPoint };

export type QuizQuestion = {
  id: string;
  type: "mcq" | "annotation" | "written";
  section?: string;
  prompt: string;
  options: string[];
  correctIndex: number | null;
  explanation: string;
  context?: string;
  modelAnswer?: string;
  annotation?: AnnotationSpec;
};

export type CourseModule = {
  number: number;
  slug: string;
  title: string;
  part: string;
  estimatedTime: string;
  goals: string[];
  lesson: string;
  images: CourseImage[];
  examples: WorkedExample[];
  practice: Practice;
  commonMistakes: string[];
  quiz: { questions: QuizQuestion[] };
};

export type PassMark = {
  totalPoints: number;
  passPoints: number;
  percent: number;
  rule: string;
  scoring: string;
};

export type FinalExam = {
  intro: string;
  passMark: PassMark;
  timeLimitMinutes: number;
  questions: QuizQuestion[];
};

export type Course = {
  title: string;
  edition: string;
  license: string;
  disclaimer: string;
  intro: CourseSection[];
  modules: CourseModule[];
  finalExam: FinalExam;
  appendix: CourseSection[];
};

/** Safe client-facing annotation task config (never exposes goldBox before grading). */
export type ClientAnnotationSpec = {
  mode: "bbox" | "point";
  imageSrc: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  targetLabel: string;
  points: number;
  minIou: number | null;
};

/** Question shown before the learner answers. Answers stay on the server. */
export type ClientQuestion = {
  id: string;
  type: "mcq" | "annotation" | "written";
  section: string | null;
  promptHtml: string;
  optionsHtml: string[];
  contextHtml: string | null;
  annotation: ClientAnnotationSpec | null;
};

export type McqGrade = {
  id: string;
  selected: number | null;
  correct: boolean;
  correctIndex: number;
  explanationHtml: string;
};

export type AnnotationGrade = {
  id: string;
  mode: "bbox" | "point";
  correct: boolean;
  pointsEarned: number;
  pointsPossible: number;
  iou: number | null;
  minIou: number | null;
  studentBox: NormalizedBox | null;
  studentPoint: NormalizedPoint | null;
  goldBox: NormalizedBox;
  explanationHtml: string;
};

export type WrittenGrade = {
  id: string;
  modelAnswerHtml: string;
  explanationHtml: string;
};

export type ExamGrade = {
  saved: boolean;
  mcqCorrect: number;
  mcqTotal: number;
  annotationPoints: number;
  annotationPossible: number;
  objectivePoints: number;
  objectivePossible: number;
  mcq: McqGrade[];
  annotations: AnnotationGrade[];
  written: WrittenGrade[];
  writtenPoints: number | null;
  totalPoints: number | null;
  passed: boolean | null;
  withinTime: boolean;
  rule: string;
  passPoints: number;
  totalPossible: number;
  perTaskMinimum: number;
  perTaskMax: number;
};

export type AcademyProgress = {
  completed: string[];
  quizzes: Record<string, { correct: number; total: number }>;
  exam: {
    passed: boolean;
    totalPoints: number;
    mcqCorrect: number;
    mcqTotal: number;
  } | null;
};
