import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import type { CourseModule } from "@/lib/academy/types";
import { MASTERCLASS_PRODUCT_ID, TRAINER_HOME, course, lessonPath, loginPath } from "@/lib/academy/course";
import type { PriceOfferView } from "@/lib/shop/compare-at";
import styles from "./academy.module.css";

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
  const examMins = course.finalExam.timeLimitMinutes;

  return (
    <section className={styles.upsellBox} aria-label="Unlock the full AI Training Master Class">
      <div className={styles.upsellTop}>
        <h2 className={styles.upsellTitle}>Continue with AI Training Master Class</h2>
        <p className={styles.upsellLede}>Tailor a CV, compare AI answers and practice specialist tasks.</p>
      </div>

      <div className={styles.upsellColumns}>
        <ul className={styles.benefitList}>
          {nextLesson && (
            <li><CheckCircle2 size={17} aria-hidden /> <span><b>Next lesson:</b> {nextLesson.title}</span></li>
          )}
          <li><CheckCircle2 size={17} aria-hidden /> <span>{remaining} more classes, quizzes and a {examMins}-minute final exam.</span></li>
          <li><CheckCircle2 size={17} aria-hidden /> <span>One-time payment by card or Work Proxy wallet.</span></li>
        </ul>

        <div className={styles.checkoutPanel}>
          <div className={styles.checkoutLabel}>Full course</div>
          <PriceOffer offer={offer} />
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
