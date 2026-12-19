import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { loginPath } from "@/lib/academy/course";
import type { CourseModule } from "@/lib/academy/types";
import {
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
  dispatchLessonPath,
} from "@/lib/dispatch/course";
import type { PriceOfferView } from "@/lib/shop/compare-at";
import styles from "@/components/academy/academy.module.css";

export function DispatchPreviewUpsell({
  offer,
  nextLesson,
  signedIn,
}: {
  offer: PriceOfferView | null;
  nextLesson: CourseModule | null;
  signedIn: boolean;
}) {
  const destination = nextLesson ? dispatchLessonPath(nextLesson.slug) : DISPATCH_HOME;
  const remaining = dispatchCourse.modules.length - 1;
  const examMins = dispatchCourse.finalExam.timeLimitMinutes;

  return (
    <section className={styles.upsellBox} aria-label="Unlock The Dispatch Bible">
      <div className={styles.upsellTop}>
        <h2 className={styles.upsellTitle}>Continue with The Dispatch Bible</h2>
        <p className={styles.upsellLede}>Price loads, review rate confirmations and practice broker calls.</p>
      </div>

      <div className={styles.upsellColumns}>
        <ul className={styles.benefitList}>
          {nextLesson && (
            <li><CheckCircle2 size={17} aria-hidden /> <span><b>Next lesson:</b> {nextLesson.title}</span></li>
          )}
          <li><CheckCircle2 size={17} aria-hidden /> <span>{remaining} more chapters, quizzes and a {examMins}-minute final exam.</span></li>
          <li><CheckCircle2 size={17} aria-hidden /> <span>One-time payment by card or Work Proxy wallet.</span></li>
        </ul>

        <div className={styles.checkoutPanel}>
          <div className={styles.checkoutLabel}>Full course</div>
          <PriceOffer offer={offer} />
          <BuyProduct productId={DISPATCH_PRODUCT_ID} returnPath={destination} />
          {!signedIn && (
            <p className={styles.signInNote}>
              Already unlocked The Dispatch Bible?{" "}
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
