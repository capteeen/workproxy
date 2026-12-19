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
} from "lucide-react";
import { Markdown } from "@/components/academy/Markdown";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Heading } from "@/components/ui/Heading";
import styles from "@/components/academy/academy.module.css";
import { AI_TRAINING_COVER, courseShareImage } from "@/lib/academy/covers";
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
  DISPATCH_HOME,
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
    tag: "Class 2",
    title: "Tailor your CV",
    desc: "Show relevant experience in a simple layout without adding claims you can’t back up.",
    href: "/academy/how-to-tailor-your-cv-for-ai-training-jobs",
  },
  {
    tag: "Classes 3–10",
    title: "Practice screening and answer review",
    desc: "Try a timed practice assessment, compare two answers, and check claims against sources.",
    href: "/academy/passing-the-screening-process",
  },
  {
    tag: "Classes 11–16",
    title: "Coding, SQL, medical and STEM examples",
    desc: "Review Python code, check a SQL join, or score a worked math answer.",
    href: "/academy/live-code-review-and-debugging-interviews",
  },
  {
    tag: "Classes 17–19",
    title: "Robotics and first-person video",
    desc: "Break a video into steps and mark where a robot succeeds or goes off track.",
    href: "/academy/egocentric-video-annotation",
  },
];

export default async function AcademyPage() {
  const { userId, progress } = await loadViewer();
  const [owned, offer] = await Promise.all([
    userId ? hasAccess(userId, MASTERCLASS_PRODUCT_ID).catch(() => false) : Promise.resolve(false),
    loadCatalogOffer(MASTERCLASS_PRODUCT_ID),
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
                    <span className={styles.courseFacts}>{course.modules.length} classes · {course.finalExam.timeLimitMinutes}-minute exam</span>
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
                        Try class 1 free
                      </Button>
                      <Button href="#buy" variant="dark">
                        See price and access
                      </Button>
                      <Button href="#classes" variant="ghost">
                        See classes
                      </Button>
                    </>
                  )}
                </div>
              </div>
              <Image
                {...AI_TRAINING_COVER}
                alt=""
                className={styles.courseHeroCover}
                unoptimized
                loading="eager"
                fetchPriority="high"
              />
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
                Read class 1 and take the quiz without an account.{" "}
                <Link href="/auth/login?next=/academy">Sign in</Link> to save your scores.
              </p>
            )}
          </div>
        </div>
      </header>

      <div className={styles.wrap}>
        {!owned && previewModule && (
          <section className={styles.section} aria-label="Free class preview">
            <div className={styles.spotlightCard}>
              <div className={styles.spotlightContent}>
                <span className={styles.upsellPill}>
                  Free first class
                </span>
                <h2 className={styles.spotlightTitle}>
                  Try an AI evaluation
                </h2>
                <p className={styles.sub}>
                  Compare two example answers, see how they’re scored, and take a short quiz.
                </p>
                <ul className={styles.compactChecklist}>
                  {previewModule.goals.slice(0, 3).map((goal) => (
                    <li key={goal}><CheckCircle2 size={16} /> {goal}</li>
                  ))}
                </ul>
                <div className={styles.spotlightActions}>
                  <Link href={lessonPath(previewModule.slug)} className="wp-btn wp-btn-primary">
                    Try class 1 ({previewModule.estimatedTime}) <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
              <Link href={lessonPath(previewModule.slug)} className={styles.spotlightVisual}>
                <img
                  src="/academy/images/mock_m01_dashboard.jpg"
                  alt="Contributor home dashboard inside Class 01"
                  loading="eager"
                />
                <span>Example from class 1</span>
              </Link>
            </div>
          </section>
        )}

        {!owned && (
          <section className={styles.section}>
            <h2 className={styles.h2}>What you’ll learn</h2>
            <p className={styles.sub}>
              See what each group of classes covers, from applying to reviewing specialist tasks.
            </p>
            <div className={styles.showcaseGrid}>
              {TRACK_SHOWCASE.map((item) => (
                <Link key={item.title} href={item.href} className={styles.showcaseCard}>
                  <div className={styles.showcaseBody}>
                    <span className={styles.sneakBadge}>{item.tag}</span>
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                    <span className={styles.showcaseLink}>
                      Preview class <ArrowRight size={14} aria-hidden />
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
                  {owned ? "You own the complete AI Training Master Class" : `Unlock all ${course.modules.length} classes, quizzes & the Final Exam`}
                </h2>
                <p className={styles.sub}>
                  {owned
                    ? `Every class, worked example, quiz, and the ${course.finalExam.timeLimitMinutes}-minute Final Exam (unlocks once all classes are complete) are included on your account.`
                    : "Practice applying a scoring guide, checking sources, and writing clear explanations for your ratings."}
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
                    : "Pay by card or with your Work Proxy wallet."}
                </p>
                <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={TRAINER_HOME} />
              </div>
            </div>
          </Card>
        </section>

        <section id="classes" className={styles.section}>
          <h2 className={styles.h2}>Full {course.modules.length}-class curriculum</h2>
          <p className={styles.sub}>
            Try class 1 free or preview the topics in any class.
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
            <Link href={DISPATCH_HOME}>Also in the Academy: {DISPATCH_COURSE_NAME}</Link>
            <Link href={TRAINER_CREDITS}>Sources, credits &amp; image licences →</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
