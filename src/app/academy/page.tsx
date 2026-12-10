import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle, Clock, GraduationCap } from "lucide-react";
import { Markdown } from "@/components/academy/Markdown";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";
import styles from "@/components/academy/academy.module.css";
import { hasAccess } from "@/lib/shop/access";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";
import {
  COURSE_NAME,
  MASTERCLASS_PRODUCT_ID,
  TRAINER_CREDITS,
  TRAINER_EXAM,
  TRAINER_HOME,
  course,
  isPreviewLesson,
  lessonPath,
  mcqCount,
  modulesByPart,
} from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";

export const dynamic = "force-dynamic";

const description = `${COURSE_NAME}: 20 classes, quizzes, and a 60-minute exam. Module 1 is free. The rest of the class is discounted.`;

export const metadata: Metadata = {
  title: COURSE_NAME,
  description,
  openGraph: { title: COURSE_NAME, description },
  twitter: { title: COURSE_NAME, description },
};

export default async function AcademyPage() {
  const { userId, progress } = await loadViewer();
  const owned = userId ? await hasAccess(userId, MASTERCLASS_PRODUCT_ID).catch(() => false) : false;
  const offer = await loadCatalogOffer(MASTERCLASS_PRODUCT_ID);
  const parts = modulesByPart();
  const completed = new Set(progress?.completed ?? []);
  const doneCount = course.modules.filter((item) => completed.has(item.slug)).length;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <Heading
              title={COURSE_NAME}
              lede={course.disclaimer}
              eyebrow={
                <>
                  <PriceOffer offer={offer} size="sm" />
                  <span className="badge badge-green">Module 1 free</span>
                  <span className="badge badge-blue">Edition {course.edition}</span>
                </>
              }
            />
            <div className={styles.actions}>
              <Button href="#classes">Browse classes</Button>
              <Button href={TRAINER_EXAM} variant="ghost">Final exam</Button>
              <Button href={TRAINER_CREDITS} variant="ghost">Credits</Button>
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
                Module 1 is open without an account. <Link href="/auth/login?next=/academy">Sign in</Link> to save progress and to buy the rest of the class.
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

        <section className={styles.section} id="buy">
          <Card>
            <h2 className={styles.h2}>Buy the class</h2>
            <PriceOffer offer={offer} />
            <p className={styles.sub}>
              {owned
                ? "This account has the master class. Every class, quiz, and the exam are open."
                : "Module 1 is a free preview. The other 19 classes, their quizzes, and the final exam are discounted. Pay from your wallet or by card."}
            </p>
            <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={TRAINER_HOME} />
          </Card>
        </section>

        <section id="classes" className={styles.section}>
          <h2 className={styles.h2}>What is inside</h2>
          <p className={styles.sub}>Twenty classes, grouped by part. Each one ends with a quiz. Only class 1 is free.</p>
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
                        <span>{isPreviewLesson(item.slug) ? "Free preview" : owned ? "Included" : "Locked"}</span>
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
          <Card>
            <span className="badge badge-violet"><GraduationCap size={13} /> Exam</span>
            <h2 className={styles.h2}>Final exam</h2>
            <p className={styles.sub}>
              {course.finalExam.timeLimitMinutes} minutes. Pass mark {course.finalExam.passMark.passPoints} of {course.finalExam.passMark.totalPoints} ({course.finalExam.passMark.percent}%).
            </p>
            <p className={styles.sub}>{course.finalExam.passMark.rule}</p>
            <Button href={TRAINER_EXAM}>Start the exam</Button>
          </Card>
        </section>

        <section className={styles.section}>
          <Card>
            <h2 className={styles.h2}>Credits</h2>
            <p className={styles.sub}>
              Every photograph, paper figure, and screenshot has a caption and a credit under the image. The full source list and licences are on one page.
            </p>
            <Button href={TRAINER_CREDITS} variant="ghost">Sources and licences</Button>
          </Card>
        </section>
      </div>
    </div>
  );
}
