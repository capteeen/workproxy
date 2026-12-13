import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle, Clock, Lock, Sparkles } from "lucide-react";
import { Markdown } from "@/components/academy/Markdown";
import { ModuleQuiz } from "@/components/academy/ModuleQuiz";
import { Paywall } from "@/components/academy/Paywall";
import { PreviewUpsell } from "@/components/academy/PreviewUpsell";
import styles from "@/components/academy/academy.module.css";
import { openLesson } from "@/lib/academy/access";
import { academyImageSrc } from "@/lib/academy/render";
import {
  COURSE_NAME,
  MASTERCLASS_PRODUCT_ID,
  TRAINER_EXAM,
  TRAINER_HOME,
  course,
  getModule,
  isPreviewLesson,
  lessonPath,
  moduleNeighbors,
  presentQuestion,
  unplacedImages,
} from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";
import { hasAccess } from "@/lib/shop/access";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getModule(slug);
  if (!lesson) return { title: "Class" };
  return {
    title: `${lesson.title} · ${COURSE_NAME}`,
    description: lesson.goals[0] ?? lesson.title,
  };
}

export default async function LessonPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const lesson = getModule(slug);
  if (!lesson) notFound();

  const { userId, progress } = await loadViewer();
  const gate = await openLesson(userId, lesson.slug);
  if (gate === "login" || gate === "pay") {
    return (
      <Paywall
        title={lesson.title}
        detail={`Preview what this class covers below, then unlock all ${course.modules.length} practical classes, graded quizzes, and the ${course.finalExam.timeLimitMinutes}-minute Final Exam with one payment.`}
        lesson={lesson}
        signedIn={Boolean(userId)}
        returnPath={lessonPath(lesson.slug)}
      />
    );
  }

  const isPreview = isPreviewLesson(lesson.slug);
  const owned = userId ? await hasAccess(userId, MASTERCLASS_PRODUCT_ID).catch(() => false) : false;
  const offer = isPreview && !owned ? await loadCatalogOffer(MASTERCLASS_PRODUCT_ID) : null;

  const { prev, next } = moduleNeighbors(lesson.slug);
  const quizScore = progress?.quizzes[lesson.slug];
  const finished = progress?.completed.includes(lesson.slug) ?? false;
  const figures = unplacedImages(lesson);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>

          {isPreview && !owned && (
            <div className={styles.previewBanner}>
              <div>
                <strong><Sparkles size={14} /> Free Preview · Class 01 of {course.modules.length}</strong>
                <span>Enjoy the complete first class, worked A-vs-B evaluation, and interactive quiz free — no card required.</span>
              </div>
              <a href="#unlock-masterclass" className={styles.previewBannerCta}>
                Unlock all {course.modules.length} classes <ArrowRight size={13} />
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
              <span>Class {lesson.number} of {course.modules.length}</span>
              {quizScore && <span>Last quiz {quizScore.correct}/{quizScore.total}</span>}
            </p>
          </div>

          <section className={styles.block}>
            <h2 className={styles.h2}>Goals</h2>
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
              <h2 className={styles.h2}>Figures</h2>
              {figures.map((image) => (
                <figure key={image.file} className={styles.figure}>
                  <img src={academyImageSrc(image.file)} alt={image.alt} />
                  <figcaption>{image.alt}</figcaption>
                </figure>
              ))}
            </section>
          )}

          <section className={styles.block}>
            <h2 className={styles.h2}>Worked examples</h2>
            {lesson.examples.map((example) => (
              <article key={example.title} className={styles.example}>
                <h3 className={styles.moduleTitle}>{example.title}</h3>
                <Markdown source={example.setup} />
                <div className={styles.card}>
                  <strong>Prompt</strong>
                  <Markdown source={example.prompt} />
                </div>
                <div className={styles.responses}>
                  <div className={styles.response}>
                    <strong>Response A</strong>
                    <Markdown source={example.responseA} />
                  </div>
                  <div className={styles.response}>
                    <strong>Response B</strong>
                    <Markdown source={example.responseB} />
                  </div>
                </div>
                <div className={styles.rating}>{example.rating}</div>
                <Markdown source={example.justification} />
              </article>
            ))}
          </section>

          <section className={styles.block}>
            <h2 className={styles.h2}>Practice</h2>
            <Markdown source={lesson.practice.task} />
            <details className={styles.practice}>
              <summary>Show the practice answer</summary>
              <Markdown source={lesson.practice.answer} />
            </details>
          </section>

          <section className={styles.block}>
            <h2 className={styles.h2}>Common mistakes</h2>
            <div className={styles.mistakes}>
              <ul className={styles.mistakeList}>
                {lesson.commonMistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}
              </ul>
            </div>
          </section>

          <section className={styles.block} id="quiz">
            <h2 className={styles.h2}>Quiz</h2>
            <p className={styles.sub}>
              Multiple-choice questions are scored as soon as you check them. Written questions show a model answer so you can compare your own.
              {!userId && " Sign in if you want this score saved."}
            </p>
            <ModuleQuiz
              moduleSlug={lesson.slug}
              questions={lesson.quiz.questions.map(presentQuestion)}
              signedIn={Boolean(userId)}
            />
          </section>

          {isPreview && !owned && (
            <div id="unlock-masterclass" className={styles.block}>
              <PreviewUpsell offer={offer} nextLesson={next} signedIn={Boolean(userId)} />
            </div>
          )}

          <nav className={styles.pager} aria-label="Class navigation">
            {prev ? (
              <Link href={lessonPath(prev.slug)}>
                <small>Previous</small>
                <span>{prev.title}</span>
              </Link>
            ) : (
              <Link href={TRAINER_HOME}>
                <small>Previous</small>
                <span>Course home</span>
              </Link>
            )}
            {next ? (
              <Link href={lessonPath(next.slug)}>
                <small>{!owned && !isPreviewLesson(next.slug) ? <><Lock size={11} /> Next (Preview &amp; Unlock)</> : "Next"}</small>
                <span>{next.title}</span>
              </Link>
            ) : (
              <Link href={TRAINER_EXAM}>
                <small>Next · Requires all {course.modules.length} classes complete</small>
                <span>Final certification exam</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
    </div>
  );
}
