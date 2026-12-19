import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import imageSizes from "../../../content/academy/image-sizes.json";
import {
  COURSE_NAME,
  MASTERCLASS_PRODUCT_ID,
  allClassesCompleted,
  course,
  getModule,
  incompleteClasses,
  isPreviewLesson,
  modulesByPart,
  presentQuestion,
  unplacedImages,
} from "./course";
import { academyImageSrc, renderMarkdown, splitImageText } from "./render";
import {
  WRITTEN_POINT_MAX,
  WRITTEN_POINT_MINIMUM,
  computeBoxIoU,
  examOutcome,
  examWithinTime,
  gradeQuiz,
  parseAnswerMap,
  parseWrittenScore,
  pointInsideBox,
  scoreMcq,
} from "./score";
import { extractModelJson } from "../cv/generate";
import { resolveCvBackends } from "../cv/models";
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_PRODUCT_ID,
  allDispatchClassesCompleted,
  dispatchCourse,
  dispatchModulesByPart,
  getDispatchModule,
  incompleteDispatchClasses,
  isDispatchPreviewLesson,
  unplacedDispatchImages,
} from "../dispatch/course";
import { priceOfferView } from "../shop/compare-at";

describe("academy scoring", () => {
  it("marks a multiple-choice answer only when the index matches", () => {
    assert.equal(scoreMcq(1, 1), true);
    assert.equal(scoreMcq(1, 0), false);
    assert.equal(scoreMcq(1, 1.5), false);
    assert.equal(scoreMcq(null, 0), false);
  });

  it("computes 2D bounding-box IoU and spatial keypoint hits accurately", () => {
    assert.equal(computeBoxIoU([0.2, 0.2, 0.4, 0.4], [0.2, 0.2, 0.4, 0.4]), 1);
    assert.equal(computeBoxIoU([0.0, 0.0, 0.2, 0.2], [0.5, 0.5, 0.2, 0.2]), 0);
    const partial = computeBoxIoU([0.5, 0.34, 0.14, 0.25], [0.502, 0.342, 0.138, 0.247]);
    assert.ok(partial > 0.9, `Expected high IoU, got ${partial}`);

    assert.equal(pointInsideBox([0.63, 0.5], [0.545, 0.355, 0.175, 0.315]), true);
    assert.equal(pointInsideBox([0.2, 0.5], [0.545, 0.355, 0.175, 0.315]), false);

    const parsed = parseAnswerMap({
      "final-a1": 1,
      "final-lab-1": { kind: "bbox", box: [0.502, 0.342, 0.138, 0.247] },
      "final-lab-3": { kind: "point", point: [0.63, 0.5] },
      "final-d1": "Response A is much better because it follows every constraint.",
      "final-d2": "   ",
      "final-d3": "",
    });
    assert.ok(parsed);
    assert.equal("final-d2" in parsed, false);
    assert.equal("final-d3" in parsed, false);
    const graded = gradeQuiz(course.finalExam.questions, {
      "final-lab-1": { kind: "bbox", box: [0.502, 0.342, 0.138, 0.247] },
      "final-lab-2": { kind: "bbox", box: [0.642, 0.593, 0.181, 0.191] },
      "final-lab-3": { kind: "point", point: [0.63, 0.5] },
    });
    assert.equal(graded.annotationPoints, 6);
    assert.equal(graded.annotationPossible, 6);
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
    const pass = examOutcome({ mcqCorrect: 33, writtenScores: [3, 3, 3, 3], passPoints: 45 });
    assert.equal(pass.totalPoints, 45);
    assert.equal(pass.passed, true);

    const shortTask = examOutcome({ mcqCorrect: 36, writtenScores: [5, 5, 5, 2], passPoints: 45 });
    assert.equal(shortTask.totalPoints, 53);
    assert.equal(shortTask.passed, false);

    const lowTotal = examOutcome({ mcqCorrect: 28, writtenScores: [4, 4, 4, 4], passPoints: 45 });
    assert.equal(lowTotal.totalPoints, 44);
    assert.equal(lowTotal.passed, false);

    const pending = examOutcome({ mcqCorrect: 35, writtenScores: [5, 4, 4, null], passPoints: 45 });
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
    assert.equal(examWithinTime(null, 75, now), true);
    assert.equal(examWithinTime("2026-12-10T11:00:00.000Z", 75, now), true);
    assert.equal(examWithinTime("2026-12-10T10:00:00.000Z", 75, now), false);
  });

  it("locks exam progression until all 21 classes are completed", () => {
    assert.equal(allClassesCompleted([]), false);
    assert.equal(incompleteClasses([]).length, 21);
    const partial = course.modules.slice(0, 20).map((m) => m.slug);
    assert.equal(allClassesCompleted(partial), false);
    assert.equal(incompleteClasses(partial).length, 1);
    const allSlugs = course.modules.map((m) => m.slug);
    assert.equal(allClassesCompleted(allSlugs), true);
    assert.equal(incompleteClasses(allSlugs).length, 0);
  });
});

describe("academy course content", () => {
  it("ships 21 classes in five parts and a 75-minute 60-point multimodal exam", () => {
    assert.equal(course.modules.length, 21);
    assert.equal(modulesByPart().length, 5);
    assert.equal(course.finalExam.timeLimitMinutes, 75);
    assert.equal(course.finalExam.passMark.passPoints, 45);
    assert.equal(course.finalExam.passMark.totalPoints, 60);
    assert.equal(course.finalExam.questions.filter((question) => question.type === "mcq").length, 34);
    assert.equal(course.finalExam.questions.filter((question) => question.type === "annotation").length, 3);
    assert.equal(course.finalExam.questions.filter((question) => question.type === "written").length, 4);
    for (const q of course.finalExam.questions.filter((item) => item.type === "annotation")) {
      const clientQ = presentQuestion(q);
      assert.ok(clientQ.annotation);
      assert.equal("goldBox" in clientQ.annotation, false, "goldBox must never leak to client before submission");
    }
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

  it("ensures every referenced image in lessons, examples, practice, quizzes, and finalExam exists on disk with dimensions", () => {
    const sizes = imageSizes as Record<string, { w: number; h: number }>;
    const imgDir = path.join(process.cwd(), "public/academy/images");
    const markdownBlobs: string[] = [
      ...course.intro.map((s) => s.markdown),
      ...course.appendix.map((s) => s.markdown),
      course.finalExam.intro,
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
    for (const q of course.finalExam.questions) {
      markdownBlobs.push(q.prompt, q.context ?? "");
      if (q.annotation) {
        const file = q.annotation.image.replace(/^images\//, "");
        assert.ok(fs.existsSync(path.join(imgDir, file)), `Missing annotation image: ${file}`);
        assert.ok(sizes[file]?.w > 0 && sizes[file]?.h > 0, `Missing annotation image dimensions: ${file}`);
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

describe("The Dispatch Bible course, exam, and pricing", () => {
  it("ships 21 chapters in 5 parts, a 60-minute 59-point certification exam, and 40% off pricing (₦50k -> ₦30k)", () => {
    assert.equal(DISPATCH_COURSE_NAME, "The Dispatch Bible");
    assert.equal(DISPATCH_PRODUCT_ID, "dispatch-bible");
    assert.equal(dispatchCourse.modules.length, 21);
    assert.equal(dispatchModulesByPart().length, 5);
    assert.equal(dispatchCourse.finalExam.timeLimitMinutes, 60);
    assert.equal(dispatchCourse.finalExam.passMark.totalPoints, 59);
    assert.equal(dispatchCourse.finalExam.passMark.passPoints, 45);
    assert.equal(dispatchCourse.finalExam.questions.filter((q) => q.type === "mcq").length, 35);
    assert.equal(dispatchCourse.finalExam.questions.filter((q) => q.type === "annotation").length, 2);
    assert.equal(dispatchCourse.finalExam.questions.filter((q) => q.type === "written").length, 4);

    const preview = dispatchCourse.modules.filter((m) => isDispatchPreviewLesson(m.slug));
    assert.equal(preview.length, 1);
    assert.equal(preview[0]?.number, 1);
    assert.equal(preview[0]?.slug, "earning-usd-from-nigeria-benefits-and-income-potential");
    assert.equal(getDispatchModule("exam"), undefined);

    const slugs = dispatchCourse.modules.map((m) => m.slug);
    assert.equal(new Set(slugs).size, 21);
    assert.equal(allDispatchClassesCompleted(slugs.slice(0, 20)), false);
    assert.equal(incompleteDispatchClasses(slugs.slice(0, 20)).length, 1);
    assert.equal(allDispatchClassesCompleted(slugs), true);

    const offer = priceOfferView("30000.00", "NGN", DISPATCH_PRODUCT_ID);
    assert.equal(offer.label, "₦30,000");
    assert.equal(offer.compareLabel, "₦50,000");
    assert.equal(offer.percent, 40);
  });

  it("grades Dispatch Bible interactive RateCon bbox and ELD point labs accurately without leaking goldBox", () => {
    for (const q of dispatchCourse.finalExam.questions.filter((item) => item.type === "annotation")) {
      const clientQ = presentQuestion(q);
      assert.ok(clientQ.annotation);
      assert.equal("goldBox" in clientQ.annotation, false);
    }
    const graded = gradeQuiz(dispatchCourse.finalExam.questions, {
      "disp-lab-1": { kind: "bbox", box: [0.506, 0.62, 0.37, 0.228] },
      "disp-lab-2": { kind: "point", point: [0.61, 0.55] },
    });
    assert.equal(graded.annotationPoints, 4);
    assert.equal(graded.annotationPossible, 4);
  });

  it("ensures every Dispatch Bible image exists on disk with dimensions and zero unplaced figures", () => {
    const sizes = imageSizes as Record<string, { w: number; h: number }>;
    const imgDir = path.join(process.cwd(), "public/academy/images");
    const blobs: string[] = [
      ...dispatchCourse.intro.map((s) => s.markdown),
      ...dispatchCourse.appendix.map((s) => s.markdown),
      dispatchCourse.finalExam.intro,
    ];
    for (const mod of dispatchCourse.modules) {
      assert.equal(unplacedDispatchImages(mod).length, 0, `Unplaced image in ${mod.slug}`);
      blobs.push(mod.lesson, mod.practice.task, mod.practice.answer);
    }
    for (const q of dispatchCourse.finalExam.questions) {
      blobs.push(q.prompt, q.context ?? "");
      if (q.annotation) {
        const file = q.annotation.image.replace(/^images\//, "");
        assert.ok(fs.existsSync(path.join(imgDir, file)), `Missing dispatch exam image: ${file}`);
        assert.ok(sizes[file]?.w > 0 && sizes[file]?.h > 0, `Missing dispatch exam image dimensions: ${file}`);
      }
    }
    for (const blob of blobs) {
      for (const match of blob.matchAll(/!\[([^\]]*)\]\(images\/([^)]+)\)/g)) {
        const [, alt, file] = match;
        assert.ok(fs.existsSync(path.join(imgDir, file)), `Missing dispatch image: ${file}`);
        assert.ok(sizes[file]?.w > 0 && sizes[file]?.h > 0, `Missing dimensions for: ${file}`);
        const parts = splitImageText(alt);
        assert.ok(parts.caption.length > 0);
        assert.ok(parts.credit);
      }
    }
    const ch1Html = renderMarkdown(dispatchCourse.modules[0].lesson);
    assert.equal(ch1Html.includes("&amp;#x26;"), false, "Chapter 01 caption must not double-escape &#x26;");
    assert.match(ch1Html, /Weekly &amp; Monthly Income Roadmap/);
    const ch2Html = renderMarkdown(dispatchCourse.modules[1].lesson);
    assert.equal(ch2Html.includes("&amp;#x26;"), false, "Chapter 02 caption must not double-escape &#x26;");
    assert.match(ch2Html, /Freight Ecosystem &amp; Legal Agency Boundaries/);
  });
});

describe("CV free provider resolution and thinking-tag JSON extraction", () => {
  it("parses JSON wrapped in <think> tags and code fences from NVIDIA NIM / OpenRouter models", () => {
    const raw = `<think>Let me align the banking bullets to KYC checklists...</think>\n\`\`\`json\n{"headline":"AI Response Evaluator | Finance | KYC","summary":"Reviewed files.","highlights":["Checked KYC."],"fieldExpertise":"Banking","jobs":[{"id":"job-1","bullets":["Audited files."]}],"practiceBullets":[],"suggestedRoleTitle":"Finance AI Evaluator","suggestedRoleBullets":["Score answers."]}\n\`\`\``;
    const parsed = extractModelJson(raw);
    assert.equal(parsed.headline, "AI Response Evaluator | Finance | KYC");
    assert.equal(parsed.jobs[0]?.id, "job-1");
  });

  it("resolves NVIDIA_NIM_API_KEY and OPENROUTER_API_KEY directly without needing a separate proxy", () => {
    const prevNvidia = process.env.NVIDIA_NIM_API_KEY;
    try {
      process.env.NVIDIA_NIM_API_KEY = "nvapi-test-token";
      const backends = resolveCvBackends();
      assert.ok(backends.some((b) => b.label === "nvidia-nim" && b.baseUrl === "https://integrate.api.nvidia.com/v1"));
    } finally {
      if (prevNvidia === undefined) delete process.env.NVIDIA_NIM_API_KEY;
      else process.env.NVIDIA_NIM_API_KEY = prevNvidia;
    }
  });

  it("resolves GEMINI_API_KEY to current non-deprecated Gemini models with fallback", () => {
    const prevGemini = process.env.GEMINI_API_KEY;
    try {
      process.env.GEMINI_API_KEY = "AIza-test-token";
      const backends = resolveCvBackends().filter((b) => b.label.startsWith("gemini"));
      assert.ok(backends.length >= 2);
      assert.equal(backends[0]?.model, "gemini-3.5-flash-lite");
      assert.ok(backends.every((b) => b.model !== "gemini-2.5-flash"));
      const last = backends[backends.length - 1];
      assert.equal(last?.kind === "openai-compatible" ? last.allowCatalogFallback : false, true);
    } finally {
      if (prevGemini === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevGemini;
    }
  });
});
