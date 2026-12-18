import Link from "next/link";
import { ArrowRight, Award, CheckCircle2, Lock, Sparkles } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { loginPath } from "@/lib/academy/course";
import type { CourseModule } from "@/lib/academy/types";
import {
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
  dispatchLessonPath,
  mcqCount,
} from "@/lib/dispatch/course";
import type { PriceOfferView } from "@/lib/shop/compare-at";
import styles from "@/components/academy/academy.module.css";

const SNEAK_PEEKS = [
  {
    badge: "Chapter 03 · Trailer & Axle Specs",
    title: "Master All 10 Commercial Equipment Types",
    copy: "Recite exact payload limits, deck heights, Grade 70 chains, 8-ft lumber tarps, and California KPRA rules on broker calls.",
    img: "/academy/images/dispatch_equipment.jpg",
  },
  {
    badge: "Chapters 05–07 · Math, Docs & HOS",
    title: "All-In RPM Math, RateCon Audits & HOS",
    copy: "Spot deadhead margin traps in 60 seconds, strike predatory RateCon clauses, and enforce 11/14/30/70 FMCSA clock rules.",
    img: "/academy/images/dispatch_rpm_math.jpg",
  },
  {
    badge: "Chapter 12 · Nigeria-to-USA Ops",
    title: "Run a US Dispatch Desk from Nigeria",
    copy: "Set up +1 US VoIP numbers, collect weekly 5%–10% USD fees via Grey/Raenest/Payoneer ACH, and sync WAT to US hours.",
    img: "/academy/images/dispatch_nigeria_us.jpg",
  },
];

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
  const examMcqs = mcqCount(dispatchCourse.finalExam.questions);
  const examLabs = dispatchCourse.finalExam.questions.filter((q) => q.type === "annotation").length;
  const examWritten = dispatchCourse.finalExam.questions.filter((q) => q.type === "written").length;
  const examMins = dispatchCourse.finalExam.timeLimitMinutes;

  return (
    <section className={styles.upsellBox} aria-label="Unlock The Dispatch Bible">
      <div className={styles.upsellTop}>
        <span className={styles.upsellPill}>
          <Sparkles size={14} /> Free Preview Complete · {remaining} Chapters + Certification Exam Remaining
        </span>
        <h2 className={styles.upsellTitle}>
          Ready to turn this opportunity into $2,000–$10,000+/month from Nigeria?
        </h2>
        <p className={styles.upsellLede}>
          You just finished Chapter 01 and saw the exact numbers. Unlock the remaining {remaining} operational chapters — federal agency rules,
          trailer specs, freight math, word-for-word broker negotiation scripts, 8 emergency playbooks, Nigeria-to-USA VoIP/banking setup, and the {examMins}-minute Certification Exam.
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
            <span><b>Up next — Chapter 02 ({nextLesson?.title ?? "Freight Ecosystem & Legal Boundaries"}):</b> learn how Shippers, Brokers, Carriers &amp; Dispatchers fit together and stay 100% legal under 49 CFR § 371.2 without a $75k bond.</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span><b>All {dispatchCourse.modules.length} Chapters (2026 Edition):</b> USD earnings roadmap, 49 CFR § 371.2 law, trailer and niche specs, DAT/Truckstop and Amazon Relay, RPM and break-even math, booking SOP, HOS and the 80,000 lb check, call scripts, detention and layover, freight regions, crisis playbooks, and Nigeria-to-USA ops.</span>
          </li>
          <li>
            <CheckCircle2 size={17} />
            <span><b>{examMins}-Minute Certification Exam:</b> {examMcqs} scenario MCQs + {examLabs} interactive RateCon &amp; ELD inspection labs + {examWritten} practical dispatch simulations.</span>
          </li>
          <li>
            <Award size={17} />
            <span><b>One-time payment (₦20,000 launch discount from ₦30,000):</b> lifetime access — pay from your Work Proxy Wallet or directly by card.</span>
          </li>
        </ul>

        <div className={styles.checkoutPanel}>
          <div className={styles.checkoutLabel}>
            <Lock size={14} /> Instant Full-Manual Unlock
          </div>
          <PriceOffer offer={offer} />
          <p className={styles.checkoutHint}>
            Unlocks {nextLesson ? `Chapter 02 (${nextLesson.title})` : `all ${dispatchCourse.modules.length} chapters`} and every quiz immediately after checkout.
          </p>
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
