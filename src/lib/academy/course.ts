import raw from "../../../content/academy/course.json";
import { renderMarkdown } from "./render";
import type { ClientQuestion, Course, CourseModule, QuizQuestion } from "./types";

export const course = raw as Course;

/** Catalog id for a future hasAccess(userId, productId) check. The course is free. */
export const AI_TRAINER_PRODUCT_ID = "ai-trainer";

export function moduleProductId(slug: string): string {
  return `${AI_TRAINER_PRODUCT_ID}:${slug}`;
}

export const TRAINER_HOME = "/academy/ai-trainer";
export const TRAINER_EXAM = `${TRAINER_HOME}/exam`;

export function lessonPath(slug: string): string {
  return `${TRAINER_HOME}/${slug}`;
}

const bySlug = new Map(course.modules.map((module) => [module.slug, module]));

export function getModule(slug: string): CourseModule | undefined {
  return bySlug.get(slug);
}

export function modulesByPart(modules: CourseModule[] = course.modules): { part: string; modules: CourseModule[] }[] {
  const order: string[] = [];
  const groups = new Map<string, CourseModule[]>();
  for (const item of modules) {
    const list = groups.get(item.part);
    if (list) list.push(item);
    else {
      groups.set(item.part, [item]);
      order.push(item.part);
    }
  }
  return order.map((part) => ({ part, modules: groups.get(part) ?? [] }));
}

export function moduleNeighbors(slug: string): { prev: CourseModule | null; next: CourseModule | null } {
  const index = course.modules.findIndex((module) => module.slug === slug);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: course.modules[index - 1] ?? null,
    next: course.modules[index + 1] ?? null,
  };
}

export function unplacedImages(module: CourseModule) {
  return module.images.filter((image) => !module.lesson.includes(image.file));
}

export function presentQuestion(question: QuizQuestion): ClientQuestion {
  return {
    id: question.id,
    type: question.type,
    promptHtml: renderMarkdown(question.prompt),
    optionsHtml: question.options.map((option) => renderMarkdown(option)),
    contextHtml: question.context ? renderMarkdown(question.context) : null,
  };
}

export function mcqCount(questions: QuizQuestion[]): number {
  return questions.filter((question) => question.type === "mcq").length;
}
