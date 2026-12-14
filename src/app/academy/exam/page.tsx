import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import { FinalExam } from "@/components/academy/FinalExam";
import { Markdown } from "@/components/academy/Markdown";
import { Paywall } from "@/components/academy/Paywall";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import styles from "@/components/academy/academy.module.css";
import { openExam } from "@/lib/academy/access";
import {
  COURSE_NAME,
  TRAINER_EXAM,
  TRAINER_HOME,
  course,
  incompleteClasses,
  lessonPath,
  presentQuestion,
} from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `${COURSE_NAME} final exam`,
  description: "75-minute multimodal certification exam with image annotation labs, visual exhibits, and practical rubric tasks.",
};

export default async function ExamPage() {
  const { userId, progress } = await loadViewer();
  const completedSlugs = progress?.completed ?? [];
  const gate = await openExam(userId, completedSlugs);

  if (gate === "login" || gate === "pay") {
    return (
      <Paywall
        title="Multimodal AI Contributor Final Exam"
        detail={`Complete all ${course.modules.length} practical classes to unlock the 75-minute certification exam: visual inspection exhibits, interactive 2D bounding-box & keyframe annotation labs, and 4 graded rubric evaluations.`}
        signedIn={Boolean(userId)}
        returnPath={TRAINER_EXAM}
      />
    );
  }

  if (gate === "incomplete") {
    const remaining = incompleteClasses(completedSlugs);
    const doneSet = new Set(completedSlugs);
    const doneCount = course.modules.length - remaining.length;
    const pct = Math.round((doneCount / course.modules.length) * 100);
    const nextClass = remaining[0];

    return (
      <div className={styles.page}>
        <div className={styles.wrap}>
          <div className={styles.narrow}>
            <Link href={TRAINER_HOME} className={styles.back}>
              <ArrowLeft size={15} /> All classes
            </Link>

            <Card>
              <div className={styles.prereqBox}>
                <span className={styles.upsellPill}>
                  <Lock size={13} /> Final Exam Locked Until All Classes Are Complete
                </span>
                <h1 className={styles.h1} style={{ marginTop: 10 }}>
                  Finish the remaining {remaining.length} {remaining.length === 1 ? "class" : "classes"} to unlock your exam
                </h1>
                {!progress && (
                  <p className={styles.examAlert} role="alert" style={{ marginTop: 0 }}>
                    We couldn&apos;t load your saved class completion right now. Reload the page to retry, or open any class below to continue.
                  </p>
                )}
                <p className={styles.sub}>
                  The certification exam covers every track in the curriculum, including CV tailoring, RLHF, ground-truth verification, safety triage, Python/SQL, medical HIPAA, STEM math, and interactive robotics image annotation. Complete each class quiz to mark it done.
                </p>

                <div className={styles.prereqMeter}>
                  <div className={styles.examProgressTop}>
                    <strong>{doneCount} of {course.modules.length} classes completed</strong>
                    <span>{pct}% complete</span>
                  </div>
                  <div className={styles.bar} aria-hidden="true">
                    <span style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {nextClass && (
                  <div className={styles.actions} style={{ marginTop: 18 }}>
                    <Button href={lessonPath(nextClass.slug)}>
                      Continue Class {String(nextClass.number).padStart(2, "0")}: {nextClass.title} <ArrowRight size={15} />
                    </Button>
                    <Button href={TRAINER_HOME} variant="ghost">
                      Back to curriculum
                    </Button>
                  </div>
                )}

                <div className={styles.prereqListWrap}>
                  <div className={styles.qLabel}>Your {course.modules.length}-Class Completion Checklist</div>
                  <ul className={styles.prereqList}>
                    {course.modules.map((mod) => {
                      const isDone = doneSet.has(mod.slug);
                      return (
                        <li key={mod.slug} className={isDone ? styles.prereqDone : ""}>
                          <Link href={lessonPath(mod.slug)}>
                            {isDone ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                            <span className={styles.prereqNum}>{String(mod.number).padStart(2, "0")}</span>
                            <span className={styles.prereqTitle}>{mod.title}</span>
                            <span className={styles.prereqStatus}>{isDone ? "Completed" : "Open class →"}</span>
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

  const exam = course.finalExam;
  const canvasCount = exam.questions.filter((q) => q.type === "annotation").length;
  const writtenCount = exam.questions.filter((q) => q.type === "written").length;

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.kicker}>
            <span className="badge badge-violet">Final Certification Exam</span>
            <span className="badge badge-green">All {course.modules.length} Classes Completed</span>
          </div>
          <h1 className={styles.h1}>AI Contributor Final Exam</h1>
          <div className={styles.metaGrid}>
            <div><strong>{exam.timeLimitMinutes}:00</strong><span>Time limit</span></div>
            <div><strong>{exam.passMark.passPoints}/{exam.passMark.totalPoints}</strong><span>Pass mark ({exam.passMark.percent}%)</span></div>
            <div><strong>{canvasCount} Labs + {writtenCount} Audits</strong><span>Interactive &amp; practical</span></div>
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
            returnPath={TRAINER_EXAM}
          />
        </div>
      </div>
    </div>
  );
}
