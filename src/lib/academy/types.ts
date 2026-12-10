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

export type QuizQuestion = {
  id: string;
  type: "mcq" | "written";
  prompt: string;
  options: string[];
  correctIndex: number | null;
  explanation: string;
  context?: string;
  modelAnswer?: string;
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

/** Question shown before the learner answers. Answers stay on the server. */
export type ClientQuestion = {
  id: string;
  type: "mcq" | "written";
  promptHtml: string;
  optionsHtml: string[];
  contextHtml: string | null;
};

export type McqGrade = {
  id: string;
  selected: number | null;
  correct: boolean;
  correctIndex: number;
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
  mcq: McqGrade[];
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
