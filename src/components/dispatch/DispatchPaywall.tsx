import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle, CheckCircle2, Clock, GraduationCap, Lock, PlayCircle } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Card } from "@/components/ui/Card";
import { academyImageSrc, splitImageText } from "@/lib/academy/render";
import { loginPath } from "@/lib/academy/course";
import type { CourseModule } from "@/lib/academy/types";
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
  dispatchLessonPath,
  mcqCount,
} from "@/lib/dispatch/course";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";
import styles from "@/components/academy/academy.module.css";

export async function DispatchPaywall({
  title,
  detail,
  lesson,
  signedIn = false,
  returnPath = DISPATCH_HOME,
}: {
  title: string;
  detail: string;
  lesson?: CourseModule;
  signedIn?: boolean;
  returnPath?: string;
}) {
  const offer = await loadCatalogOffer(DISPATCH_PRODUCT_ID);
  const previewLesson = dispatchCourse.modules[0];
  const leadImage = lesson?.images[0] ?? null;
  const leadCaption = leadImage ? splitImageText(leadImage.alt).caption : null;
  const examMcqs = mcqCount(dispatchCourse.finalExam.questions);
  const examLabs = dispatchCourse.finalExam.questions.filter((q) => q.type === "annotation").length;
  const examWritten = dispatchCourse.finalExam.questions.filter((q) => q.type === "written").length;
  const examMins = dispatchCourse.finalExam.timeLimitMinutes;

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={DISPATCH_HOME} className={styles.back}><ArrowLeft size={15} /> All chapters</Link>

          <div className={styles.kicker}>
            {lesson ? (
              <>
                <span className="badge badge-blue">{lesson.part}</span>
                <span className="badge badge-amber"><Lock size={12} /> Chapter {String(lesson.number).padStart(2, "0")} of {dispatchCourse.modules.length}</span>
              </>
            ) : (
              <span className="badge badge-violet"><GraduationCap size={13} /> Freight Dispatch Certification Exam</span>
            )}
            <PriceOffer offer={offer} size="sm" />
          </div>

          <h1 className={styles.h1}>{title}</h1>
          <p className={styles.lede}>{detail}</p>

          {lesson && (
            <div className={styles.moduleMeta} style={{ marginTop: 10 }}>
              <span><Clock size={14} /> {lesson.estimatedTime}</span>
              <span>{lesson.examples.length} worked dispatch case study</span>
              <span>{mcqCount(lesson.quiz.questions)} graded quiz questions + written drill</span>
            </div>
          )}

          {lesson && (
            <section className={styles.teaserCard}>
              <h2 className={styles.teaserHeading}>What you will master in Chapter {String(lesson.number).padStart(2, "0")}</h2>
              <ul className={styles.goals}>
                {lesson.goals.map((goal) => (
                  <li key={goal}><CheckCircle size={16} color="var(--accent-primary)" /> {goal}</li>
                ))}
              </ul>

              {leadImage && (
                <div className={styles.teaserVisual}>
                  <div className={styles.teaserVisualTag}>
                    <Lock size={12} /> Inside Chapter {String(lesson.number).padStart(2, "0")} · Visual field diagram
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
                  <h2 className={styles.h2}>{DISPATCH_COURSE_NAME}</h2>
                  <p className={styles.sub}>
                    Unlock {lesson ? `Chapter ${String(lesson.number).padStart(2, "0")} and all ${dispatchCourse.modules.length} chapters` : `all ${dispatchCourse.modules.length} chapters and the ${examMins}-minute Certification Exam`} covering 49 CFR § 371.2 law, trailer specs, RPM/deadhead math, HOS compliance, broker negotiation scripts, crisis playbooks, and operating a US dispatch agency from Nigeria.
                  </p>
                  <ul className={styles.compactChecklist}>
                    <li><CheckCircle2 size={16} /> All {dispatchCourse.modules.length} chapters, diagrams, broker scripts &amp; email templates</li>
                    <li><CheckCircle2 size={16} /> Interactive chapter quizzes with instant scoring &amp; model written drills</li>
                    <li><CheckCircle2 size={16} /> Timed {examMins}-minute Certification Exam ({examMcqs} MCQs + {examLabs} RateCon/ELD inspection labs + {examWritten} dispatch simulations)</li>
                  </ul>
                </div>

                <div className={styles.checkoutPanel}>
                  <PriceOffer offer={offer} />
                  <p className={styles.checkoutHint}>
                    {lesson
                      ? `Opens "${lesson.title}" immediately after payment.`
                      : `Unlocks all ${dispatchCourse.modules.length} chapters right after payment. Complete every chapter quiz to sit the Certification Exam.`}
                  </p>
                  <BuyProduct productId={DISPATCH_PRODUCT_ID} returnPath={returnPath} />
                  {!signedIn && (
                    <p className={styles.signInNote}>
                      Already bought The Dispatch Bible?{" "}
                      <Link href={loginPath(returnPath)}>
                        Sign in to open <ArrowRight size={13} />
                      </Link>
                    </p>
                  )}
                </div>
              </div>

              {previewLesson && (
                <div className={styles.escapeBar}>
                  <span>Want to read Chapter 01 before buying?</span>
                  <Link href={dispatchLessonPath(previewLesson.slug)} className={styles.escapeLink}>
                    <PlayCircle size={16} /> Try Chapter 01 Free (No Account Needed) <ArrowRight size={14} />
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
