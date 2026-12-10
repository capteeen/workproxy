import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FinalExam } from "@/components/academy/FinalExam";
import { Markdown } from "@/components/academy/Markdown";
import { Locked } from "@/components/academy/Locked";
import styles from "@/components/academy/academy.module.css";
import { isLocked } from "@/lib/academy/access";
import { TRAINER_EXAM, TRAINER_HOME, course, moduleProductId, presentQuestion } from "@/lib/academy/course";
import { loadViewer } from "@/lib/academy/progress";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI Trainer final exam",
  description: "60-minute final exam for the free AI Trainer Course. Pass mark 30 of 40.",
};

export default async function ExamPage() {
  const { userId, progress } = await loadViewer();
  if (await isLocked(userId, moduleProductId("exam"))) {
    return <Locked title="Final exam" />;
  }

  const exam = course.finalExam;

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.kicker}>
            <span className="badge badge-violet">Final exam</span>
            <span className="badge badge-green">Free</span>
          </div>
          <h1 className={styles.h1}>Final exam</h1>
          <div className={styles.metaGrid}>
            <div><strong>{exam.timeLimitMinutes}:00</strong><span>Time limit</span></div>
            <div><strong>{exam.passMark.passPoints}/{exam.passMark.totalPoints}</strong><span>Pass mark</span></div>
            <div><strong>{exam.questions.length}</strong><span>Questions</span></div>
          </div>
          <p className={styles.sub}>{exam.passMark.rule}</p>
          {progress?.exam && (
            <p className={styles.sub}>
              Latest saved result: {progress.exam.passed ? "passed" : "not passed"}, {progress.exam.totalPoints} points.
            </p>
          )}
          {!userId && (
            <p className={styles.sub}>
              Guests can sit the exam. <Link href={`/auth/login?next=${encodeURIComponent(TRAINER_EXAM)}`}>Sign in</Link> to save the attempt.
            </p>
          )}
          <Markdown source={exam.intro} />
          <p className={styles.sub}>{exam.passMark.scoring}</p>
          <FinalExam
            questions={exam.questions.map(presentQuestion)}
            timeLimitMinutes={exam.timeLimitMinutes}
            signedIn={Boolean(userId)}
            returnPath={TRAINER_EXAM}
          />
        </div>
      </div>
      <Footer />
    </div>
  );
}
