"use client";

import { useState } from "react";
import Link from "next/link";
import { HtmlBlock } from "./Html";
import styles from "./academy.module.css";
import type { ClientQuestion } from "@/lib/academy/types";

type McqResult = { correct: boolean; correctIndex: number; explanationHtml: string };
type WrittenResult = { modelAnswerHtml: string; explanationHtml: string };

export function ModuleQuiz({
  moduleSlug,
  questions,
  signedIn,
  checkEndpoint = "/api/academy/quiz/check",
  saveEndpoint = "/api/academy/quiz",
  returnPath,
}: {
  moduleSlug: string;
  questions: ClientQuestion[];
  signedIn: boolean;
  checkEndpoint?: string;
  saveEndpoint?: string;
  returnPath?: string;
}) {
  const loginReturn = returnPath ?? `/academy/${moduleSlug}`;
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [written, setWritten] = useState<Record<string, string>>({});
  const [mcq, setMcq] = useState<Record<string, McqResult>>({});
  const [revealed, setRevealed] = useState<Record<string, WrittenResult>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<{ saved: boolean; correct: number; total: number } | null>(null);
  const [saving, setSaving] = useState(false);

  const mcqQuestions = questions.filter((question) => question.type === "mcq");
  const allChecked = mcqQuestions.every((question) => mcq[question.id]);
  const correctCount = mcqQuestions.filter((question) => mcq[question.id]?.correct).length;

  async function check(question: ClientQuestion) {
    setError("");
    const answer = question.type === "mcq" ? selected[question.id] : written[question.id] ?? "";
    if (question.type === "mcq" && answer == null) {
      setError("Choose an option before checking.");
      return;
    }
    if (question.type === "written" && String(answer).trim().length < 1) {
      setError("Write an answer, then show the model answer.");
      return;
    }
    setBusy(question.id);
    try {
      const response = await fetch(checkEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleSlug, questionId: question.id, answer }),
      });
      const payload = await response.json() as { error?: string; type?: string; correct?: boolean; correctIndex?: number; explanationHtml?: string; modelAnswerHtml?: string };
      if (response.status === 401) {
        window.location.assign(`/auth/login?next=${encodeURIComponent(loginReturn)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "That answer could not be checked.");
      if (payload.type === "mcq") {
        setMcq((current) => ({
          ...current,
          [question.id]: {
            correct: Boolean(payload.correct),
            correctIndex: payload.correctIndex ?? 0,
            explanationHtml: payload.explanationHtml ?? "",
          },
        }));
      } else {
        setRevealed((current) => ({
          ...current,
          [question.id]: {
            modelAnswerHtml: payload.modelAnswerHtml ?? "",
            explanationHtml: payload.explanationHtml ?? "",
          },
        }));
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "That answer could not be checked.");
    } finally {
      setBusy(null);
    }
  }

  async function finish() {
    setError("");
    setSaving(true);
    const answers: Record<string, number | string> = { ...selected };
    for (const [id, text] of Object.entries(written)) {
      if (text.trim()) answers[id] = text.trim();
    }
    try {
      const response = await fetch(saveEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleSlug, answers }),
      });
      const payload = await response.json() as { error?: string; saved?: boolean; correct?: number; total?: number };
      if (response.status === 401) {
        window.location.assign(`/auth/login?next=${encodeURIComponent(loginReturn)}`);
        return;
      }
      if (!response.ok) throw new Error(payload.error || "The quiz could not be saved.");
      setSummary({ saved: Boolean(payload.saved), correct: payload.correct ?? correctCount, total: payload.total ?? mcqQuestions.length });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The quiz could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={styles.quiz}>
      {questions.map((question, index) => {
        const result = mcq[question.id];
        const model = revealed[question.id];
        const words = (written[question.id] ?? "").trim() ? (written[question.id] ?? "").trim().split(/\s+/).length : 0;
        return (
          <article key={question.id} className={styles.question}>
            <div className={styles.qLabel}>Question {index + 1} · {question.type === "mcq" ? "Multiple choice" : "Written"}</div>
            {question.contextHtml && <HtmlBlock className={styles.md} html={question.contextHtml} />}
            <HtmlBlock className={`${styles.md} ${styles.prompt}`} html={question.promptHtml} />
            {question.type === "mcq" ? (
              <div className={styles.choices} role="radiogroup" aria-label={`Question ${index + 1}`}>
                {question.optionsHtml.map((option, optionIndex) => {
                  const picked = selected[question.id] === optionIndex;
                  const show = Boolean(result);
                  const isCorrect = show && result.correctIndex === optionIndex;
                  const isWrong = show && picked && !result.correct;
                  const tone = isCorrect ? styles.choiceCorrect : isWrong ? styles.choiceWrong : "";
                  return (
                    <label key={optionIndex} className={`${styles.choice} ${tone}`}>
                      <input
                        type="radio"
                        name={question.id}
                        checked={picked}
                        disabled={Boolean(result) || busy === question.id}
                        onChange={() => setSelected((current) => ({ ...current, [question.id]: optionIndex }))}
                      />
                      <HtmlBlock className={`${styles.md} ${styles.inline}`} html={option} />
                    </label>
                  );
                })}
              </div>
            ) : (
              <>
                <label className="form-label" htmlFor={question.id}>Your answer</label>
                <textarea
                  id={question.id}
                  className={styles.textarea}
                  value={written[question.id] ?? ""}
                  onChange={(event) => setWritten((current) => ({ ...current, [question.id]: event.target.value }))}
                  disabled={Boolean(model)}
                />
                <div className={styles.wordCount}>{words} {words === 1 ? "word" : "words"}</div>
              </>
            )}
            {!result && !model && (
              <div className={styles.row}>
                <button type="button" className="btn btn-primary btn-sm" disabled={busy === question.id} onClick={() => check(question)}>
                  {busy === question.id ? "Checking" : question.type === "mcq" ? "Check answer" : "Show model answer"}
                </button>
              </div>
            )}
            {result && (
              <div className={styles.feedback}>
                <strong className={result.correct ? styles.good : styles.bad}>{result.correct ? "Correct" : "Not quite"}</strong>
                <HtmlBlock className={styles.md} html={result.explanationHtml} />
              </div>
            )}
            {model && (
              <div className={styles.model}>
                <strong>Model answer</strong>
                <HtmlBlock className={styles.md} html={model.modelAnswerHtml} />
                <strong>What a strong answer includes</strong>
                <HtmlBlock className={styles.md} html={model.explanationHtml} />
              </div>
            )}
          </article>
        );
      })}

      <div className={styles.score}>
        <strong>Multiple choice: {correctCount} / {mcqQuestions.length}</strong>
        <p>Written questions are for you to compare. They are not added to this score.</p>
        {summary && (
          <p>{summary.saved ? "Score saved, and this class is marked complete." : "Sign in to save this score and mark the class complete."}</p>
        )}
        {summary && !summary.saved && (
          <p><Link href={`/auth/login?next=${encodeURIComponent(loginReturn)}`} style={{ color: "white", textDecoration: "underline" }}>Sign in</Link></p>
        )}
      </div>
      {error && <p className={styles.error}>{error}</p>}
      <button type="button" className="btn btn-primary" disabled={!allChecked || saving || Boolean(summary)} onClick={finish}>
        {saving ? "Saving" : signedIn ? "Save quiz score" : "Finish quiz"}
      </button>
    </div>
  );
}
