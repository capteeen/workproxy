import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle, CheckCircle2, Clock, GraduationCap, Lock, PlayCircle } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Card } from "@/components/ui/Card";
import { academyImageSrc, splitImageText } from "@/lib/academy/render";
import {
  COURSE_NAME,
  MASTERCLASS_PRODUCT_ID,
  TRAINER_HOME,
  course,
  lessonPath,
  loginPath,
  mcqCount,
} from "@/lib/academy/course";
import type { CourseModule } from "@/lib/academy/types";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";
import styles from "./academy.module.css";

export async function Paywall({
  title,
  detail,
  lesson,
  signedIn = false,
  returnPath = TRAINER_HOME,
}: {
  title: string;
  detail: string;
  lesson?: CourseModule;
  signedIn?: boolean;
  returnPath?: string;
}) {
  const offer = await loadCatalogOffer(MASTERCLASS_PRODUCT_ID);
  const previewLesson = course.modules[0];
  const leadImage = lesson?.images.find((item) => item.file.includes("mock_")) ?? lesson?.images[0] ?? null;
  const leadCaption = leadImage ? splitImageText(leadImage.alt).caption : null;
  const examMcqs = mcqCount(course.finalExam.questions);
  const examLabs = course.finalExam.questions.filter((q) => q.type === "annotation").length;
  const examWritten = course.finalExam.questions.filter((q) => q.type === "written").length;
  const examMins = course.finalExam.timeLimitMinutes;

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>

          <div className={styles.kicker}>
            {lesson ? (
              <>
                <span className="badge badge-blue">{lesson.part}</span>
                <span className="badge badge-amber"><Lock size={12} /> Class {String(lesson.number).padStart(2, "0")} of {course.modules.length}</span>
              </>
            ) : (
              <span className="badge badge-violet"><GraduationCap size={13} /> Master Class Assessment</span>
            )}
            <PriceOffer offer={offer} size="sm" />
          </div>

          <h1 className={styles.h1}>{title}</h1>
          <p className={styles.lede}>{detail}</p>

          {lesson && (
            <div className={styles.moduleMeta} style={{ marginTop: 10 }}>
              <span><Clock size={14} /> {lesson.estimatedTime}</span>
              <span>{lesson.examples.length} worked A-vs-B evaluation</span>
              <span>{mcqCount(lesson.quiz.questions)} graded quiz questions + written practice</span>
            </div>
          )}

          {lesson && (
            <section className={styles.teaserCard}>
              <h2 className={styles.teaserHeading}>What you will master in this class</h2>
              <ul className={styles.goals}>
                {lesson.goals.map((goal) => (
                  <li key={goal}><CheckCircle size={16} color="var(--accent-primary)" /> {goal}</li>
                ))}
              </ul>

              {leadImage && (
                <div className={styles.teaserVisual}>
                  <div className={styles.teaserVisualTag}>
                    <Lock size={12} /> Inside Class {String(lesson.number).padStart(2, "0")} · Hands-on tool walkthrough
                  </div>
                  <img src={academyImageSrc(leadImage.file)} alt={leadCaption ?? lesson.title} loading="lazy" decoding="async" />
                  {leadCaption && <p className={styles.teaserCaption}>{leadCaption}</p>}
                </div>
              )}
            </section>
          )}

          <section className={styles.block}>
            <Card>
              <div className={styles.paywallGrid}>
                <div>
                  <span className={styles.upsellPill}>One-Time Unlock · Lifetime Access</span>
                  <h2 className={styles.h2}>{COURSE_NAME}</h2>
                  <p className={styles.sub}>
                    Unlock {lesson ? `Class ${String(lesson.number).padStart(2, "0")} and all ${course.modules.length} practical classes` : `all ${course.modules.length} classes and the ${examMins}-minute Final Exam`} across CV tailoring, screening, RLHF, fact-checking, coding, SQL, medical scribing, STEM math, and robotics annotation.
                  </p>
                  <ul className={styles.compactChecklist}>
                    <li><CheckCircle2 size={16} /> All {course.modules.length} self-paced classes &amp; worked A-vs-B rubric breakdowns</li>
                    <li><CheckCircle2 size={16} /> Interactive quizzes with instant scoring &amp; model written answers</li>
                    <li><CheckCircle2 size={16} /> Timed {examMins}-minute Final Exam ({examMcqs} MCQs + {examLabs} image annotation labs + {examWritten} practical evaluations)</li>
                  </ul>
                </div>

                <div className={styles.checkoutPanel}>
                  <PriceOffer offer={offer} />
                  <p className={styles.checkoutHint}>
                    {lesson
                      ? `Opens "${lesson.title}" immediately after payment.`
                      : `Unlocks all ${course.modules.length} classes right after payment. Complete every class quiz to sit the Final Exam.`}
                  </p>
                  <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={returnPath} />
                  {!signedIn && (
                    <p className={styles.signInNote}>
                      Already bought the class?{" "}
                      <Link href={loginPath(returnPath)}>
                        Sign in to open <ArrowRight size={13} />
                      </Link>
                    </p>
                  )}
                </div>
              </div>

              {previewLesson && (
                <div className={styles.escapeBar}>
                  <span>Want to experience a full class before buying?</span>
                  <Link href={lessonPath(previewLesson.slug)} className={styles.escapeLink}>
                    <PlayCircle size={16} /> Try Class 01 Free (No Account Needed) <ArrowRight size={14} />
                  </Link>
                </div>
              )}
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
