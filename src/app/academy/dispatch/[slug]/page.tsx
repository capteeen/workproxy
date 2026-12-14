import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle, Clock, Lock, Sparkles } from "lucide-react";
import { Markdown } from "@/components/academy/Markdown";
import { ModuleQuiz } from "@/components/academy/ModuleQuiz";
import { DispatchPaywall } from "@/components/dispatch/DispatchPaywall";
import { DispatchPreviewUpsell } from "@/components/dispatch/DispatchPreviewUpsell";
import styles from "@/components/academy/academy.module.css";
import { openDispatchLesson } from "@/lib/dispatch/access";
import { academyImageSrc } from "@/lib/academy/render";
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_EXAM,
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
  dispatchLessonPath,
  dispatchModuleNeighbors,
  getDispatchModule,
  isDispatchPreviewLesson,
  presentQuestion,
  unplacedDispatchImages,
} from "@/lib/dispatch/course";
import { loadDispatchViewer } from "@/lib/dispatch/progress";
import { hasAccess } from "@/lib/shop/access";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getDispatchModule(slug);
  if (!lesson) return { title: "Chapter" };
  return {
    title: `${lesson.title} · ${DISPATCH_COURSE_NAME}`,
    description: lesson.goals[0] ?? lesson.title,
  };
}

export default async function DispatchChapterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = getDispatchModule(slug);
  if (!lesson) notFound();

  const { userId, progress } = await loadDispatchViewer();
  const gate = await openDispatchLesson(userId, lesson.slug);
  if (gate === "login" || gate === "pay") {
    return (
      <DispatchPaywall
        title={lesson.title}
        detail={`Preview what Chapter ${String(lesson.number).padStart(2, "0")} covers below, then unlock all ${dispatchCourse.modules.length} chapters, interactive quizzes, and the ${dispatchCourse.finalExam.timeLimitMinutes}-minute Certification Exam with one payment.`}
        lesson={lesson}
        signedIn={Boolean(userId)}
        returnPath={dispatchLessonPath(lesson.slug)}
      />
    );
  }

  const isPreview = isDispatchPreviewLesson(lesson.slug);
  const owned = userId ? await hasAccess(userId, DISPATCH_PRODUCT_ID).catch(() => false) : false;
  const offer = isPreview && !owned ? await loadCatalogOffer(DISPATCH_PRODUCT_ID) : null;

  const { prev, next } = dispatchModuleNeighbors(lesson.slug);
  const quizScore = progress?.quizzes[lesson.slug];
  const finished = progress?.completed.includes(lesson.slug) ?? false;
  const figures = unplacedDispatchImages(lesson);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={DISPATCH_HOME} className={styles.back}><ArrowLeft size={15} /> All chapters</Link>

          {isPreview && !owned && (
            <div className={styles.previewBanner}>
              <div>
                <strong><Sparkles size={14} /> Free Preview · Chapter 01 of {dispatchCourse.modules.length}</strong>
                <span>Read the complete first chapter, worked compliance case study, and chapter quiz free — no card required.</span>
              </div>
              <a href="#unlock-dispatch-bible" className={styles.previewBannerCta}>
                Unlock all {dispatchCourse.modules.length} chapters <ArrowRight size={13} />
              </a>
            </div>
          )}

          <div className={styles.lessonHead}>
            <div className={styles.kicker}>
              <span className="badge badge-blue">{lesson.part}</span>
              {isPreview && <span className="badge badge-green">Free preview</span>}
              {finished && <span className="badge badge-green">Complete</span>}
            </div>
            <h1 className={styles.h1}>
              <span className={styles.grad}>{String(lesson.number).padStart(2, "0")}</span><br />
              {lesson.title}
            </h1>
            <p className={styles.moduleMeta}>
              <Clock size={14} /> {lesson.estimatedTime}
              <span>Chapter {lesson.number} of {dispatchCourse.modules.length}</span>
              {quizScore && <span>Last quiz {quizScore.correct}/{quizScore.total}</span>}
            </p>
          </div>

          <section className={styles.card}>
            <div className={styles.qLabel}>What you will master</div>
            <ul className={styles.goals}>
              {lesson.goals.map((goal) => (
                <li key={goal}><CheckCircle size={16} color="var(--accent-primary)" /> {goal}</li>
              ))}
            </ul>
          </section>

          <section className={styles.block}>
            <Markdown source={lesson.lesson} />
          </section>

          {figures.length > 0 && (
            <section className={styles.block}>
              {figures.map((image) => (
                <figure key={image.file} className={styles.figure}>
                  <img src={academyImageSrc(image.file)} alt={image.alt} loading="lazy" />
                  <figcaption>{image.alt}</figcaption>
                </figure>
              ))}
            </section>
          )}

          {lesson.examples.map((example) => (
            <section key={example.title} className={`${styles.block} ${styles.card}`}>
              <div className={styles.qLabel}>Worked Dispatch Case Study</div>
              <h2 className={styles.h2}>{example.title}</h2>
              <div className={styles.example}>
                <Markdown source={example.setup} />
                <div className={styles.response}>
                  <strong>Field Scenario</strong>
                  <Markdown source={example.prompt} />
                </div>
                <div className={styles.responses}>
                  <div className={styles.response}>
                    <strong>Rookie Mistake (Action A)</strong>
                    <Markdown source={example.responseA} />
                  </div>
                  <div className={styles.response}>
                    <strong>Pro Dispatcher (Action B)</strong>
                    <Markdown source={example.responseB} />
                  </div>
                </div>
                <div><span className={styles.rating}>{example.rating}</span></div>
                <Markdown source={example.justification} />
              </div>
            </section>
          ))}

          <section className={styles.block}>
            <div className={styles.card}>
              <div className={styles.qLabel}>Field Practice Drill</div>
              <Markdown source={lesson.practice.task} />
              <details className={styles.practice} style={{ marginTop: 12 }}>
                <summary>Show model dispatcher answer</summary>
                <div style={{ marginTop: 10 }}>
                  <Markdown source={lesson.practice.answer} />
                </div>
              </details>
            </div>
          </section>

          <section className={styles.block}>
            <details className={styles.mistakes}>
              <summary>Common rookie mistakes to avoid ({lesson.commonMistakes.length})</summary>
              <ul className={styles.mistakeList}>
                {lesson.commonMistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}
              </ul>
            </details>
          </section>

          <section className={styles.block} id="quiz">
            <h2 className={styles.h2}>Chapter {String(lesson.number).padStart(2, "0")} Quiz</h2>
            <p className={styles.sub}>
              Check each question as you go, then save your score to mark this chapter complete toward unlocking the Certification Exam.
            </p>
            <ModuleQuiz
              moduleSlug={lesson.slug}
              questions={lesson.quiz.questions.map(presentQuestion)}
              signedIn={Boolean(userId)}
              checkEndpoint="/api/academy/dispatch/quiz/check"
              saveEndpoint="/api/academy/dispatch/quiz"
              returnPath={dispatchLessonPath(lesson.slug)}
            />
          </section>

          {isPreview && !owned && (
            <div id="unlock-dispatch-bible" className={styles.block}>
              <DispatchPreviewUpsell offer={offer} nextLesson={next} signedIn={Boolean(userId)} />
            </div>
          )}

          <nav className={styles.pager} aria-label="Chapter navigation">
            {prev ? (
              <Link href={dispatchLessonPath(prev.slug)}>
                <small><ArrowLeft size={12} /> Previous chapter</small>
                <span>{String(prev.number).padStart(2, "0")} · {prev.title}</span>
              </Link>
            ) : <div />}
            {next ? (
              <Link href={dispatchLessonPath(next.slug)}>
                <small>
                  {!owned && isPreview ? <><Lock size={11} /> Next chapter (Unlock)</> : <>Next chapter <ArrowRight size={12} /></>}
                </small>
                <span>{String(next.number).padStart(2, "0")} · {next.title}</span>
              </Link>
            ) : (
              <Link href={DISPATCH_EXAM}>
                <small>Next step <ArrowRight size={12} /></small>
                <span>Take the Certification Exam</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}
