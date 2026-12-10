import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, Clock, GraduationCap } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Markdown } from "@/components/academy/Markdown";
import styles from "@/components/academy/academy.module.css";
import { TRAINER_CREDITS, TRAINER_EXAM, course, lessonPath, mcqCount, modulesByPart } from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Trainer Course",
  description: "A free course in AI training work: 20 classes, quizzes, and a 60-minute final exam.",
};

export default async function AcademyPage() {
  const { userId, progress } = await loadViewer();
  const parts = modulesByPart();
  const completed = new Set(progress?.completed ?? []);
  const doneCount = course.modules.filter((item) => completed.has(item.slug)).length;

  return (
    <div className={styles.page}>
      <Navbar />
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <div className={styles.kicker}>
              <span className="badge badge-green">Free</span>
              <span className="badge badge-blue">Edition {course.edition}</span>
            </div>
            <h1 className={styles.h1}>{course.title}</h1>
            <p className={styles.lede}>{course.license} {course.disclaimer}</p>
            <div className={styles.actions}>
              <a href="#classes" className="btn btn-primary btn-lg">Browse classes</a>
              <Link href={TRAINER_EXAM} className="btn btn-outline btn-lg">Final exam</Link>
              <Link href={TRAINER_CREDITS} className="btn btn-ghost btn-lg">Credits</Link>
            </div>
            {userId && progress && (
              <div className={styles.progress}>
                <strong>{doneCount} of {course.modules.length} classes complete</strong>
                <div className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${Math.round((doneCount / course.modules.length) * 100)}%` }} />
                </div>
                <span className={styles.moduleMeta}>
                  {progress.exam
                    ? `Exam ${progress.exam.passed ? "passed" : "not passed"} · ${progress.exam.totalPoints} points`
                    : "Exam not recorded yet"}
                </span>
              </div>
            )}
            {userId && !progress && (
              <p className={styles.sub}>You are signed in. Progress could not be loaded.</p>
            )}
            {!userId && (
              <p className={styles.sub}>
                You can read and take every quiz as a guest. <Link href="/auth/login?next=/academy">Sign in</Link> to save scores, exam attempts, and finished classes.
              </p>
            )}
          </div>
        </div>
      </header>

      <div className={styles.wrap}>
        {course.intro.map((section) => (
          <section key={section.title} className={styles.section}>
            <h2 className={styles.h2}>{section.title}</h2>
            <Markdown source={section.markdown} />
          </section>
        ))}

        <section id="classes" className={styles.section}>
          <h2 className={styles.h2}>Classes</h2>
          <p className={styles.sub}>Twenty classes, grouped by part. Each one ends with a quiz.</p>
          {parts.map((group) => (
            <div key={group.part} className={styles.part}>
              <div className={styles.partLabel}>{group.part}</div>
              <div className={styles.moduleGrid}>
                {group.modules.map((item) => {
                  const quiz = progress?.quizzes[item.slug];
                  const finished = completed.has(item.slug);
                  return (
                    <Link key={item.slug} href={lessonPath(item.slug)} className={styles.moduleCard}>
                      <div className={styles.moduleTop}>
                        <span className={styles.moduleIndex}>{String(item.number).padStart(2, "0")}</span>
                        {finished && <span className={styles.done}><CheckCircle size={16} /> Done</span>}
                      </div>
                      <h3 className={styles.moduleTitle}>{item.title}</h3>
                      <div className={styles.moduleMeta}>
                        <span><Clock size={13} /> {item.estimatedTime}</span>
                        <span>{mcqCount(item.quiz.questions)} multiple choice</span>
                        {quiz && <span>Quiz {quiz.correct}/{quiz.total}</span>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </section>

        <section className={styles.section}>
          <div className={styles.card}>
            <span className="badge badge-violet"><GraduationCap size={13} /> Exam</span>
            <h2 className={styles.h2}>Final exam</h2>
            <p className={styles.sub}>
              {course.finalExam.timeLimitMinutes} minutes. Pass mark {course.finalExam.passMark.passPoints} of {course.finalExam.passMark.totalPoints} ({course.finalExam.passMark.percent}%).
            </p>
            <p className={styles.sub}>{course.finalExam.passMark.rule}</p>
            <Link href={TRAINER_EXAM} className="btn btn-primary">Start the exam</Link>
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.card}>
            <h2 className={styles.h2}>Credits</h2>
            <p className={styles.sub}>
              Every photograph, paper figure, and screenshot has a caption and a credit under the image. The full source list and licences are on one page.
            </p>
            <Link href={TRAINER_CREDITS} className="btn btn-outline">Sources and licences</Link>
          </div>
        </section>
      </div>
      <Footer />
    </div>
  );
}
