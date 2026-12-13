import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Lock, Sparkles } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import type { CourseModule } from "@/lib/academy/types";
import { MASTERCLASS_PRODUCT_ID, TRAINER_HOME, course, lessonPath, loginPath, mcqCount } from "@/lib/academy/course";
import type { PriceOfferView } from "@/lib/shop/compare-at";
import styles from "./academy.module.css";

const SNEAK_PEEKS = [
  {
    badge: "Class 02 · CV & Application Gate",
    title: "Tailor Your CV for Any AI Job",
    copy: "Reframe your real job history into an ATS-clean AI Evaluator CV without invented claims or keyword-stuffing traps.",
    img: "/academy/images/mock_m02_cv_tailoring.jpg",
  },
  {
    badge: "Classes 11–16 · Specialist Pay",
    title: "Coding, SQL, Medical & STEM Tracks",
    copy: "Move out of crowded generalist queues into higher-paying Python debugging, SQL joins, HIPAA SOAP, and LaTeX math.",
    img: "/academy/images/mock_m12_interview.jpg",
  },
  {
    badge: "Classes 17–19 · Multimodal AI",
    title: "Robotics & Smart-Glasses Video",
    copy: "Annotate real robot episodes, gripper force telemetry, failure root causes, and first-person point-of-no-return clips.",
    img: "/academy/images/mock_m18_ego.jpg",
  },
];

export function PreviewUpsell({
  offer,
  nextLesson,
  signedIn,
}: {
  offer: PriceOfferView | null;
  nextLesson: CourseModule | null;
  signedIn: boolean;
}) {
  const destination = nextLesson ? lessonPath(nextLesson.slug) : TRAINER_HOME;
  const remaining = course.modules.length - 1;
  const examMcqs = mcqCount(course.finalExam.questions);
  const examLabs = course.finalExam.questions.filter((q) => q.type === "annotation").length;
  const examWritten = course.finalExam.questions.filter((q) => q.type === "written").length;
  const examMins = course.finalExam.timeLimitMinutes;

  return (
    <section className={styles.upsellBox} aria-label="Unlock the full AI Training Master Class">
      <div className={styles.upsellTop}>
        <span className={styles.upsellPill}>
          <Sparkles size={14} /> Free Preview Complete · {remaining} Classes + Final Exam Remaining
        </span>
        <h2 className={styles.upsellTitle}>
          Ready to tailor your CV, pass platform screenings, and unlock higher-paying tracks?
        </h2>
        <p className={styles.upsellLede}>
          You just finished Class 01. Unlock the remaining {remaining} hands-on classes, worked A-vs-B evaluations, interactive
          graded quizzes, and the {examMins}-minute Final Exam with a single one-time payment.
        </p>
      </div>

      <div className={styles.sneakGrid}>
        {SNEAK_PEEKS.map((item) => (
          <div key={item.title} className={styles.sneakCard}>
            <img src={item.img} alt={item.title} loading="lazy" decoding="async" />
            <div className={styles.sneakBody}>
              <span className={styles.sneakBadge}>{item.badge}</span>
              <h3>{item.title}</h3>
              <p>{item.copy}</p>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.upsellColumns}>
        <ul className={styles.benefitList}>
          <li>
            <CheckCircle2 size={17} />
            <span><b>Up next — Class 02 ({nextLesson?.title ?? "How to Tailor Your CV"}):</b> build an ATS-proof AI Evaluator CV using Work Proxy&apos;s V7 rubric-bridge method.</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span><b>All 5 progressive tracks (Classes 01–{course.modules.length}):</b> CV Tailoring, Screening, RLHF, Fact-Checking, Safety, JSON, Python/SQL, Medical, STEM, and Robotics.</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span><b>{examMins}-Minute Graded Final Exam:</b> {examMcqs} timed MCQs + {examLabs} image annotation labs + {examWritten} practical rubric evaluations modelled on real platform assessments.</span>
          </li>
          <li>
            <Award size={17} />
            <span><b>One-time payment, lifetime access:</b> no recurring subscription — pay from your Work Proxy Wallet or directly by card.</span>
          </li>
        </ul>

        <div className={styles.checkoutPanel}>
          <div className={styles.checkoutLabel}>
            <Lock size={14} /> Instant Full-Course Unlock
          </div>
          <PriceOffer offer={offer} />
          <p className={styles.checkoutHint}>
            Unlocks {nextLesson ? `Class 02 (${nextLesson.title})` : `all ${course.modules.length} classes`} and every quiz immediately after checkout.
          </p>
          <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={destination} />
          {!signedIn && (
            <p className={styles.signInNote}>
              Already unlocked the Master Class?{" "}
              <Link href={loginPath(destination)}>
                Sign in to continue <ArrowRight size={13} />
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
