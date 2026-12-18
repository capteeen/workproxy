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
  PlayCircle,
  Sparkles,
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
  `The Complete Beginner-to-Pro Field Manual for Independent Freight Dispatching (2026 Edition): ${dispatchCourse.modules.length} chapters starting with USD/Naira income potential for Nigerians, followed by 49 CFR § 371.2 law, RPM freight math, FMCSA HOS, broker-call playbooks, freight regions, owner-operator break-even, Nigeria-to-USA operations, chapter quizzes, and a 60-minute certification exam.`;

export const metadata: Metadata = {
  title: DISPATCH_COURSE_NAME,
  description,
  openGraph: { title: DISPATCH_COURSE_NAME, description, images: [courseShareImage(DISPATCH_BIBLE_COVER)] },
  twitter: { card: "summary_large_image", title: DISPATCH_COURSE_NAME, description, images: [courseShareImage(DISPATCH_BIBLE_COVER)] },
};

const TRACK_SHOWCASE = [
  {
    tag: "Chapters 01–04 · USD Income, Law & Specs",
    title: "Nigerian USD Income Potential, 49 CFR § 371.2 & 10 Trailer Specs",
    desc: "See the exact $2k–$20k+/mo fleet math, stay 100% compliant as a carrier agent, pass 30-second broker equipment calls, and vet DAT credit.",
    img: "/academy/images/dispatch_equipment.jpg",
    href: "/academy/dispatch/commercial-equipment-and-trailer-specifications",
  },
  {
    tag: "Chapters 05–07 · Freight Math, RateCons & HOS",
    title: "All-In RPM Math, 8-Point RateCon Audits & FMCSA Clocks",
    desc: "Calculate deadhead margin drag in 60 seconds, strike predatory fine-print clauses, and plan legal 50–55 mph solo transit schedules.",
    img: "/academy/images/dispatch_rpm_math.jpg",
    href: "/academy/dispatch/freight-math-rpm-and-market-lane-strategy",
  },
  {
    tag: "Chapters 08–09 · Scripts & Crisis Playbooks",
    title: "Word-for-Word Broker Calls & 8 Emergency Playbooks",
    desc: "Anchor high with DAT RateView, overcome new-authority objections, recover TONU/detention fees, and resolve breakdowns or OS&D claims.",
    img: "/academy/images/dispatch_crisis.jpg",
    href: "/academy/dispatch/emergency-response-protocols-and-crisis-playbooks",
  },
  {
    tag: "Chapters 10–12 · Scaling & Nigeria-to-USA Ops",
    title: "Launch a US Dispatch Agency Remotely from Nigeria",
    desc: "Deploy +1 US VoIP numbers with call recording, collect weekly 5%–10% USD fees via Grey/Raenest/Payoneer ACH, and sync WAT to US hours.",
    img: "/academy/images/dispatch_nigeria_us.jpg",
    href: "/academy/dispatch/operating-us-dispatch-agency-from-nigeria",
  },
  {
    tag: "Chapters 13–21 · Desk Playbooks",
    title: "Call Scripts, Regions, Break-Even RPM & a 3-Truck Day",
    desc: "Word-for-word broker calls, detention and layover scripts, the trailer pay matrix, Region 1 versus Region 6, owner-operator break-even, new-MC brokers, and the five mistakes that leak a week.",
    img: "/academy/images/dispatch_workflow.jpg",
    href: "/academy/dispatch/broker-call-scripts-glossary-and-negotiation-playbook",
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
  const quizItems = dispatchCourse.modules.reduce((sum, item) => sum + item.quiz.questions.length, 0);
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
                    <>
                      <PriceOffer offer={offer} size="sm" />
                      <span className="badge badge-green">Chapter 01 Free Preview</span>
                      <span className="badge badge-blue">{dispatchCourse.modules.length} Chapters + Certification Exam</span>
                    </>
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
                        Start Free Chapter 01
                      </Button>
                      <Button href="#buy" variant="dark">
                        Unlock All {dispatchCourse.modules.length} Chapters (₦20,000)
                      </Button>
                      <Button href="#chapters" variant="ghost">
                        See full table of contents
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

            <div className={styles.proofStrip}>
              <div>
                <strong>{dispatchCourse.modules.length} Field Chapters</strong>
                <span>{parts.length} parts from USD earnings through desk playbooks and Nigeria-to-US ops</span>
              </div>
              <div>
                <strong>Scripts &amp; Playbooks</strong>
                <span>Broker phone scripts, email templates &amp; 8 crisis guides</span>
              </div>
              <div>
                <strong>Interactive Quizzes</strong>
                <span>{quizItems} chapter quiz items + worked dispatch case studies</span>
              </div>
              <div>
                <strong>{dispatchCourse.finalExam.timeLimitMinutes}-Min Certification</strong>
                <span>{examMcqs} MCQs, {examLabs} RateCon/ELD canvas labs &amp; {examWritten} simulations</span>
              </div>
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
                No account required to read Chapter 01 and try its quiz.{" "}
                <Link href={`/auth/login?next=${encodeURIComponent(DISPATCH_HOME)}`}>Sign in</Link> anytime to save quiz scores or unlock all {dispatchCourse.modules.length} chapters.
              </p>
            )}
          </div>
        </div>
      </header>

      <div className={styles.wrap}>
        {!owned && previewModule && (
          <section className={styles.section} aria-label="Free chapter preview">
            <div className={styles.spotlightCard}>
              <div className={styles.spotlightContent}>
                <span className={styles.upsellPill}>
                  <PlayCircle size={14} /> Free Interactive Sample · No Login Required
                </span>
                <h2 className={styles.spotlightTitle}>
                  Try Chapter 01 Free: {previewModule.title}
                </h2>
                <p className={styles.sub}>
                  Read the complete first chapter before paying a naira. See the exact weekly &amp; monthly USD and Naira income math
                  for 1 to 10 US trucks, the 7 advantages Nigerians have in dispatching, and test your numbers on the chapter quiz.
                </p>
                <ul className={styles.compactChecklist}>
                  {previewModule.goals.slice(0, 3).map((goal) => (
                    <li key={goal}><CheckCircle2 size={16} /> {goal}</li>
                  ))}
                </ul>
                <div className={styles.spotlightActions}>
                  <Link href={dispatchLessonPath(previewModule.slug)} className="wp-btn wp-btn-primary">
                    Open Free Chapter 01 ({previewModule.estimatedTime}) <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
              <Link href={dispatchLessonPath(previewModule.slug)} className={styles.spotlightVisual}>
                <img
                  src="/academy/images/dispatch_nigerian_income.jpg"
                  alt="Earning in USD from Nigeria: Independent Freight Dispatch Income Roadmap"
                  loading="eager"
                />
                <span>Click to read Chapter 01 + see the full USD/Naira breakdown →</span>
              </Link>
            </div>
          </section>
        )}

        {!owned && (
          <section className={styles.section}>
            <h2 className={styles.h2}>Inside the 2026 Field Manual</h2>
            <p className={styles.sub}>
              Every chapter combines visual operations diagrams, exact commercial freight formulas, real-world dispatch case studies,
              practice drills, and an interactive quiz. Click any track to preview its syllabus.
            </p>
            <div className={styles.showcaseGrid}>
              {TRACK_SHOWCASE.map((item) => (
                <Link key={item.title} href={item.href} className={styles.showcaseCard}>
                  <img src={item.img} alt={item.title} loading="lazy" decoding="async" />
                  <div className={styles.showcaseBody}>
                    <span className={styles.sneakBadge}>{item.tag}</span>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                    <span className={styles.showcaseLink}>
                      Preview chapter syllabus <ArrowRight size={14} />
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
                  <Sparkles size={14} /> {owned ? "Enrolled · Full Manual Active" : "Launch Discount · ₦30,000 → ₦20,000 (33% Off)"}
                </span>
                <h2 className={styles.h2}>
                  {owned ? "You own The Dispatch Bible (2026 Edition)" : `Unlock all ${dispatchCourse.modules.length} chapters, quizzes & the Certification Exam`}
                </h2>
                <p className={styles.sub}>
                  {owned
                    ? `All ${dispatchCourse.modules.length} chapters, case studies, scripts, quizzes, and the ${dispatchCourse.finalExam.timeLimitMinutes}-minute Certification Exam (unlocks once all chapters are complete) are active on your account.`
                    : "Go from complete beginner to confident independent freight dispatcher — able to vet brokers, calculate deadhead margins in 60 seconds, negotiate high-RPM US loads, and run a compliant dispatch desk from Nigeria."}
                </p>

                {!owned && (
                  <div className={styles.compareCols}>
                    <div className={styles.compareBox}>
                      <strong>Free Preview (₦0)</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> Chapter 01: Earning in USD from Nigeria — Benefits &amp; Income Breakdown</li>
                        <li><CheckCircle2 size={15} /> Real 1–10 truck USD/Naira math, pitch case study + chapter quiz</li>
                      </ul>
                    </div>
                    <div className={`${styles.compareBox} ${styles.compareBoxFeatured}`}>
                      <strong>Full Dispatch Bible (₦20,000)</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> All {dispatchCourse.modules.length} chapters across {parts.length} operational parts</li>
                        <li><CheckCircle2 size={15} /> 10 equipment specs, RPM math, 8-point RateCon &amp; HOS mastery</li>
                        <li><CheckCircle2 size={15} /> Word-for-word phone scripts, email templates &amp; 8 crisis playbooks</li>
                        <li><CheckCircle2 size={15} /> Nigeria-to-USA VoIP, Grey/Raenest USD ACH &amp; US LLC guide</li>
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
                    : "Instant access right after payment via your Work Proxy Wallet or Card."}
                </p>
                <BuyProduct productId={DISPATCH_PRODUCT_ID} returnPath={DISPATCH_HOME} />
              </div>
            </div>
          </Card>
        </section>

        <section id="chapters" className={styles.section}>
          <h2 className={styles.h2}>Full {dispatchCourse.modules.length}-chapter table of contents</h2>
          <p className={styles.sub}>
            Structured across {parts.length} progressive operational parts. Chapter 01 is open to everyone; click any locked chapter to preview its goals and diagrams.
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
                      {item.goals[0] && <p className={styles.moduleGoal}>{item.goals[0]}</p>}
                      <div className={styles.moduleMeta}>
                        <span><Clock size={13} /> {item.estimatedTime}</span>
                        <span>{mcqCount(item.quiz.questions)} quiz MCQs</span>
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
          <h2 className={styles.h2}>Orientation, Four Pillars &amp; Master Resource Directory</h2>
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
