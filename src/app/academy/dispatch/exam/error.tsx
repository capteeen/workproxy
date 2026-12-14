"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import styles from "@/components/academy/academy.module.css";

export default function DispatchExamError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Dispatch Bible exam page error", error);
  }, [error]);

  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href="/academy/dispatch" className={styles.back}>
            <ArrowLeft size={15} /> All chapters
          </Link>

          <section className="wp-card">
            <div className={styles.prereqBox}>
              <span className="badge badge-rose">
                <AlertTriangle size={13} /> Exam temporarily unavailable
              </span>
              <h1 className={styles.h1} style={{ marginTop: 8 }}>
                We couldn&apos;t load The Dispatch Bible Exam right now
              </h1>
              <p className={styles.sub}>
                Something interrupted loading your exam session. Try reloading this page — if you were already taking the exam in this tab, your answers remain saved locally.
              </p>
              {error.digest && (
                <p className={styles.wordCount} style={{ marginTop: 0 }}>
                  Reference: <code>{error.digest}</code>
                </p>
              )}
              <div className={styles.actions} style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-primary" onClick={() => reset()}>
                  <RotateCcw size={15} /> Try again
                </button>
                <Link href="/academy/dispatch" className="btn btn-ghost">
                  Back to chapters
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
