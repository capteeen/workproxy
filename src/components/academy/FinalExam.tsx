"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HtmlBlock } from "./Html";
import styles from "./academy.module.css";
import type { ClientQuestion, ExamGrade } from "@/lib/academy/types";

const STORAGE_KEY = "wp-ai-trainer-exam";

type Draft = { startedAt: string; answers: Record<string, number | string> };

function formatTime(totalSeconds: number) {
  const seconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

export function FinalExam({
  questions,
  timeLimitMinutes,
  signedIn,
  returnPath,
}: {
  questions: ClientQuestion[];
  timeLimitMinutes: number;
  signedIn: boolean;
  returnPath: string;
}) {
  const limitSeconds = timeLimitMinutes * 60;
  const [answers, setAnswers] = useState<Record<string, number | string>>({});
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [left, setLeft] = useState(limitSeconds);
  const [phase, setPhase] = useState<"ready" | "exam" | "review" | "result">("ready");
  const [grade, setGrade] = useState<ExamGrade | null>(null);
  const [writtenScores, setWrittenScores] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const answersRef = useRef(answers);
  const startedRef = useRef<string | null>(null);
  const phaseRef = useRef(phase);
  const submitRef = useRef<(forced: boolean) => void>(() => {});
  const submittingRef = useRef(false);
  const warnedRef = useRef(false);
  answersRef.current = answers;
  phaseRef.current = phase;

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const draft = JSON.parse(saved) as Draft;
      if (!draft.startedAt || !draft.answers) return;
      setAnswers(draft.answers);
      answersRef.current = draft.answers;
      setStartedAt(draft.startedAt);
      startedRef.current = draft.startedAt;
      setPhase("exam");
      phaseRef.current = "exam";
    } catch {
      // A broken draft just means the learner starts fresh.
    }
  }, []);

  useEffect(() => {
    if (phase !== "exam" || !startedAt) return;
    const deadline = Date.parse(startedAt) + limitSeconds * 1000;
    const tick = () => {
      const remaining = Math.ceil((deadline - Date.now()) / 1000);
      setLeft(remaining);
      if (remaining <= 0 && phaseRef.current === "exam") submitRef.current(true);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [limitSeconds, phase, startedAt]);

  function begin() {
    const started = new Date().toISOString();
    setStartedAt(started);
    startedRef.current = started;
    setPhase("exam");
    phaseRef.current = "exam";
  }

  useEffect(() => {
    if (!startedAt || phase !== "exam") return;
    const draft: Draft = { startedAt, answers };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }, [answers, phase, startedAt]);

  async function submit(forced: boolean) {
    if (phaseRef.current !== "exam" || submittingRef.current) return;
    const mcqIds = questions.filter((question) => question.type === "mcq").map((question) => question.id);
    const missing = mcqIds.filter((id) => typeof answersRef.current[id] !== "number");
    if (!forced && missing.length > 0 && !warnedRef.current) {
      warnedRef.current = true;
      setError(`${missing.length} multiple-choice ${missing.length === 1 ? "question is" : "questions are"} still blank. Submit again to mark the blanks wrong.`);
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/academy/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: answersRef.current, startedAt: startedRef.current }),
      });
      const payload = await response.json() as ExamGrade & { error?: string };
      if (response.status === 401) {
        window.location.assign(`/auth/login?next=${encodeURIComponent(returnPath)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "The exam could not be scored.");
      setGrade(payload);
      setPhase("review");
      phaseRef.current = "review";
    } catch (reason) {
      submittingRef.current = false;
      setError(reason instanceof Error ? reason.message : "The exam could not be scored.");
    } finally {
      setBusy(false);
    }
  }

  submitRef.current = (forced: boolean) => { void submit(forced); };

  async function record() {
    if (!grade) return;
    const writtenIds = grade.written.map((item) => item.id);
    if (writtenIds.some((id) => writtenScores[id] == null)) {
      setError("Give each practical task a score from 0 to 5.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/academy/exam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: answersRef.current,
          writtenScores,
          startedAt: startedRef.current,
        }),
      });
      const payload = await response.json() as ExamGrade & { error?: string };
      if (response.status === 401) {
        window.location.assign(`/auth/login?next=${encodeURIComponent(returnPath)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "The result could not be recorded.");
      setGrade(payload);
      setPhase("result");
      sessionStorage.removeItem(STORAGE_KEY);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The result could not be recorded.");
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    sessionStorage.removeItem(STORAGE_KEY);
    window.location.reload();
  }

  const timerClass = left <= 60 ? styles.late : left <= 5 * 60 ? styles.warn : "";
  const questionById = new Map(questions.map((question) => [question.id, question]));

  if (phase === "ready") {
    return (
      <div className={styles.card}>
        <p className={styles.sub}>The {timeLimitMinutes}-minute clock starts when you are ready. Leave the page and come back, and the same clock continues.</p>
        <button type="button" className="btn btn-primary" onClick={begin}>Start the exam</button>
      </div>
    );
  }

  return (
    <div>
      {phase === "exam" && (
        <div className={styles.examBar}>
          <div>
            <div className={styles.qLabel}>Time left</div>
            <div className={`${styles.timer} ${timerClass}`} role="timer" aria-live="off">{formatTime(left)}</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => submit(false)}>
            {busy ? "Scoring" : "Submit exam"}
          </button>
        </div>
      )}

      {phase === "exam" && questions.map((question, index) => (
        <article key={question.id} className={styles.question} style={{ marginBottom: 12 }}>
          <div className={styles.qLabel}>Question {index + 1} of {questions.length}</div>
          {question.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
          <HtmlBlock className={`${styles.md} ${styles.prompt}`} html={question.promptHtml} />
          {question.type === "mcq" ? (
            <div className={styles.choices} role="radiogroup" aria-label={`Question ${index + 1}`}>
              {question.optionsHtml.map((option, optionIndex) => (
                <label key={optionIndex} className={styles.choice}>
                  <input
                    type="radio"
                    name={question.id}
                    checked={answers[question.id] === optionIndex}
                    onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))}
                  />
                  <HtmlBlock className={`${styles.md} ${styles.inline}`} html={option} />
                </label>
              ))}
            </div>
          ) : (
            <>
              <label className="form-label" htmlFor={question.id}>Your justification</label>
              <textarea
                id={question.id}
                className={styles.textarea}
                value={typeof answers[question.id] === "string" ? String(answers[question.id]) : ""}
                onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))}
              />
            </>
          )}
        </article>
      ))}

      {phase !== "exam" && grade && (
        <div className={styles.section}>
          <div className={styles.card}>
            <div className={styles.qLabel}>Multiple choice</div>
            <strong>{grade.mcqCorrect} / {grade.mcqTotal}</strong>
            <p className={styles.sub}>Each question is 1 point. Practical tasks are worth 5 points each, and you mark them against the scoring guide.</p>
            {!grade.withinTime && <p className={styles.error}>This sitting went past the {timeLimitMinutes}-minute limit.</p>}
          </div>

          {grade.written.map((item, index) => {
            const question = questionById.get(item.id);
            return (
              <article key={item.id} className={styles.question} style={{ marginTop: 12 }}>
                <div className={styles.qLabel}>Practical task {index + 1}</div>
                {question?.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
                {question && <HtmlBlock className={styles.md} html={question.promptHtml} />}
                <p><strong>Your answer.</strong> {typeof answers[item.id] === "string" && answers[item.id] ? String(answers[item.id]) : "No answer written."}</p>
                <div className={styles.model}>
                  <strong>Model answer</strong>
                  <HtmlBlock className={styles.md} html={item.modelAnswerHtml} />
                  <strong>Scoring guide</strong>
                  <HtmlBlock className={styles.md} html={item.explanationHtml} />
                </div>
                {phase === "review" && (
                  <div>
                    <div className={styles.qLabel}>Your score, 0 to {grade.perTaskMax}</div>
                    <div className={styles.scores} role="group" aria-label={`Score for practical task ${index + 1}`}>
                      {Array.from({ length: grade.perTaskMax + 1 }, (_, score) => (
                        <button
                          key={score}
                          type="button"
                          aria-pressed={writtenScores[item.id] === score}
                          onClick={() => setWrittenScores((current) => ({ ...current, [item.id]: score }))}
                        >
                          {score}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          {phase === "result" && grade.passed != null && (
            <div className={grade.passed ? styles.pass : styles.fail} style={{ marginTop: 14 }}>
              <h2 className={styles.h2}>{grade.passed ? "You passed." : "Not a pass yet."}</h2>
              <p><strong>{grade.totalPoints} / {grade.totalPossible}</strong> points. Pass mark: {grade.passPoints}, and at least {grade.perTaskMinimum} of {grade.perTaskMax} on each practical task.</p>
              <p>{grade.rule}</p>
              <p>{grade.saved ? "This attempt is saved on your account." : "Sign in before the next attempt if you want it saved."}</p>
              {!grade.saved && <p><Link href={`/auth/login?next=${encodeURIComponent(returnPath)}`}>Sign in</Link></p>}
            </div>
          )}

          <details className={styles.mistakes} style={{ marginTop: 14 }}>
            <summary>Review multiple-choice answers</summary>
            {grade.mcq.map((item) => {
              const question = questionById.get(item.id);
              return (
                <div key={item.id} className={styles.feedback}>
                  {question && <HtmlBlock className={styles.md} html={question.promptHtml} />}
                  <strong className={item.correct ? styles.good : styles.bad}>{item.correct ? "Correct" : "Not quite"}</strong>
                  <HtmlBlock className={styles.md} html={item.explanationHtml} />
                </div>
              );
            })}
          </details>
        </div>
      )}

      {error && <p className={styles.error}>{error}</p>}
      {phase === "review" && (
        <div className={styles.row}>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={record}>
            {busy ? "Saving" : signedIn ? "Save result" : "See pass or fail"}
          </button>
        </div>
      )}
      {phase === "result" && (
        <div className={styles.row}>
          <button type="button" className="btn btn-outline" onClick={retake}>Retake exam</button>
          <Link href="/academy" className="btn btn-ghost">Back to classes</Link>
        </div>
      )}
    </div>
  );
}
