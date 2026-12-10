import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, CheckCircle, Clock } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Markdown } from "@/components/academy/Markdown";
import { ModuleQuiz } from "@/components/academy/ModuleQuiz";
import { Paywall } from "@/components/academy/Paywall";
import styles from "@/components/academy/academy.module.css";
import { openLesson } from "@/lib/academy/access";
import { academyImageSrc } from "@/lib/academy/render";
import {
  COURSE_NAME,
  TRAINER_EXAM,
  TRAINER_HOME,
  course,
  getModule,
  isPreviewLesson,
  lessonPath,
  loginPath,
  moduleNeighbors,
  presentQuestion,
  unplacedImages,
} from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";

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
  if (gate === "login") redirect(loginPath(lessonPath(lesson.slug)));
  if (gate === "pay") {
    return (
      <Paywall
        title={lesson.title}
        detail="This class is part of the AI Training Master Class. Module 1 is the free preview. Pay ₦250 to open this class, its quiz, and the exam."
      />
    );
  }
  const { prev, next } = moduleNeighbors(lesson.slug);
  const quizScore = progress?.quizzes[lesson.slug];
  const finished = progress?.completed.includes(lesson.slug) ?? false;
  const figures = unplacedImages(lesson);

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.lessonHead}>
            <div className={styles.kicker}>
              <span className="badge badge-blue">{lesson.part}</span>
              {isPreviewLesson(lesson.slug) && <span className="badge badge-green">Free preview</span>}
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
                <small>Next</small>
                <span>{next.title}</span>
              </Link>
            ) : (
              <Link href={TRAINER_EXAM}>
                <small>Next</small>
                <span>Final exam</span>
              </Link>
            )}
          </nav>
        </div>
      </div>
      <Footer />
    </div>
  );
}
