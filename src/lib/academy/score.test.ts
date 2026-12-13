import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import imageSizes from "../../../content/academy/image-sizes.json";
import { COURSE_NAME, MASTERCLASS_PRODUCT_ID, course, getModule, isPreviewLesson, modulesByPart, unplacedImages } from "./course";
import { academyImageSrc, renderMarkdown, splitImageText } from "./render";
import { examOutcome, examWithinTime, gradeQuiz, parseWrittenScore, scoreMcq, WRITTEN_POINT_MINIMUM, WRITTEN_POINT_MAX } from "./score";

describe("academy scoring", () => {
  it("marks a multiple-choice answer only when the index matches", () => {
    assert.equal(scoreMcq(1, 1), true);
    assert.equal(scoreMcq(1, 0), false);
    assert.equal(scoreMcq(1, 1.5), false);
    assert.equal(scoreMcq(null, 0), false);
  });

  it("scores quiz multiple choice and keeps written questions out of the total", () => {
    const lesson = getModule("how-ai-training-jobs-work");
    assert.ok(lesson);
    const questions = lesson.quiz.questions;
    const answers: Record<string, number | string> = {};
    for (const question of questions) {
      if (question.type === "mcq") answers[question.id] = question.correctIndex ?? 0;
      else answers[question.id] = "Response A is better because it matches the audience.";
    }
    const graded = gradeQuiz(questions, answers);
    assert.equal(graded.total, questions.filter((question) => question.type === "mcq").length);
    assert.equal(graded.correct, graded.total);
    assert.equal(graded.missingMcq.length, 0);
    const missed = gradeQuiz(questions, {});
    assert.equal(missed.correct, 0);
    assert.equal(missed.missingMcq.length, missed.total);
  });

  it("passes only with the point total and the minimum on every practical task", () => {
    const pass = examOutcome({ mcqCorrect: 30, writtenScores: [3, 3], passPoints: 30 });
    assert.equal(pass.totalPoints, 36);
    assert.equal(pass.passed, true);

    const shortTask = examOutcome({ mcqCorrect: 30, writtenScores: [5, 2], passPoints: 30 });
    assert.equal(shortTask.totalPoints, 37);
    assert.equal(shortTask.passed, false);

    const lowTotal = examOutcome({ mcqCorrect: 19, writtenScores: [5, 5], passPoints: 30 });
    assert.equal(lowTotal.totalPoints, 29);
    assert.equal(lowTotal.passed, false);

    const pending = examOutcome({ mcqCorrect: 30, writtenScores: [5, null], passPoints: 30 });
    assert.equal(pending.passed, null);
    assert.equal(pending.totalPoints, null);
  });

  it("rejects a practical score outside 0 to 5", () => {
    assert.equal(parseWrittenScore(0), 0);
    assert.equal(parseWrittenScore(WRITTEN_POINT_MAX), WRITTEN_POINT_MAX);
    assert.equal(parseWrittenScore(6), null);
    assert.equal(parseWrittenScore(-1), null);
    assert.equal(parseWrittenScore(1.5), null);
    assert.equal(WRITTEN_POINT_MINIMUM, 3);
  });

  it("treats a missing start time as inside the limit and a late start as outside it", () => {
    const now = Date.parse("2026-12-10T12:00:00.000Z");
    assert.equal(examWithinTime(null, 60, now), true);
    assert.equal(examWithinTime("2026-12-10T11:30:00.000Z", 60, now), true);
    assert.equal(examWithinTime("2026-12-10T10:00:00.000Z", 60, now), false);
  });
});

describe("academy course content", () => {
  it("ships 21 classes in five parts and a 60-minute exam", () => {
    assert.equal(course.modules.length, 21);
    assert.equal(modulesByPart().length, 5);
    assert.equal(course.finalExam.timeLimitMinutes, 60);
    assert.equal(course.finalExam.passMark.passPoints, 30);
    assert.equal(course.finalExam.passMark.totalPoints, 40);
    assert.equal(course.finalExam.questions.filter((question) => question.type === "mcq").length, 30);
    assert.equal(course.finalExam.questions.filter((question) => question.type === "written").length, 2);
    assert.equal(getModule("exam"), undefined);
    const cvLesson = getModule("how-to-tailor-your-cv-for-ai-training-jobs");
    assert.ok(cvLesson);
    assert.equal(cvLesson.number, 2);
    const slugs = new Set(course.modules.map((module) => module.slug));
    assert.equal(slugs.size, 21);
    assert.equal(COURSE_NAME, "AI Training Master Class");
    assert.equal(MASTERCLASS_PRODUCT_ID, "ai-training-masterclass");
    const preview = course.modules.filter((item) => isPreviewLesson(item.slug));
    assert.equal(preview.length, 1);
    assert.equal(preview[0]?.number, 1);
  });

  it("rewrites lesson images, shows credits, and renders module 15 maths", () => {
    assert.equal(academyImageSrc("images/mock_m15_math.jpg"), "/academy/images/mock_m15_math.jpg");
    const stem = getModule("stem-and-latex-math-solving");
    assert.ok(stem);
    const html = renderMarkdown(stem.lesson);
    assert.match(html, /katex/);
    assert.match(html, /src="\/academy\/images\/mock_m15_math\.jpg"/);
    assert.match(html, /class="academy-caption"/);
    assert.match(html, /class="academy-credit"/);
    assert.match(html, /Illustrative mockup/);
    assert.match(html, /unbalanced/);
    for (const item of course.modules) {
      const lesson = renderMarkdown(item.lesson);
      assert.ok(lesson.length > 80);
      assert.equal(lesson.includes('src="images/'), false);
      const images = item.lesson.match(/!\[[^\]]*\]\(images\/[^)]+\)/g) ?? [];
      const figures = lesson.match(/<figure class="academy-figure">/g) ?? [];
      assert.equal(figures.length, images.length);
    }
    for (const section of [...course.intro, ...course.appendix]) {
      for (const alt of section.markdown.matchAll(/!\[([^\]]*)\]\(images\/[^)]+\)/g)) {
        const parts = splitImageText(alt[1]);
        assert.ok(parts.caption.length > 0);
        assert.ok(parts.credit);
      }
    }
    assert.equal(renderMarkdown(course.finalExam.intro).includes("fig_exam_workflow"), false);
  });

  it("ensures every referenced image in lessons, examples, practice, and quizzes exists on disk with dimensions", () => {
    const sizes = imageSizes as Record<string, { w: number; h: number }>;
    const imgDir = path.join(process.cwd(), "public/academy/images");
    const markdownBlobs: string[] = [
      ...course.intro.map((s) => s.markdown),
      ...course.appendix.map((s) => s.markdown),
    ];
    for (const mod of course.modules) {
      assert.equal(unplacedImages(mod).length, 0, `Unplaced image in ${mod.slug}`);
      markdownBlobs.push(mod.lesson, mod.practice.task, mod.practice.answer);
      for (const ex of mod.examples) {
        markdownBlobs.push(ex.setup, ex.prompt, ex.responseA, ex.responseB, ex.justification);
      }
      for (const q of mod.quiz.questions) {
        markdownBlobs.push(q.prompt, q.context ?? "");
      }
    }
    for (const blob of markdownBlobs) {
      for (const match of blob.matchAll(/!\[([^\]]*)\]\(images\/([^)]+)\)/g)) {
        const [, alt, file] = match;
        assert.ok(fs.existsSync(path.join(imgDir, file)), `Missing image file: ${file}`);
        assert.ok(sizes[file]?.w > 0 && sizes[file]?.h > 0, `Missing dimensions for: ${file}`);
        const parts = splitImageText(alt);
        assert.ok(parts.caption.length > 0, `Missing caption for: ${file}`);
        assert.ok(parts.credit, `Missing credit for: ${file}`);
      }
    }
  });
});
