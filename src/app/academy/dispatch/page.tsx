import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
} from "lucide-react";
import { Markdown } from "@/components/academy/Markdown";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";
import styles from "@/components/academy/academy.module.css";
import { DISPATCH_BIBLE_COVER, courseShareImage } from "@/lib/academy/covers";
import { hasAccess } from "@/lib/shop/access";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";
import { TRAINER_HOME } from "@/lib/academy/course";
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_EXAM,
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
  dispatchLessonPath,
  dispatchModulesByPart,
  isDispatchPreviewLesson,
  mcqCount,
} from "@/lib/dispatch/course";
import { loadDispatchViewer } from "@/lib/dispatch/progress";

export const dynamic = "force-dynamic";

const description =
  "Learn to price freight, negotiate with brokers, and track loads from pickup to delivery. Read chapter 1 free.";

export const metadata: Metadata = {
  title: DISPATCH_COURSE_NAME,
  description,
  openGraph: { title: DISPATCH_COURSE_NAME, description, images: [courseShareImage(DISPATCH_BIBLE_COVER)] },
  twitter: { card: "summary_large_image", title: DISPATCH_COURSE_NAME, description, images: [courseShareImage(DISPATCH_BIBLE_COVER)] },
};

const TRACK_SHOWCASE = [
  {
    tag: "Chapters 1–4",
    title: "Equipment, load boards and carrier rules",
    desc: "Match a trailer to a load and learn what to check before working with a broker.",
    href: "/academy/dispatch/commercial-equipment-and-trailer-specifications",
  },
  {
    tag: "Chapters 5–7",
    title: "Load pricing, paperwork and driver hours",
    desc: "Calculate pay per mile with empty miles included. Review a rate confirmation and plan around a driver’s hours.",
    href: "/academy/dispatch/freight-math-rpm-and-market-lane-strategy",
  },
  {
    tag: "Chapters 8–9",
    title: "Broker calls and delays",
    desc: "Practice a rate negotiation and learn what to do when a truck breaks down or a delivery is late.",
    href: "/academy/dispatch/emergency-response-protocols-and-crisis-playbooks",
  },
  {
    tag: "Chapters 10–12",
    title: "Running a dispatch desk from Nigeria",
    desc: "Review phone and payment options, and plan a workday across Nigerian and U.S. time zones.",
    href: "/academy/dispatch/operating-us-dispatch-agency-from-nigeria",
  },
];

export default async function DispatchBiblePage() {
  const { userId, progress } = await loadDispatchViewer();
  const owned = userId ? await hasAccess(userId, DISPATCH_PRODUCT_ID).catch(() => false) : false;
  const offer = await loadCatalogOffer(DISPATCH_PRODUCT_ID);
  const parts = dispatchModulesByPart();
  const previewModule = dispatchCourse.modules[0];
  const completed = new Set(progress?.completed ?? []);
  const doneCount = dispatchCourse.modules.filter((item) => completed.has(item.slug)).length;
  const examUnlocked = owned && doneCount === dispatchCourse.modules.length;
  const examMcqs = mcqCount(dispatchCourse.finalExam.questions);
  const examLabs = dispatchCourse.finalExam.questions.filter((q) => q.type === "annotation").length;
  const examWritten = dispatchCourse.finalExam.questions.filter((q) => q.type === "written").length;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <div className={styles.courseHero}>
              <div className={styles.courseIntro}>
                <Link href={TRAINER_HOME} className={styles.back}>
                  <ArrowLeft size={15} /> Work Proxy Academy
                </Link>
                <Heading
                  title={DISPATCH_COURSE_NAME}
                  lede="Learn how to book U.S. freight from a remote dispatch desk: price a lane, negotiate with brokers, and manage a load from pickup to delivery."
                  eyebrow={
                    <span className={styles.courseFacts}>{dispatchCourse.modules.length} chapters · {dispatchCourse.finalExam.timeLimitMinutes}-minute exam</span>
                  }
                />
                <div className={styles.actions}>
                  {owned ? (
                    <>
                      <Button href="#chapters">Continue chapters</Button>
                      <Button href={DISPATCH_EXAM} variant={examUnlocked ? "dark" : "ghost"}>
                        {examUnlocked ? "Take Certification Exam" : `Certification Exam (${doneCount}/${dispatchCourse.modules.length} done)`}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button href={dispatchLessonPath(previewModule.slug)}>
                        Read chapter 1 free
                      </Button>
                      <Button href="#buy" variant="dark">
                        See price and access
                      </Button>
                      <Button href="#chapters" variant="ghost">
                        See chapters
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <Image
                {...DISPATCH_BIBLE_COVER}
                alt=""
                className={styles.courseHeroCover}
                unoptimized
                loading="eager"
                fetchPriority="high"
              />
            </div>

            {userId && progress && (
              <div className={styles.progress}>
                <strong>{doneCount} of {dispatchCourse.modules.length} chapters complete</strong>
                <div className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${Math.round((doneCount / dispatchCourse.modules.length) * 100)}%` }} />
                </div>
                <span className={styles.moduleMeta}>
                  {progress.exam
                    ? `Certification Exam ${progress.exam.passed ? "passed" : "not passed"} · ${progress.exam.totalPoints}/${dispatchCourse.finalExam.passMark.totalPoints} points`
                    : "Certification Exam not recorded yet"}
                </span>
              </div>
            )}
            {userId && !progress && (
              <p className={styles.sub}>You are signed in. Progress could not be loaded right now.</p>
            )}
            {!userId && (
              <p className={styles.heroFootnote}>
                Read chapter 1 and take the quiz without an account.{" "}
                <Link href={`/auth/login?next=${encodeURIComponent(DISPATCH_HOME)}`}>Sign in</Link> to save your scores.
              </p>
            )}
          </div>
        </div>
      </header>

      <div className={styles.wrap}>
        {!owned && previewModule && (
          <section className={styles.section} aria-label="Free chapter preview">
            <div className={`${styles.spotlightCard} ${styles.spotlightSingle}`}>
              <div className={styles.spotlightContent}>
                <span className={styles.upsellPill}>
                  Free first chapter
                </span>
                <h2 className={styles.spotlightTitle}>
                  What can an independent dispatcher charge?
                </h2>
                <p className={styles.sub}>
                  Work through fee examples in dollars and naira, then try the quiz. The figures are examples, not earnings forecasts.
                </p>
                <div className={styles.spotlightActions}>
                  <Link href={dispatchLessonPath(previewModule.slug)} className="wp-btn wp-btn-primary">
                    Read chapter 1 ({previewModule.estimatedTime}) <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            </div>
          </section>
        )}

        {!owned && (
          <section className={styles.section}>
            <h2 className={styles.h2}>What you’ll learn</h2>
            <p className={styles.sub}>
              Each chapter includes a worked example, a practice task and a quiz.
            </p>
            <div className={styles.showcaseGrid}>
              {TRACK_SHOWCASE.map((item) => (
                <Link key={item.title} href={item.href} className={styles.showcaseCard}>
                  <div className={styles.showcaseBody}>
                    <span className={styles.sneakBadge}>{item.tag}</span>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                    <span className={styles.showcaseLink}>
                      Preview chapter <ArrowRight size={14} aria-hidden />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className={styles.section} id="buy">
          <Card>
            <div className={styles.paywallGrid}>
              <div>
                <span className={styles.upsellPill}>
                  {owned ? "Enrolled" : "Full course"}
                </span>
                <h2 className={styles.h2}>
                  {owned ? "You own The Dispatch Bible (2026 Edition)" : `Unlock all ${dispatchCourse.modules.length} chapters, quizzes & the Certification Exam`}
                </h2>
                <p className={styles.sub}>
                  {owned
                    ? `All ${dispatchCourse.modules.length} chapters, case studies, scripts, quizzes, and the ${dispatchCourse.finalExam.timeLimitMinutes}-minute Certification Exam (unlocks once all chapters are complete) are active on your account.`
                    : "Practice choosing a load, checking the paperwork, and handling problems between pickup and delivery."}
                </p>

                {!owned && (
                  <div className={styles.compareCols}>
                    <div className={styles.compareBox}>
                      <strong>Free Preview (₦0)</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> Chapter 01: Earning in USD from Nigeria — Benefits &amp; Income Breakdown</li>
                        <li><CheckCircle2 size={15} /> Worked fee examples, a case study and a quiz</li>
                      </ul>
                    </div>
                    <div className={`${styles.compareBox} ${styles.compareBoxFeatured}`}>
                      <strong>Full Dispatch Bible</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> All {dispatchCourse.modules.length} chapters</li>
                        <li><CheckCircle2 size={15} /> Trailer specs, rate calculations, rate confirmations and driver hours</li>
                        <li><CheckCircle2 size={15} /> Word-for-word phone scripts, email templates &amp; 8 crisis playbooks</li>
                        <li><CheckCircle2 size={15} /> Phone and payment options for dispatching from Nigeria</li>
                        <li><CheckCircle2 size={15} /> {dispatchCourse.finalExam.timeLimitMinutes}-min Certification Exam + interactive RateCon &amp; ELD labs</li>
                      </ul>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.checkoutPanel}>
                <div className={styles.checkoutLabel}>
                  <Award size={15} /> One-time payment · Lifetime access
                </div>
                <PriceOffer offer={offer} />
                <p className={styles.checkoutHint}>
                  {owned
                    ? "Jump into any chapter below."
                    : "Pay by card or with your Work Proxy wallet."}
                </p>
                <BuyProduct productId={DISPATCH_PRODUCT_ID} returnPath={DISPATCH_HOME} />
              </div>
            </div>
          </Card>
        </section>

        <section id="chapters" className={styles.section}>
          <h2 className={styles.h2}>Full {dispatchCourse.modules.length}-chapter table of contents</h2>
          <p className={styles.sub}>
            Read chapter 1 free or preview the topics in any chapter.
          </p>
          {parts.map((group) => (
            <div key={group.part} className={styles.part}>
              <div className={styles.partLabel}>{group.part}</div>
              <div className={styles.moduleGrid}>
                {group.modules.map((item) => {
                  const quiz = progress?.quizzes[item.slug];
                  const finished = completed.has(item.slug);
                  const free = isDispatchPreviewLesson(item.slug);
                  return (
                    <Link
                      key={item.slug}
                      href={dispatchLessonPath(item.slug)}
                      className={`${styles.moduleCard} ${free && !owned ? styles.moduleCardFree : ""}`}
                    >
                      <div className={styles.moduleTop}>
                        <span className={styles.moduleIndex}>{String(item.number).padStart(2, "0")}</span>
                        {finished ? (
                          <span className={styles.done}><CheckCircle size={16} /> Done</span>
                        ) : free ? (
                          <span className="badge badge-green">Free preview — Start here</span>
                        ) : owned ? (
                          <span className="badge badge-blue">Unlocked</span>
                        ) : (
                          <span className={styles.lockPill}><Lock size={12} /> Preview chapter</span>
                        )}
                      </div>
                      <h3 className={styles.moduleTitle}>{item.title}</h3>
                      {free
                        ? <p className={styles.moduleGoal}>Compare sample dispatch fees and take the quiz.</p>
                        : item.goals[0] && <p className={styles.moduleGoal}>{item.goals[0]}</p>}
                      <div className={styles.moduleMeta}>
                        <span><Clock size={13} /> {item.estimatedTime}</span>
                        <span>{mcqCount(item.quiz.questions)} quiz questions</span>
                        {quiz && <span>Score {quiz.correct}/{quiz.total}</span>}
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
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
              <span className="badge badge-violet"><GraduationCap size={13} /> Certification Exam</span>
              {owned && !examUnlocked && (
                <span className="badge badge-amber"><Lock size={12} /> Unlocks after all {dispatchCourse.modules.length} chapters ({doneCount}/{dispatchCourse.modules.length} done)</span>
              )}
              {examUnlocked && (
                <span className="badge badge-green">Unlocked · Ready to Sit</span>
              )}
            </div>
            <h2 className={styles.h2}>{dispatchCourse.finalExam.timeLimitMinutes}-Minute Dispatch Bible Certification Exam</h2>
            <p className={styles.sub}>
              {dispatchCourse.finalExam.timeLimitMinutes} minutes · Pass mark {dispatchCourse.finalExam.passMark.passPoints} of {dispatchCourse.finalExam.passMark.totalPoints} ({dispatchCourse.finalExam.passMark.percent}%). Includes {examMcqs} freight law, math, HOS &amp; crisis MCQs, {examLabs} interactive RateCon &amp; ELD visual inspection canvas labs, and {examWritten} practical dispatch simulations. Unlocks automatically once all {dispatchCourse.modules.length} chapters are complete.
            </p>
            <Button href={DISPATCH_EXAM}>
              {examUnlocked ? "Start the Certification Exam" : owned ? `View Exam Progress (${doneCount}/${dispatchCourse.modules.length} chapters)` : "Preview the Certification Exam"}
            </Button>
          </Card>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>Course guide and resources</h2>
          <p className={styles.sub}>How to use this field manual, regulatory disclaimer, and the complete bookmarked directory of load boards, VoIP providers, USD banking rails, and dispatch simulators.</p>
          {[...dispatchCourse.intro, ...dispatchCourse.appendix].map((section, idx) => (
            <details key={section.title} className={styles.guideDetails} open={idx === 0}>
              <summary>{section.title}</summary>
              <div className={styles.guideBody}>
                <Markdown source={section.markdown} />
              </div>
            </details>
          ))}
        </section>

        <section className={styles.section}>
          <div className={styles.footerNote}>
            <p>{dispatchCourse.disclaimer} · {dispatchCourse.edition}.</p>
            <Link href={TRAINER_HOME}>Explore AI Training Master Class →</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
