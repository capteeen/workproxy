import raw from "../../../content/dispatch/course.json";
import { presentQuestion, mcqCount } from "@/lib/academy/course";
import type { Course, CourseModule } from "@/lib/academy/types";

export const dispatchCourse = raw as Course;

export const DISPATCH_HOME = "/academy/dispatch";
export const DISPATCH_EXAM = "/academy/dispatch/exam";
export const DISPATCH_COURSE_NAME = "The Dispatch Bible";
export const DISPATCH_PRODUCT_ID = "dispatch-bible";
export const DISPATCH_SLUG_PREFIX = "dispatch:";

export function dispatchLessonPath(slug: string): string {
  return `/academy/dispatch/${slug}`;
}

/** Namespaced DB slug so Dispatch Bible progress never collides with AI Training Master Class. */
export function dispatchDbSlug(slug: string): string {
  return slug.startsWith(DISPATCH_SLUG_PREFIX) ? slug : `${DISPATCH_SLUG_PREFIX}${slug}`;
}

export function stripDispatchDbSlug(dbSlug: string): string | null {
  return dbSlug.startsWith(DISPATCH_SLUG_PREFIX) ? dbSlug.slice(DISPATCH_SLUG_PREFIX.length) : null;
}

const bySlug = new Map(dispatchCourse.modules.map((mod) => [mod.slug, mod]));

export function getDispatchModule(slug: string): CourseModule | undefined {
  return bySlug.get(slug);
}

/** Chapter 1 is the free preview. Every later chapter requires a paid purchase. */
export function isDispatchPreviewLesson(slug: string): boolean {
  return getDispatchModule(slug)?.number === 1;
}

export function incompleteDispatchClasses(completedSlugs: Iterable<string>): CourseModule[] {
  const done = new Set(completedSlugs);
  return dispatchCourse.modules.filter((item) => !done.has(item.slug));
}

export function allDispatchClassesCompleted(completedSlugs: Iterable<string>): boolean {
  return incompleteDispatchClasses(completedSlugs).length === 0;
}

export function dispatchModulesByPart(
  modules: CourseModule[] = dispatchCourse.modules,
): { part: string; modules: CourseModule[] }[] {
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

export function dispatchModuleNeighbors(slug: string): { prev: CourseModule | null; next: CourseModule | null } {
  const index = dispatchCourse.modules.findIndex((mod) => mod.slug === slug);
  if (index < 0) return { prev: null, next: null };
  return {
    prev: dispatchCourse.modules[index - 1] ?? null,
    next: dispatchCourse.modules[index + 1] ?? null,
  };
}

export function unplacedDispatchImages(mod: CourseModule) {
  return mod.images.filter((image) => !mod.lesson.includes(image.file));
}

export { presentQuestion, mcqCount };
