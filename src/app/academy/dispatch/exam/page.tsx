import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import { FinalExam } from "@/components/academy/FinalExam";
import { Markdown } from "@/components/academy/Markdown";
import { DispatchPaywall } from "@/components/dispatch/DispatchPaywall";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import styles from "@/components/academy/academy.module.css";
import { openDispatchExam } from "@/lib/dispatch/access";
import {
  DISPATCH_COURSE_NAME,
  DISPATCH_EXAM,
  DISPATCH_HOME,
  dispatchCourse,
  dispatchLessonPath,
  incompleteDispatchClasses,
  mcqCount,
  presentQuestion,
} from "@/lib/dispatch/course";
import { loadDispatchViewer } from "@/lib/dispatch/progress";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${DISPATCH_COURSE_NAME} Certification Exam`,
  description: "60-minute independent freight dispatcher certification exam with RateCon & ELD inspection labs, freight math, FMCSA compliance, and practical simulations.",
};

export default async function DispatchExamPage() {
  const { userId, progress } = await loadDispatchViewer();
  const completedSlugs = progress?.completed ?? [];
  const gate = await openDispatchExam(userId, completedSlugs);

  const exam = dispatchCourse.finalExam;
  const examMcqs = mcqCount(exam.questions);
  const canvasCount = exam.questions.filter((q) => q.type === "annotation").length;
  const writtenCount = exam.questions.filter((q) => q.type === "written").length;

  if (gate === "login" || gate === "pay") {
    return (
      <DispatchPaywall
        title="The Dispatch Bible Certification Exam"
        detail={`Complete all ${dispatchCourse.modules.length} chapters to unlock the ${exam.timeLimitMinutes}-minute certification exam: ${examMcqs} scenario MCQs, ${canvasCount} interactive RateCon & ELD visual inspection labs, and ${writtenCount} graded dispatch simulations.`}
        signedIn={Boolean(userId)}
        returnPath={DISPATCH_EXAM}
      />
    );
  }

  if (gate === "incomplete") {
    const remaining = incompleteDispatchClasses(completedSlugs);
    const doneSet = new Set(completedSlugs);
    const doneCount = dispatchCourse.modules.length - remaining.length;
    const pct = Math.round((doneCount / dispatchCourse.modules.length) * 100);
    const nextClass = remaining[0];

    return (
      <div className={styles.page}>
        <div className={styles.wrap}>
          <div className={styles.narrow}>
            <Link href={DISPATCH_HOME} className={styles.back}>
              <ArrowLeft size={15} /> All chapters
            </Link>

            <Card>
              <div className={styles.prereqBox}>
                <span className={styles.upsellPill}>
                  <Lock size={13} /> Certification Exam Locked Until All Chapters Are Complete
                </span>
                <h1 className={styles.h1} style={{ marginTop: 10 }}>
                  Finish the remaining {remaining.length} {remaining.length === 1 ? "chapter" : "chapters"} to unlock your exam
                </h1>
                {!progress && (
                  <p className={styles.examAlert} role="alert" style={{ marginTop: 0 }}>
                    We couldn&apos;t load your saved chapter completion right now. Reload the page to retry, or open any chapter below to continue.
                  </p>
                )}
                <p className={styles.sub}>
                  The Dispatch Bible Certification Exam covers all {dispatchCourse.modules.length} chapters — 49 CFR § 371.2 law, trailer specifications, All-In RPM freight math, RateCon audits, FMCSA HOS rules, broker scripts, crisis playbooks, and Nigeria-to-USA operations. Complete each chapter quiz to mark it done.
                </p>

                <div className={styles.prereqMeter}>
                  <div className={styles.examProgressTop}>
                    <strong>{doneCount} of {dispatchCourse.modules.length} chapters completed</strong>
                    <span>{pct}% complete</span>
                  </div>
                  <div className={styles.bar} aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {nextClass && (
                  <div className={styles.actions} style={{ marginTop: 18 }}>
                    <Button href={dispatchLessonPath(nextClass.slug)}>
                      Continue Chapter {String(nextClass.number).padStart(2, "0")}: {nextClass.title} <ArrowRight size={15} />
                    </Button>
                    <Button href={DISPATCH_HOME} variant="ghost">
                      Back to table of contents
                    </Button>
                  </div>
                )}

                <div className={styles.prereqListWrap}>
                  <div className={styles.qLabel}>Your {dispatchCourse.modules.length}-Chapter Completion Checklist</div>
                  <ul className={styles.prereqList}>
                    {dispatchCourse.modules.map((mod) => {
                      const isDone = doneSet.has(mod.slug);
                      return (
                        <li key={mod.slug} className={isDone ? styles.prereqDone : ""}>
                          <Link href={dispatchLessonPath(mod.slug)}>
                            {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                            <span className={styles.prereqNum}>{String(mod.number).padStart(2, "0")}</span>
                            <span className={styles.prereqTitle}>{mod.title}</span>
                            <span className={styles.prereqStatus}>{isDone ? "Completed" : "Open chapter →"}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={DISPATCH_HOME} className={styles.back}><ArrowLeft size={15} /> All chapters</Link>
          <div className={styles.kicker}>
            <span className="badge badge-violet">Freight Dispatch Certification Exam</span>
            <span className="badge badge-green">All {dispatchCourse.modules.length} Chapters Completed</span>
          </div>
          <h1 className={styles.h1}>The Dispatch Bible Certification Exam</h1>
          <div className={styles.metaGrid}>
            <div><strong>{exam.timeLimitMinutes}:00</strong><span>Time limit</span></div>
            <div><strong>{exam.passMark.passPoints}/{exam.passMark.totalPoints}</strong><span>Pass mark ({exam.passMark.percent}%)</span></div>
            <div><strong>{canvasCount} Labs + {writtenCount} Sims</strong><span>Interactive &amp; practical</span></div>
          </div>
          <p className={styles.sub}>{exam.passMark.rule}</p>
          {progress?.exam && (
            <p className={styles.sub}>
              Latest saved result: <strong>{progress.exam.passed ? "Passed" : "Not passed"}</strong> ({progress.exam.totalPoints}/{exam.passMark.totalPoints} points).
            </p>
          )}
          <Markdown source={exam.intro} />
          <p className={styles.sub}>{exam.passMark.scoring}</p>
          <FinalExam
            questions={exam.questions.map(presentQuestion)}
            timeLimitMinutes={exam.timeLimitMinutes}
            totalPoints={exam.passMark.totalPoints}
            passPoints={exam.passMark.passPoints}
            signedIn={Boolean(userId)}
            returnPath={DISPATCH_EXAM}
            apiEndpoint="/api/academy/dispatch/exam"
            storageKey="wp-dispatch-bible-exam-v1"
            backHref={DISPATCH_HOME}
            backLabel="Back to chapters"
            passHeadline="Certification Passed — Independent Freight Dispatcher Ready"
            blueprintCopy={{
              mcqTitle: `Part A & B · ${examMcqs} Law, Math & Ops MCQs`,
              mcqDesc: `1 pt each (${examMcqs} pts) — 49 CFR § 371.2, 10 equipment types, RPM/deadhead math, HOS clocks, crisis playbooks & Nigeria ops`,
              annotationTitle: `Part C · ${canvasCount} Interactive RateCon & ELD Labs`,
              annotationDesc: `2 pts each (${canvasCount * 2} pts) — Flag predatory fine-print clauses on a RateCon (IoU graded) & pinpoint an ELD HOS violation`,
              writtenTitle: `Part D · ${writtenCount} Practical Dispatch Simulations`,
              writtenDesc: `5 pts each (${writtenCount * 5} pts) — Deadhead counter-offer script, RateCon revision email, HOS escalation & Nigeria agency pitch`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
