import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import {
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
import { AI_TRAINING_COVER, DISPATCH_BIBLE_COVER, courseShareImage } from "@/lib/academy/covers";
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
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_EXAM,
  DISPATCH_HOME,
  DISPATCH_PRODUCT_ID,
  dispatchCourse,
} from "@/lib/dispatch/course";

export const dynamic = "force-dynamic";

const description =
  `Master RLHF evaluation, platform screening assessments, fact-checking, coding/STEM/medical specialist tasks, and robotics video annotation across ${course.modules.length} practical classes. Start Class 01 free.`;

export const metadata: Metadata = {
  title: COURSE_NAME,
  description,
  openGraph: { title: COURSE_NAME, description, images: [courseShareImage(AI_TRAINING_COVER)] },
  twitter: { card: "summary_large_image", title: COURSE_NAME, description, images: [courseShareImage(AI_TRAINING_COVER)] },
};

const TRACK_SHOWCASE = [
  {
    tag: "Class 02 · CV & Application Gate",
    title: "Tailor Your CV the Right Way for Any AI Job",
    desc: "Format an ATS-safe single-column evaluator CV, reframe real past work around rubrics, and audit risky claims.",
    img: "/academy/images/mock_m02_cv_tailoring.jpg",
    href: "/academy/how-to-tailor-your-cv-for-ai-training-jobs",
  },
  {
    tag: "Classes 03–10 · Screening & Core RLHF",
    title: "Pass Screening & Judge Pairwise Responses",
    desc: "Beat timed platform assessments, verify claims against primary sources, handle safety triage, and audit JSON.",
    img: "/academy/images/mock_m05_factcheck.jpg",
    href: "/academy/passing-the-screening-process",
  },
  {
    tag: "Classes 11–16 · High-Pay Specialist Tracks",
    title: "Qualify for Coding, SQL, Medical & STEM Projects",
    desc: "Step out of crowded generalist queues into higher-rate Python evaluation, SQL joins, HIPAA SOAP notes, and LaTeX math.",
    img: "/academy/images/mock_m12_interview.jpg",
    href: "/academy/live-code-review-and-debugging-interviews",
  },
  {
    tag: "Classes 17–19 · Embodied AI & Video",
    title: "Annotate Robotics & Smart-Glasses Video Datasets",
    desc: "Segment robot episodes using gripper force telemetry, diagnose failure root causes, and mark points of no return.",
    img: "/academy/images/mock_m18_ego.jpg",
    href: "/academy/egocentric-video-annotation",
  },
];

export default async function AcademyPage() {
  const { userId, progress } = await loadViewer();
  const [owned, offer, dispatchOffer] = await Promise.all([
    userId ? hasAccess(userId, MASTERCLASS_PRODUCT_ID).catch(() => false) : Promise.resolve(false),
    loadCatalogOffer(MASTERCLASS_PRODUCT_ID),
    loadCatalogOffer(DISPATCH_PRODUCT_ID),
  ]);
  const parts = modulesByPart();
  const previewModule = course.modules[0];
  const completed = new Set(progress?.completed ?? []);
  const doneCount = course.modules.filter((item) => completed.has(item.slug)).length;
  const examUnlocked = owned && doneCount === course.modules.length;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <div className={styles.courseHero}>
              <div className={styles.courseIntro}>
                <Heading
                  title={COURSE_NAME}
                  lede="Learn to label data, compare AI answers, and explain your ratings. Practice with real task formats before taking the final exam."
                  eyebrow={
                    <>
                      <PriceOffer offer={offer} size="sm" />
                      <span className="badge badge-green">Class 01 Free Preview</span>
                      <span className="badge badge-blue">{course.modules.length} Classes + Final Exam</span>
                    </>
                  }
                />
                <div className={styles.actions}>
                  {owned ? (
                    <>
                      <Button href="#classes">Continue classes</Button>
                      <Button href={TRAINER_EXAM} variant={examUnlocked ? "dark" : "ghost"}>
                        {examUnlocked ? "Take Final Exam" : `Final Exam (${doneCount}/${course.modules.length} done)`}
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button href={lessonPath(previewModule.slug)}>
                        Start Free Class 01
                      </Button>
                      <Button href="#buy" variant="dark">
                        Unlock All {course.modules.length} Classes
                      </Button>
                      <Button href="#classes" variant="ghost">
                        See full curriculum
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <Image
                {...AI_TRAINING_COVER}
                alt=""
                className={styles.courseHeroCover}
                sizes="(min-width: 1150px) 480px, (min-width: 880px) 42vw, 94vw"
                loading="eager"
                fetchPriority="high"
              />
            </div>

            <div className={styles.proofStrip}>
              <div>
                <strong>{course.modules.length} Practical Classes</strong>
                <span>5 career tracks from CV &amp; screening to specialist</span>
              </div>
              <div>
                <strong>Real Tool Simulations</strong>
                <span>RLHF, fact-check, code, SQL, SOAP &amp; robotics</span>
              </div>
              <div>
                <strong>Interactive Quizzes</strong>
                <span>Instant MCQ scoring + model written answers</span>
              </div>
              <div>
                <strong>{course.finalExam.timeLimitMinutes}-Min Final Exam</strong>
                <span>Visual exhibits, image annotation labs &amp; 4 rubric tasks</span>
              </div>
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
              <p className={styles.heroFootnote}>
                No account required to read Class 01 and try its quiz.{" "}
                <Link href="/auth/login?next=/academy">Sign in</Link> anytime to save quiz scores or unlock all {course.modules.length} classes.
              </p>
            )}
          </div>
        </div>
      </header>

      <div className={styles.wrap}>
        <section className={styles.section} aria-label="Also in Work Proxy Academy: The Dispatch Bible">
          <div className={styles.spotlightCard}>
            <div className={styles.spotlightContent}>
              <div className={styles.kicker} style={{ marginBottom: 6 }}>
                <span className={styles.upsellPill}>
                  <Sparkles size={13} /> New Academy Course · 2026 Edition
                </span>
                <PriceOffer offer={dispatchOffer} size="sm" />
              </div>
              <h2 className={styles.spotlightTitle}>
                {DISPATCH_COURSE_NAME}: Independent Freight Dispatching
              </h2>
              <p className={styles.sub}>
                {dispatchCourse.modules.length} chapters — starting with a free breakdown of how Nigerians earn $2,000–$10,000+/month dispatching US trucks remotely, followed by trailer specs, All-In RPM math, FMCSA compliance, broker scripts, crisis playbooks, Nigeria-to-USA VoIP/USD banking, and a {dispatchCourse.finalExam.timeLimitMinutes}-minute Certification Exam.
              </p>
              <div className={styles.spotlightActions}>
                <Link href={DISPATCH_HOME} className="wp-btn wp-btn-primary">
                  Open {DISPATCH_COURSE_NAME} <ArrowRight size={16} />
                </Link>
                <Link href={DISPATCH_EXAM} className="wp-btn wp-btn-ghost">
                  Preview Certification Exam
                </Link>
              </div>
            </div>
            <Link href={DISPATCH_HOME} className={styles.spotlightVisual}>
              <Image
                {...DISPATCH_BIBLE_COVER}
                alt=""
                sizes="(min-width: 900px) 340px, 94vw"
              />
              <span>Chapter 01 Free · Unlock all {dispatchCourse.modules.length} chapters for ₦20,000 →</span>
            </Link>
          </div>
        </section>

        {!owned && previewModule && (
          <section className={styles.section} aria-label="Free class preview">
            <div className={styles.spotlightCard}>
              <div className={styles.spotlightContent}>
                <span className={styles.upsellPill}>
                  <PlayCircle size={14} /> Free Interactive Sample · No Login Required
                </span>
                <h2 className={styles.spotlightTitle}>
                  Try Class 01 Free: {previewModule.title}
                </h2>
                <p className={styles.sub}>
                  Experience how the Master Class teaches before paying a naira. Walk through a real contributor
                  dashboard, study a complete worked A-vs-B evaluation, and test your judgment on the interactive quiz.
                </p>
                <ul className={styles.compactChecklist}>
                  {previewModule.goals.slice(0, 3).map((goal) => (
                    <li key={goal}><CheckCircle2 size={16} /> {goal}</li>
                  ))}
                </ul>
                <div className={styles.spotlightActions}>
                  <Link href={lessonPath(previewModule.slug)} className="wp-btn wp-btn-primary">
                    Open Free Class 01 ({previewModule.estimatedTime}) <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
              <Link href={lessonPath(previewModule.slug)} className={styles.spotlightVisual}>
                <img
                  src="/academy/images/mock_m01_dashboard.jpg"
                  alt="Contributor home dashboard inside Class 01"
                  loading="eager"
                />
                <span>Click to read Class 01 + take the interactive quiz →</span>
              </Link>
            </div>
          </section>
        )}

        {!owned && (
          <section className={styles.section}>
            <h2 className={styles.h2}>Peek inside the locked classes</h2>
            <p className={styles.sub}>
              Every class includes realistic annotation tool simulations, Nigerian &amp; global worked examples,
              practice drills with model answers, and an interactive quiz. Click any track below to preview its learning goals.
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
                      Preview class syllabus <ArrowRight size={14} />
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
                  <Sparkles size={14} /> {owned ? "Enrolled · Full Access Active" : "Limited-Time Launch Discount · 40% Off"}
                </span>
                <h2 className={styles.h2}>
                  {owned ? "You own the complete AI Training Master Class" : `Unlock all ${course.modules.length} classes, quizzes & the Final Exam`}
                </h2>
                <p className={styles.sub}>
                  {owned
                    ? `Every class, worked example, quiz, and the ${course.finalExam.timeLimitMinutes}-minute Final Exam (unlocks once all classes are complete) are included on your account.`
                    : "Go beyond general guesswork. Build the exact quality habits that pass screening assessments and keep you in good standing on paid projects."}
                </p>

                {!owned && (
                  <div className={styles.compareCols}>
                    <div className={styles.compareBox}>
                      <strong>Free Preview (₦0)</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> Class 01: How AI Training Jobs Work</li>
                        <li><CheckCircle2 size={15} /> 1 worked evaluation + interactive quiz</li>
                      </ul>
                    </div>
                    <div className={`${styles.compareBox} ${styles.compareBoxFeatured}`}>
                      <strong>Full Master Class</strong>
                      <ul>
                        <li><CheckCircle2 size={15} /> All {course.modules.length} classes across 5 career tracks</li>
                        <li><CheckCircle2 size={15} /> CV Tailoring, Screening, RLHF &amp; Fact-Checking</li>
                        <li><CheckCircle2 size={15} /> Python, SQL, Medical HIPAA &amp; STEM LaTeX</li>
                        <li><CheckCircle2 size={15} /> Embodied AI, Robotics &amp; Egocentric Video</li>
                        <li><CheckCircle2 size={15} /> {course.finalExam.timeLimitMinutes}-min multimodal Final Exam + image annotation labs</li>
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
                    ? "Jump back into any class below."
                    : "Instant access right after payment via your Work Proxy Wallet or Card."}
                </p>
                <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={TRAINER_HOME} />
              </div>
            </div>
          </Card>
        </section>

        <section id="classes" className={styles.section}>
          <h2 className={styles.h2}>Full {course.modules.length}-class curriculum</h2>
          <p className={styles.sub}>
            Grouped into five practical parts. Class 01 is open to everyone; click any locked class to preview its syllabus and tool walkthrough.
          </p>
          {parts.map((group) => (
            <div key={group.part} className={styles.part}>
              <div className={styles.partLabel}>{group.part}</div>
              <div className={styles.moduleGrid}>
                {group.modules.map((item) => {
                  const quiz = progress?.quizzes[item.slug];
                  const finished = completed.has(item.slug);
                  const free = isPreviewLesson(item.slug);
                  return (
                    <Link
                      key={item.slug}
                      href={lessonPath(item.slug)}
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
                          <span className={styles.lockPill}><Lock size={12} /> Preview syllabus</span>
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
              <span className="badge badge-violet"><GraduationCap size={13} /> Certification Benchmark</span>
              {owned && !examUnlocked && (
                <span className="badge badge-amber"><Lock size={12} /> Unlocks after all {course.modules.length} classes ({doneCount}/{course.modules.length} done)</span>
              )}
              {examUnlocked && (
                <span className="badge badge-green">Unlocked · Ready to Sit</span>
              )}
            </div>
            <h2 className={styles.h2}>{course.finalExam.timeLimitMinutes}-Minute Multimodal Final Exam</h2>
            <p className={styles.sub}>
              {course.finalExam.timeLimitMinutes} minutes · Pass mark {course.finalExam.passMark.passPoints} of {course.finalExam.passMark.totalPoints} ({course.finalExam.passMark.percent}%). Includes visual inspection exhibits, interactive 2D bounding-box &amp; keyframe image annotation labs, and 4 practical rubric evaluations. Unlocks automatically once all {course.modules.length} classes are complete.
            </p>
            <Button href={TRAINER_EXAM}>
              {examUnlocked ? "Start the Final Exam" : owned ? `View Exam Progress (${doneCount}/${course.modules.length} classes)` : "Preview the Final Exam"}
            </Button>
          </Card>
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>Course guide &amp; getting started from Africa</h2>
          <p className={styles.sub}>Practical guidance on study habits, platform eligibility, identity verification, and avoiding account scams.</p>
          {course.intro.map((section, idx) => (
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
            <p>{course.disclaimer} · Edition {course.edition}.</p>
            <Link href={TRAINER_CREDITS}>Sources, credits &amp; image licences →</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
