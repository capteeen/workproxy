"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock, Crosshair, FileCheck2, LayoutGrid } from "lucide-react";
import { AnnotationWorkbench } from "./AnnotationWorkbench";
import { HtmlBlock } from "./Html";
import styles from "./academy.module.css";
import type { AnnotationAnswer, ClientQuestion, ExamGrade } from "@/lib/academy/types";

const STORAGE_KEY = "wp-ai-trainer-exam-v2";

type AnswerEntry = number | string | AnnotationAnswer;
type Draft = { startedAt: string; answers: Record<string, AnswerEntry> };

function formatTime(totalSeconds: number) {
  const seconds = Math.max(0, totalSeconds);
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function isAnswered(question: ClientQuestion, entry: AnswerEntry | undefined): boolean {
  if (entry == null) return false;
  if (question.type === "mcq") return typeof entry === "number";
  if (question.type === "written") return typeof entry === "string" && entry.trim().length > 0;
  if (question.type === "annotation") {
    return typeof entry === "object" && ("box" in entry || "point" in entry);
  }
  return false;
}

function sanitizeAnswers(raw: Record<string, AnswerEntry>): Record<string, AnswerEntry> {
  const cleaned: Record<string, AnswerEntry> = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (typeof entry === "string") {
      const trimmed = entry.trim();
      if (trimmed.length > 0) cleaned[id] = trimmed;
      continue;
    }
    if (typeof entry === "number" || (entry && typeof entry === "object")) {
      cleaned[id] = entry;
    }
  }
  return cleaned;
}

export function FinalExam({
  questions,
  timeLimitMinutes,
  totalPoints,
  passPoints,
  signedIn,
  returnPath,
  apiEndpoint = "/api/academy/exam",
  storageKey = STORAGE_KEY,
  backHref = "/academy",
  backLabel = "Back to classes",
  passHeadline = "Certification Passed — AI Contributor Ready",
  blueprintCopy,
}: {
  questions: ClientQuestion[];
  timeLimitMinutes: number;
  totalPoints: number;
  passPoints: number;
  signedIn: boolean;
  returnPath: string;
  apiEndpoint?: string;
  storageKey?: string;
  backHref?: string;
  backLabel?: string;
  passHeadline?: string;
  blueprintCopy?: {
    mcqTitle?: string;
    mcqDesc?: string;
    annotationTitle?: string;
    annotationDesc?: string;
    writtenTitle?: string;
    writtenDesc?: string;
  };
}) {
  const passPercent = Math.round((passPoints / Math.max(1, totalPoints)) * 100);
  const limitSeconds = timeLimitMinutes * 60;
  const [answers, setAnswers] = useState<Record<string, AnswerEntry>>({});
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [left, setLeft] = useState(limitSeconds);
  const [phase, setPhase] = useState<"ready" | "exam" | "review" | "result">("ready");
  const [showNav, setShowNav] = useState(false);
  const [grade, setGrade] = useState<ExamGrade | null>(null);
  const [writtenScores, setWrittenScores] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const answersRef = useRef(answers);
  const startedRef = useRef<string | null>(null);
  const phaseRef = useRef(phase);
  const submitRef = useRef<(forced: boolean) => void>(() => {});
  const submittingRef = useRef(false);
  const recordingRef = useRef(false);
  const warnedRef = useRef(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const counts = useMemo(() => {
    const mcq = questions.filter((q) => q.type === "mcq").length;
    const annotationQuestions = questions.filter((q) => q.type === "annotation");
    const annotation = annotationQuestions.length;
    const annotationPoints = annotationQuestions.reduce((sum, q) => sum + (q.annotation?.points ?? 2), 0);
    const written = questions.filter((q) => q.type === "written").length;
    return { mcq, annotation, annotationPoints, written };
  }, [questions]);

  const answeredCount = useMemo(
    () => questions.filter((q) => isAnswered(q, answers[q.id])).length,
    [questions, answers],
  );

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (!saved) return;
      const draft = JSON.parse(saved) as Draft;
      if (!draft?.startedAt || !draft?.answers || typeof draft.answers !== "object") {
        sessionStorage.removeItem(storageKey);
        return;
      }
      const startedMs = Date.parse(draft.startedAt);
      const ageMs = Date.now() - startedMs;
      if (!Number.isFinite(startedMs) || ageMs < -60_000 || ageMs > 24 * 60 * 60 * 1000) {
        sessionStorage.removeItem(storageKey);
        return;
      }
      const cleaned = sanitizeAnswers(draft.answers);
      if (ageMs >= limitSeconds * 1000 && Object.keys(cleaned).length === 0) {
        sessionStorage.removeItem(storageKey);
        return;
      }
      setAnswers(cleaned);
      answersRef.current = cleaned;
      setStartedAt(draft.startedAt);
      startedRef.current = draft.startedAt;
      setPhase("exam");
      phaseRef.current = "exam";
    } catch {
      sessionStorage.removeItem(storageKey);
    }
  }, [limitSeconds, storageKey]);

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
    setError("");
    setStartedAt(started);
    startedRef.current = started;
    setPhase("exam");
    phaseRef.current = "exam";
  }

  useEffect(() => {
    if (!startedAt || phase !== "exam") return;
    const draft: Draft = { startedAt, answers };
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors.
    }
  }, [answers, phase, startedAt, storageKey]);

  async function submit(forced: boolean) {
    if (phaseRef.current !== "exam" || submittingRef.current) return;
    const missingObjective = questions.filter(
      (q) => (q.type === "mcq" || q.type === "annotation") && !isAnswered(q, answersRef.current[q.id]),
    );
    const missingWritten = questions.filter(
      (q) => q.type === "written" && !isAnswered(q, answersRef.current[q.id]),
    );
    if (!forced && (missingObjective.length > 0 || missingWritten.length > 0) && !warnedRef.current) {
      warnedRef.current = true;
      const parts: string[] = [];
      if (missingObjective.length > 0) parts.push(`${missingObjective.length} objective/canvas item(s)`);
      if (missingWritten.length > 0) parts.push(`${missingWritten.length} practical written task(s)`);
      setError(`You still have ${parts.join(" and ")} unanswered. Click "Submit exam" again to submit anyway, or use the Question map to finish them.`);
      return;
    }
    submittingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const payloadAnswers = sanitizeAnswers(answersRef.current);
      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payloadAnswers, startedAt: startedRef.current }),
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
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      submittingRef.current = false;
      setError(reason instanceof Error ? reason.message : "The exam could not be scored.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    submitRef.current = (forced: boolean) => { void submit(forced); };
  });

  async function record() {
    if (!grade || recordingRef.current) return;
    const writtenIds = grade.written.map((item) => item.id);
    if (writtenIds.some((id) => writtenScores[id] == null)) {
      setError(`Score all ${writtenIds.length} practical tasks from 0 to ${grade.perTaskMax} using the rubric guides above.`);
      return;
    }
    recordingRef.current = true;
    setBusy(true);
    setError("");
    try {
      const payloadAnswers = sanitizeAnswers(answersRef.current);
      const response = await fetch(apiEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: payloadAnswers,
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
      phaseRef.current = "result";
      sessionStorage.removeItem(storageKey);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      recordingRef.current = false;
      setError(reason instanceof Error ? reason.message : "The result could not be recorded.");
    } finally {
      setBusy(false);
    }
  }

  function retake() {
    sessionStorage.removeItem(storageKey);
    window.location.reload();
  }

  function setAnswer(id: string, next: AnswerEntry | null) {
    warnedRef.current = false;
    setError("");
    setAnswers((current) => {
      const copy = { ...current };
      if (next == null) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  }

  const timerClass = left <= 60 ? styles.late : left <= 10 * 60 ? styles.warn : "";
  const questionById = new Map(questions.map((question) => [question.id, question]));

  if (phase === "ready") {
    return (
      <div className={styles.examReadyBox}>
        <div className={styles.examBlueprintGrid}>
          <div className={styles.examBlueprintItem}>
            <strong>{blueprintCopy?.mcqTitle ?? `Part A & B · ${counts.mcq} Visual & Scenario MCQs`}</strong>
            <span>{blueprintCopy?.mcqDesc ?? `1 pt each (${counts.mcq} pts) — RLHF, CV audit, code/SQL, medical HIPAA, STEM math & telemetry exhibits`}</span>
          </div>
          <div className={styles.examBlueprintItem}>
            <strong>{blueprintCopy?.annotationTitle ?? `Part C · ${counts.annotation} Interactive Image Annotation Labs`}</strong>
            <span>{blueprintCopy?.annotationDesc ?? `2 pts each (${counts.annotationPoints} pts) — Draw tight 2D bounding boxes (IoU graded) & place PNR keypoints`}</span>
          </div>
          <div className={styles.examBlueprintItem}>
            <strong>{blueprintCopy?.writtenTitle ?? `Part D · ${counts.written} Practical Rubric & QC Audits`}</strong>
            <span>{blueprintCopy?.writtenDesc ?? `5 pts each (${counts.written * 5} pts) — Pairwise justification, safety triage, visual robotics QC & code/math review`}</span>
          </div>
        </div>

        <div className={styles.examReadyFooter}>
          <p className={styles.sub} style={{ margin: 0 }}>
            <strong><Clock size={15} style={{ verticalAlign: "-2px" }} /> {timeLimitMinutes}-minute timed sitting</strong> · Pass mark:{" "}
            <strong>{passPoints}/{totalPoints} ({passPercent}%)</strong> plus at least <strong>3/5</strong> on every practical task. Your draft auto-saves in this tab if you refresh.
          </p>
          <button type="button" className="btn btn-primary btn-lg" onClick={begin}>
            Start {timeLimitMinutes}-Minute Certification Exam
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      {phase === "exam" && (
        <div className={styles.examCockpit}>
          <div className={styles.examCockpitMain}>
            <div>
              <div className={styles.qLabel}>Time remaining</div>
              <div className={`${styles.timer} ${timerClass}`} role="timer" aria-live="off">{formatTime(left)}</div>
            </div>

            <div className={styles.examProgressCol}>
              <div className={styles.examProgressTop}>
                <span>Progress</span>
                <strong>{answeredCount} / {questions.length} answered</strong>
              </div>
              <div className={styles.bar} aria-hidden="true">
                <span style={{ width: `${Math.round((answeredCount / Math.max(1, questions.length)) * 100)}%` }} />
              </div>
            </div>

            <div className={styles.examCockpitBtns}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setShowNav((s) => !s)}
              >
                <LayoutGrid size={14} /> {showNav ? "Hide map" : "Question map"}
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={busy}
                onClick={() => submit(false)}
              >
                {busy ? "Scoring…" : "Submit exam"}
              </button>
            </div>
          </div>

          {showNav && (
            <div className={styles.examNavDrawer}>
              <div className={styles.examNavPills}>
                {questions.map((q, idx) => {
                  const done = isAnswered(q, answers[q.id]);
                  const badge = q.type === "annotation" ? "⌖" : q.type === "written" ? "✎" : "";
                  return (
                    <a
                      key={q.id}
                      href={`#exam-item-${q.id}`}
                      onClick={() => setShowNav(false)}
                      className={`${styles.examNavPill} ${done ? styles.examNavPillDone : ""} ${q.type !== "mcq" ? styles.examNavPillSpecial : ""}`}
                      title={`Question ${idx + 1} (${q.type.toUpperCase()})`}
                    >
                      {idx + 1}{badge}
                    </a>
                  );
                })}
              </div>
              <div className={styles.examNavLegend}>
                <span><b>⌖</b> Interactive image canvas (2 pts)</span>
                <span><b>✎</b> Practical written rubric (5 pts)</span>
              </div>
            </div>
          )}
          {error && (
            <p className={styles.examAlert} role="alert">{error}</p>
          )}
        </div>
      )}

      {phase !== "exam" && error && (
        <p className={styles.examAlert} role="alert" style={{ marginBottom: 14 }}>{error}</p>
      )}

      {phase === "exam" && questions.map((question, index) => {
        const prevSection = index > 0 ? questions[index - 1]?.section : null;
        const showSectionHeader = question.section && question.section !== prevSection;
        const entry = answers[question.id];
        const writtenText = typeof entry === "string" ? entry : "";
        const words = question.type === "written" ? countWords(writtenText) : 0;

        return (
          <div key={question.id} id={`exam-item-${question.id}`} className={styles.examAnchor}>
            {showSectionHeader && (
              <div className={styles.examSectionBanner}>
                <span>{question.section}</span>
              </div>
            )}

            <article className={`${styles.question} ${question.type === "annotation" ? styles.questionCanvas : ""}`} style={{ marginBottom: 14 }}>
              <div className={styles.questionTopBar}>
                <div className={styles.qLabel}>
                  Question {index + 1} of {questions.length}
                  {question.type === "annotation" && " · Interactive Image Annotation Lab"}
                  {question.type === "written" && " · Practical Rubric Evaluation (5 pts)"}
                </div>
                {isAnswered(question, entry) && (
                  <span className={styles.answeredChip}><CheckCircle2 size={13} /> Recorded</span>
                )}
              </div>

              {question.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
              <HtmlBlock className={`${styles.md} ${styles.prompt}`} html={question.promptHtml} />

              {question.type === "mcq" && (
                <div className={styles.choices} role="radiogroup" aria-label={`Question ${index + 1}`}>
                  {question.optionsHtml.map((option, optionIndex) => {
                    const checked = entry === optionIndex;
                    return (
                      <label key={optionIndex} className={`${styles.choice} ${checked ? styles.choiceSelected : ""}`}>
                        <input
                          type="radio"
                          name={question.id}
                          checked={checked}
                          onChange={() => setAnswer(question.id, optionIndex)}
                        />
                        <HtmlBlock className={`${styles.md} ${styles.inline}`} html={option} />
                      </label>
                    );
                  })}
                </div>
              )}

              {question.type === "annotation" && question.annotation && (
                <AnnotationWorkbench
                  spec={question.annotation}
                  value={typeof entry === "object" ? entry : null}
                  onChange={(next) => setAnswer(question.id, next)}
                />
              )}

              {question.type === "written" && (
                <>
                  <div className={styles.wordBarRow}>
                    <label className="form-label" htmlFor={question.id}>Your rating &amp; evidence-backed justification</label>
                    <span className={`${styles.wordCounter} ${words >= 80 && words <= 180 ? styles.wordCounterGood : ""}`}>
                      {words} words (target: 80–160 words)
                    </span>
                  </div>
                  <textarea
                    id={question.id}
                    className={styles.textarea}
                    placeholder="State your rating clearly on the first line, then cite specific factual, constraint, spatial, or rubric evidence..."
                    value={writtenText}
                    onChange={(event) => setAnswer(question.id, event.target.value)}
                  />
                </>
              )}
            </article>
          </div>
        );
      })}

      {phase === "exam" && (
        <div className={styles.examBottomBlock}>
          {error && <p className={styles.examAlert} role="alert">{error}</p>}
          <div className={styles.examBottomSubmit}>
            <span>Answered {answeredCount} of {questions.length} items</span>
            <button type="button" className="btn btn-primary btn-lg" disabled={busy} onClick={() => submit(false)}>
              {busy ? "Scoring exam…" : "Submit Final Exam"}
            </button>
          </div>
        </div>
      )}

      {phase !== "exam" && grade && (
        <div className={styles.section}>
          {phase === "result" && grade.passed != null && (
            <div className={grade.passed ? styles.pass : styles.fail} style={{ marginBottom: 18 }}>
              <h2 className={styles.h2}>
                {grade.passed ? passHeadline : "Not a Pass Yet — Review Missed Sections Below"}
              </h2>
              <p>
                <strong>{grade.totalPoints} / {grade.totalPossible}</strong> total points (Objective:{" "}
                <strong>{grade.objectivePoints}/{grade.objectivePossible}</strong> · Practical rubrics:{" "}
                <strong>{grade.writtenPoints}/{grade.written.length * grade.perTaskMax}</strong>).
              </p>
              <p>{grade.rule}</p>
              <p>{grade.saved ? "This attempt is permanently saved on your Work Proxy account." : "Sign in before your next sitting to save your result."}</p>
              {!grade.saved && <p><Link href={`/auth/login?next=${encodeURIComponent(returnPath)}`}>Sign in</Link></p>}
            </div>
          )}

          {/* Objective Summary Cards */}
          <div className={styles.examScoreGrid}>
            <div className={styles.card}>
              <div className={styles.qLabel}>Part A &amp; B · Scenario &amp; Exhibit MCQs</div>
              <strong style={{ fontSize: 28, fontFamily: "var(--font-display)" }}>{grade.mcqCorrect} / {grade.mcqTotal}</strong>
              <p className={styles.sub} style={{ margin: "6px 0 0" }}>1 point per multiple-choice question.</p>
            </div>

            <div className={styles.card}>
              <div className={styles.qLabel}><Crosshair size={13} style={{ verticalAlign: "-2px" }} /> Part C · Image Annotation Labs</div>
              <strong style={{ fontSize: 28, fontFamily: "var(--font-display)" }}>{grade.annotationPoints} / {grade.annotationPossible}</strong>
              <p className={styles.sub} style={{ margin: "6px 0 0" }}>Auto-graded by 2D Bounding-Box IoU &amp; PNR keyframe region.</p>
            </div>

            <div className={styles.card}>
              <div className={styles.qLabel}><FileCheck2 size={13} style={{ verticalAlign: "-2px" }} /> Part D · Practical Rubric Tasks</div>
              <strong style={{ fontSize: 28, fontFamily: "var(--font-display)" }}>
                {grade.writtenPoints != null ? `${grade.writtenPoints} / ${grade.written.length * grade.perTaskMax}` : "Self-score below"}
              </strong>
              <p className={styles.sub} style={{ margin: "6px 0 0" }}>Minimum {grade.perTaskMinimum}/{grade.perTaskMax} required on every task.</p>
            </div>
          </div>

          {!grade.withinTime && (
            <p className={styles.error} style={{ marginTop: 12 }}>
              Note: This sitting exceeded the {timeLimitMinutes}-minute time limit.
            </p>
          )}

          {/* Visual Review of Interactive Image Annotation Labs */}
          {grade.annotations.length > 0 && (
            <div style={{ marginTop: 20 }}>
              <h2 className={styles.h2}>Interactive Image Annotation Lab Review</h2>
              <p className={styles.sub}>Compare your drawn boxes and keypoints (blue) against the gold reference zones (green).</p>
              {grade.annotations.map((item, idx) => {
                const question = questionById.get(item.id);
                return (
                  <article key={item.id} className={styles.question} style={{ marginTop: 12 }}>
                    <div className={styles.qLabel}>Annotation Lab {idx + 1}</div>
                    {question && <HtmlBlock className={styles.md} html={question.promptHtml} />}
                    {question?.annotation && (
                      <AnnotationWorkbench
                        spec={question.annotation}
                        value={null}
                        review={item}
                      />
                    )}
                    <div className={styles.model}>
                      <strong>Grader explanation</strong>
                      <HtmlBlock className={styles.md} html={item.explanationHtml} />
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Practical Rubric Self-Grading */}
          <div style={{ marginTop: 24 }}>
            <h2 className={styles.h2}>Practical Rubric Tasks ({grade.written.length} tasks · {grade.perTaskMax} pts each)</h2>
            <p className={styles.sub}>
              Grade each written response honestly from 0 to {grade.perTaskMax} using the 1-point-per-criterion scoring guide, just like a senior platform reviewer.
            </p>

            {grade.written.map((item, index) => {
              const question = questionById.get(item.id);
              const rawAns = answers[item.id];
              const studentText = typeof rawAns === "string" && rawAns.trim() ? rawAns : "";
              return (
                <article key={item.id} className={styles.question} style={{ marginTop: 14 }}>
                  <div className={styles.qLabel}>Practical task {index + 1} of {grade.written.length}</div>
                  {question?.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
                  {question && <HtmlBlock className={styles.md} html={question.promptHtml} />}
                  <div className={styles.studentSubmissionBox}>
                    <strong>Your submitted answer ({countWords(studentText)} words)</strong>
                    <p>{studentText || "No answer written (score 0)."}</p>
                  </div>
                  <div className={styles.model}>
                    <strong>Model answer</strong>
                    <HtmlBlock className={styles.md} html={item.modelAnswerHtml} />
                    <strong>5-point rubric scoring guide</strong>
                    <HtmlBlock className={styles.md} html={item.explanationHtml} />
                  </div>
                  {phase === "review" && (
                    <div style={{ marginTop: 12 }}>
                      <div className={styles.qLabel}>
                        Assign your rubric score (0 to {grade.perTaskMax} · {grade.perTaskMinimum}+ required to pass)
                      </div>
                      <div className={styles.scores} role="group" aria-label={`Score for practical task ${index + 1}`}>
                        {Array.from({ length: grade.perTaskMax + 1 }, (_, score) => (
                          <button
                            key={score}
                            type="button"
                            aria-pressed={writtenScores[item.id] === score}
                            onClick={() => {
                              setError("");
                              setWrittenScores((current) => ({ ...current, [item.id]: score }));
                            }}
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
          </div>

          <details className={styles.mistakes} style={{ marginTop: 18 }}>
            <summary>Review all {grade.mcq.length} multiple-choice answers &amp; explanations</summary>
            {grade.mcq.map((item, idx) => {
              const question = questionById.get(item.id);
              return (
                <div key={item.id} className={styles.feedback}>
                  <div className={styles.qLabel}>MCQ {idx + 1}</div>
                  {question?.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
                  {question && <HtmlBlock className={styles.md} html={question.promptHtml} />}
                  {question && question.optionsHtml.length > 0 && (
                    <div className={styles.reviewChoices}>
                      {question.optionsHtml.map((option, optIdx) => {
                        const isCorrectOpt = optIdx === item.correctIndex;
                        const isPickedOpt = optIdx === item.selected;
                        const tone = isCorrectOpt
                          ? styles.choiceCorrect
                          : isPickedOpt
                            ? styles.choiceWrong
                            : "";
                        return (
                          <div key={optIdx} className={`${styles.reviewChoice} ${tone}`}>
                            <span className={styles.reviewChoiceTag}>
                              {String.fromCharCode(65 + optIdx)}
                            </span>
                            <div className={styles.reviewChoiceBody}>
                              <HtmlBlock className={`${styles.md} ${styles.inline}`} html={option} />
                              {isCorrectOpt && <em className={styles.good}>Correct answer</em>}
                              {isPickedOpt && !isCorrectOpt && <em className={styles.bad}>Your answer</em>}
                              {isPickedOpt && isCorrectOpt && <em className={styles.good}>Your answer</em>}
                            </div>
                          </div>
                        );
                      })}
                      {item.selected == null && (
                        <p className={styles.reviewUnanswered}>Not answered during exam.</p>
                      )}
                    </div>
                  )}
                  <strong className={item.correct ? styles.good : styles.bad}>{item.correct ? "Correct (+1 pt)" : "Incorrect (0 pts)"}</strong>
                  <HtmlBlock className={styles.md} html={item.explanationHtml} />
                </div>
              );
            })}
          </details>
        </div>
      )}

      {phase === "review" && (
        <div className={styles.examBottomBlock}>
          {error && <p className={styles.examAlert} role="alert">{error}</p>}
          <div className={styles.row} style={{ marginTop: 0 }}>
            <button type="button" className="btn btn-primary btn-lg" disabled={busy} onClick={record}>
              {busy ? "Recording result…" : signedIn ? "Calculate & Save Final Score" : "Calculate Final Score"}
            </button>
          </div>
        </div>
      )}
      {phase === "result" && (
        <div className={styles.row} style={{ marginTop: 18 }}>
          <button type="button" className="btn btn-outline" onClick={retake}>Retake exam</button>
          <Link href={backHref} className="btn btn-ghost">{backLabel}</Link>
        </div>
      )}
    </div>
  );
}
