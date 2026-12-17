"use client";

import { useEffect, useMemo, useState } from "react";
import BuyProduct from "@/components/shop/BuyProduct";
import { COURSE_CATEGORIES, COURSES } from "@/lib/cv/courses";
import {
  CV_PRICE_AMOUNT,
  CV_PRICE_CURRENCY,
  CV_PRODUCT_ID,
  CV_PROMO_BONUS_CREDITS,
  CV_TOTAL_CREDITS_PER_PURCHASE,
  type CvCreditSummary,
} from "@/lib/cv/payment";
import { formatListPrice } from "@/lib/shop/compare-at";
import { fieldById, FIELDS } from "@/lib/cv/fields";
import { detectGaps, mergeGaps } from "@/lib/cv/gaps";
import { formatRange } from "@/lib/cv/format";
import {
  APPLY_PLATFORMS,
  COMMON_TOOLS,
  COUNTRIES,
  GAP_REASONS,
  MONTHS,
  OTHER_PLATFORMS,
  PLATFORM_ROLES,
  UNKNOWN,
  YEARS,
  chosenPlatformName,
  employerMatchesPlatform,
  regionsFor,
} from "@/lib/cv/options";
import type {
  ClaimDecision,
  CvRequest,
  Education,
  EarnedCourse,
  EnglishLevel,
  FieldId,
  GapReason,
  Job,
  ParsedCv,
  RenderModel,
} from "@/lib/cv/types";

type SkillChoice = { label: string; include: boolean };

type Draft = Omit<CvRequest, "mode" | "skills"> & {
  mode: "" | "job" | "platform";
  skills: SkillChoice[];
  detectedTools: string[];
};

type Ready = {
  configured: true;
  model: string;
  flags: { kind: string; detail: string }[];
  apply: RenderModel;
  target: RenderModel | null;
  credits?: CvCreditSummary;
  files: { docx: string; pdf: string; targetDocx: string | null; targetPdf: string | null };
};

const EMPTY_WORK = { selected: false, role: "", startMonth: "", startYear: "", endMonth: "", endYear: "", current: false };

function emptyDraft(): Draft {
  return {
    rawText: "",
    contact: { name: "", phone: "", email: "", linkedin: "", city: "", region: "", country: "" },
    jobs: [],
    education: [],
    skills: [],
    practiceNotes: [],
    practiceInclude: false,
    claims: [],
    mode: "",
    jobDescription: "",
    platform: "",
    otherPlatform: "",
    platformWork: { ...EMPTY_WORK },
    coursesEarned: [],
    coursesPlan: [],
    english: "",
    tools: [],
    detectedTools: [],
    remote: { computer: false, webcam: false, headset: false, internet: false },
    gaps: [],
    field: "general",
    includeTargetPreview: false,
    rlhf: false,
  };
}

function fromParsed(parsed: ParsedCv): Draft {
  return {
    ...emptyDraft(),
    rawText: parsed.rawText,
    contact: parsed.contact,
    jobs: parsed.jobs,
    education: parsed.education,
    skills: parsed.skills.map((label) => ({ label, include: true })),
    practiceNotes: parsed.practiceNotes,
    practiceInclude: parsed.practiceNotes.length > 0,
    claims: parsed.claims,
    tools: parsed.tools,
    detectedTools: parsed.tools,
    field: parsed.field,
  };
}

function toRequest(draft: Draft): CvRequest {
  return {
    ...draft,
    includeTargetPreview: false,
    mode: draft.mode === "platform" ? "platform" : "job",
    skills: draft.skills.filter((skill) => skill.include).map((skill) => skill.label),
  };
}

const DRAFT_KEY = "workproxy-cv-draft";

type PaymentInfo = {
  productId: string;
  signedIn: boolean;
  owned: boolean;
  totalCredits?: number;
  usedCredits?: number;
  remainingCredits?: number;
  bonusCredits?: number;
};

export default function CvTool() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [notice, setNotice] = useState("");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [payment, setPayment] = useState<PaymentInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Ready | { configured: false; message: string } | { error: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch("/api/cv/status")
        .then((response) => response.json())
        .then((body: { configured?: boolean; message?: string; payment?: PaymentInfo }) => {
          if (cancelled) return;
          setConfigured(Boolean(body.configured));
          if (body.payment) setPayment(body.payment);
          if (!body.configured && body.message) setNotice(body.message);
        })
        .catch(() => {
          if (!cancelled) setNotice("Could not check whether generation is configured.");
        });
    };
    load();
    window.addEventListener("focus", load);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", load);
    };
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved) as { draft?: Draft; step?: number };
      if (parsed.draft) setDraft(parsed.draft);
      if (parsed.step === 3) setStep(3);
    } catch {
      sessionStorage.removeItem(DRAFT_KEY);
    }
  }, []);

  async function onFile(file: File | null) {
    if (!file) return;
    setError("");
    if (file.size > 4.5 * 1024 * 1024) {
      setError("That file is over 4.5 MB. Upload a smaller PDF or DOCX.");
      return;
    }
    setBusy(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/cv/extract", { method: "POST", body });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "The CV could not be read.");
        return;
      }
      setDraft(fromParsed(payload as ParsedCv));
    } catch {
      setError("The CV could not be read.");
    } finally {
      setBusy(false);
    }
  }

  async function onPaste(text: string) {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/cv/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setError(payload.error || "The CV text could not be read.");
        return;
      }
      setDraft(fromParsed(payload as ParsedCv));
    } catch {
      setError("The CV text could not be read.");
    } finally {
      setBusy(false);
    }
  }

  function continueToQuestions() {
    if (!draft.contact.name.trim()) {
      setError("Add your name before continuing. You can correct anything the parser missed.");
      return;
    }
    setError("");
    setDraft((current) => ({ ...current, gaps: mergeGaps(current.gaps, detectGaps(current.jobs)) }));
    setStep(2);
  }

  function draftProblem(): string | null {
    if (!draft.mode) return "Choose a normal job or an AI training platform.";
    const request = toRequest(draft);
    if (request.mode === "job" && !request.jobDescription.trim()) {
      return "Paste the job description or the job title.";
    }
    if (request.mode === "platform" && !chosenPlatformName(request.platform, request.otherPlatform)) {
      return "Choose the platform.";
    }
    if (request.mode === "platform" && request.english !== "Native" && request.english !== "Fluent") {
      return "Choose Native or Fluent English.";
    }
    if (request.platformWork.selected) {
      if (!request.platformWork.role || !request.platformWork.startYear) {
        return "Choose the role and start year for the platform work.";
      }
      if (!request.platformWork.current && !request.platformWork.endYear) {
        return "Choose the end year for the platform work, or mark it as current.";
      }
    }
    return null;
  }

  function continueToPayment() {
    const problem = draftProblem();
    if (problem) {
      setError(problem);
      return;
    }
    setError("");
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ draft, step: 3 }));
    setStep(3);
  }

  const totalCredits = payment?.totalCredits ?? (payment?.owned ? CV_TOTAL_CREDITS_PER_PURCHASE : 0);
  const remainingCredits = payment?.remainingCredits ?? (payment?.owned ? totalCredits : 0);

  async function generate() {
    const problem = draftProblem();
    if (problem) {
      setError(problem);
      return;
    }
    if (!payment?.owned) {
      setError("Buy CV tailoring before a CV can be generated.");
      return;
    }
    if (remainingCredits <= 0) {
      setError(`You have used all ${totalCredits} CV credits on this account.`);
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toRequest(draft)),
      });
      const payload = await response.json().catch(() => null);
      if (response.status === 401 || response.status === 402) {
        setError(payload?.error || "Sign in and check your CV credits before generating.");
        return;
      }
      if (response.status === 503 && payload?.configured === false) {
        setResult({ configured: false, message: payload.message });
        setStep(4);
        return;
      }
      if (!response.ok || !payload) {
        setResult({ error: payload?.error || "The CV service did not respond. Your form is still here. Check your credits before trying again." });
        setStep(4);
        return;
      }
      const ready = payload as Ready;
      if (ready.credits) {
        setPayment((current) => current ? {
          ...current,
          owned: ready.credits!.owned,
          totalCredits: ready.credits!.totalCredits,
          usedCredits: ready.credits!.usedCredits,
          remainingCredits: ready.credits!.remainingCredits,
          bonusCredits: ready.credits!.bonusCredits,
        } : current);
      }
      setResult(ready);
      setStep(4);
    } catch {
      setResult({ error: "The CV could not be generated." });
      setStep(4);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="cv-wrap">
      <div className="container">
        <header className="cv-hero">
          <span className="badge badge-blue">CV tailoring</span>
          <h1>Tailor the CV you <span className="gradient-text">already have</span></h1>
          <p>
            Upload your current CV. Real employers, titles, dates, and education stay as you confirm them.
            The wording is shaped for a job, or for AI evaluation work.
          </p>
        </header>

        {payment?.owned ? (
          <div className="cv-promo-banner unlocked" role="status">
            <div>
              <span className="cv-promo-tag">PROMO UNLOCKED · +{CV_PROMO_BONUS_CREDITS} FREE CREDITS</span>
              <strong style={{ marginTop: 6 }}>
                You have {remainingCredits} of {totalCredits} CV {remainingCredits === 1 ? "credit" : "credits"} remaining
              </strong>
              <p className="cv-promo-sub">
                Each generation uses 1 credit and downloads as both Word and PDF. Tailor separate versions for different AI platforms or job roles.
              </p>
            </div>
            <span className="cv-promo-pill">{remainingCredits} / {totalCredits} credits left</span>
          </div>
        ) : (
          <div className="cv-promo-banner" role="note">
            <div>
              <span className="cv-promo-tag">LIMITED-TIME LAUNCH PROMO</span>
              <strong style={{ marginTop: 6 }}>
                Pay {formatListPrice(CV_PRICE_AMOUNT, CV_PRICE_CURRENCY)} now and get {CV_PROMO_BONUS_CREDITS} FREE bonus CV credits ({CV_TOTAL_CREDITS_PER_PURCHASE} CVs total)
              </strong>
              <p className="cv-promo-sub">
                Pay once today and generate up to {CV_TOTAL_CREDITS_PER_PURCHASE} tailored Word &amp; PDF CVs — ideal for applying across Outlier, Workada, DataAnnotation, Mercor, or job roles.
              </p>
            </div>
            <span className="cv-promo-price">{formatListPrice(CV_PRICE_AMOUNT, CV_PRICE_CURRENCY)}</span>
          </div>
        )}

        {notice && configured === false && (
          <p className="cv-note" role="status">{notice}</p>
        )}

        <ol className="cv-steps">
          {["Upload", "Questions", "Payment", "Result"].map((label, index) => (
            <li key={label} className={step === index + 1 ? "on" : ""}>{index + 1}. {label}</li>
          ))}
        </ol>

        {error && <p className="cv-error" role="alert">{error}</p>}

        {step === 1 && (
          <UploadStep
            draft={draft}
            busy={busy}
            onFile={onFile}
            onPaste={onPaste}
            onChange={setDraft}
            onContinue={continueToQuestions}
          />
        )}
        {step === 2 && (
          <QuestionsStep
            draft={draft}
            busy={busy}
            onChange={setDraft}
            onBack={() => setStep(1)}
            onContinue={continueToPayment}
          />
        )}
        {step === 3 && (
          <PaymentStep
            owned={Boolean(payment?.owned)}
            signedIn={Boolean(payment?.signedIn)}
            remainingCredits={remainingCredits}
            totalCredits={totalCredits}
            busy={busy}
            onBack={() => setStep(2)}
            onGenerate={generate}
          />
        )}
        {step === 4 && (
          <ResultStep
            result={result}
            remainingCredits={remainingCredits}
            totalCredits={totalCredits}
            onBack={() => setStep(3)}
            onTailorAnother={() => {
              setError("");
              setStep(2);
            }}
          />
        )}
      </div>
      <Style />
    </main>
  );
}

function UploadStep({
  draft, busy, onFile, onPaste, onChange, onContinue,
}: {
  draft: Draft;
  busy: boolean;
  onFile: (file: File | null) => void;
  onPaste: (text: string) => void;
  onChange: (next: Draft) => void;
  onContinue: () => void;
}) {
  const [paste, setPaste] = useState("");
  const hasCv = Boolean(draft.rawText);
  return (
    <section className="cv-card">
      <h2>Upload your current CV</h2>
      <p className="cv-lead">PDF or DOCX, up to 4.5 MB. Your file is used to build the draft and is not stored.</p>
      <label
        className="cv-drop"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          onFile(event.dataTransfer.files?.[0] ?? null);
        }}
      >
        <input
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(event) => onFile(event.target.files?.[0] ?? null)}
        />
        <strong>{busy ? "Reading the file…" : "Choose a PDF or DOCX"}</strong>
        <span>or drop it here</span>
      </label>

      <details className="cv-paste">
        <summary>PDF was a scan? Paste the CV text or upload a DOCX.</summary>
        <textarea className="form-input" rows={8} value={paste} onChange={(event) => setPaste(event.target.value)} placeholder="Paste the CV text" />
        <button type="button" className="btn btn-secondary btn-sm" disabled={busy || paste.trim().length < 40} onClick={() => onPaste(paste)}>
          Use pasted text
        </button>
      </details>

      {hasCv && (
        <div className="cv-review">
          <h3>Check what was read</h3>
          <p className="cv-lead">Correct anything that was missed. Name, phone, email, LinkedIn, and city can be typed. Dates are chosen from the lists.</p>
          <ContactFields draft={draft} onChange={onChange} />
          <JobEditor draft={draft} onChange={onChange} />
          <EducationEditor draft={draft} onChange={onChange} />
          {draft.skills.length > 0 && (
            <fieldset>
              <legend>Skills found</legend>
              <div className="cv-tools">
                {draft.skills.map((skill, index) => (
                  <button
                    type="button"
                    key={`${skill.label}-${index}`}
                    className={skill.include ? "cv-tool on" : "cv-tool"}
                    onClick={() => onChange({
                      ...draft,
                      skills: draft.skills.map((item, itemIndex) => itemIndex === index ? { ...item, include: !item.include } : item),
                    })}
                  >
                    {skill.label}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
          {draft.practiceNotes.length > 0 && (
            <label className="cv-check">
              <input
                type="checkbox"
                checked={draft.practiceInclude}
                onChange={(event) => onChange({ ...draft, practiceInclude: event.target.checked })}
              />
              <span>Keep AI or annotation practice on the CV, marked as practice and not a job.</span>
            </label>
          )}
          <details>
            <summary>View extracted text</summary>
            <pre className="cv-raw">{draft.rawText}</pre>
          </details>
          <div className="cv-actions">
            <button type="button" className="btn btn-primary" onClick={onContinue}>Continue to questions</button>
          </div>
        </div>
      )}
    </section>
  );
}

function ContactFields({ draft, onChange }: { draft: Draft; onChange: (next: Draft) => void }) {
  const contact = draft.contact;
  const set = (patch: Partial<Draft["contact"]>) => onChange({ ...draft, contact: { ...contact, ...patch } });
  const countries = contact.country && !COUNTRIES.includes(contact.country as (typeof COUNTRIES)[number])
    ? [contact.country, ...COUNTRIES]
    : [...COUNTRIES];
  const regions = regionsFor(contact.country);
  const regionOptions = contact.region && !regions.some((region) => region.value === contact.region)
    ? [{ value: contact.region, label: contact.region }, ...regions]
    : regions;
  return (
    <div className="cv-grid">
      <Field label="Full name" value={contact.name} onChange={(name) => set({ name })} />
      <Field label="Phone" value={contact.phone} onChange={(phone) => set({ phone })} />
      <Field label="Email" value={contact.email} onChange={(email) => set({ email })} />
      <Field label="LinkedIn" value={contact.linkedin} onChange={(linkedin) => set({ linkedin })} />
      <Field label="City" value={contact.city} onChange={(city) => set({ city })} />
      <label className="form-group">
        <span className="form-label">Country</span>
        <select className="form-select" value={contact.country} onChange={(event) => set({ country: event.target.value, region: "" })}>
          <option value="">Choose</option>
          {countries.map((country) => <option key={country} value={country}>{country}</option>)}
        </select>
      </label>
      <label className="form-group">
        <span className="form-label">State or province</span>
        <select className="form-select" value={contact.region} onChange={(event) => set({ region: event.target.value })}>
          <option value="">Choose</option>
          {regionOptions.map((region) => <option key={region.value} value={region.value}>{region.label}</option>)}
        </select>
      </label>
    </div>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="form-group">
      <span className="form-label">{label}</span>
      <input className="form-input" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function MonthYear({
  month, year, onMonth, onYear,
}: {
  month: string;
  year: string;
  onMonth: (value: string) => void;
  onYear: (value: string) => void;
}) {
  return (
    <div className="cv-split">
      <select className="form-select" value={month} onChange={(event) => onMonth(event.target.value)} aria-label="Month">
        <option value="">Month</option>
        <option value={UNKNOWN}>{UNKNOWN}</option>
        {MONTHS.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
      <select className="form-select" value={year} onChange={(event) => onYear(event.target.value)} aria-label="Year">
        <option value="">Year</option>
        <option value={UNKNOWN}>{UNKNOWN}</option>
        {YEARS.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </div>
  );
}

function JobEditor({ draft, onChange }: { draft: Draft; onChange: (next: Draft) => void }) {
  const update = (id: string, patch: Partial<Job>) => onChange({
    ...draft,
    jobs: draft.jobs.map((job) => job.id === id ? { ...job, ...patch } : job),
  });
  return (
    <fieldset>
      <legend>Jobs found</legend>
      {draft.jobs.length === 0 && <p className="cv-lead">No jobs were detected. Add one if the parser missed it.</p>}
      {draft.jobs.map((job) => (
        <div className="cv-block" key={job.id}>
          <div className="cv-grid">
            <Field label="Job title" value={job.title} onChange={(title) => update(job.id, { title })} />
            <Field label="Employer" value={job.employer} onChange={(employer) => update(job.id, { employer })} />
            <Field label="Job location" value={job.location} onChange={(location) => update(job.id, { location })} />
          </div>
          <div className="cv-grid">
            <label className="form-group">
              <span className="form-label">Start</span>
              <MonthYear month={job.startMonth} year={job.startYear} onMonth={(startMonth) => update(job.id, { startMonth })} onYear={(startYear) => update(job.id, { startYear })} />
            </label>
            <label className="form-group">
              <span className="form-label">End</span>
              <MonthYear month={job.endMonth} year={job.endYear} onMonth={(endMonth) => update(job.id, { endMonth })} onYear={(endYear) => update(job.id, { endYear })} />
            </label>
          </div>
          <label className="cv-check">
            <input type="checkbox" checked={job.current} onChange={(event) => update(job.id, { current: event.target.checked })} />
            <span>I currently work here</span>
          </label>
          <label className="form-group">
            <span className="form-label">Bullets, one per line</span>
            <textarea className="form-input" rows={4} value={job.bullets.join("\n")} onChange={(event) => update(job.id, { bullets: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} />
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange({ ...draft, jobs: draft.jobs.filter((item) => item.id !== job.id) })}>Remove this job</button>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => onChange({
          ...draft,
          jobs: [...draft.jobs, {
            id: `job-added-${draft.jobs.length + 1}-${Date.now()}`,
            employer: "",
            title: "",
            location: "",
            startMonth: "",
            startYear: "",
            endMonth: "",
            endYear: "",
            current: false,
            bullets: [],
            include: true,
          }],
        })}
      >
        Add a missed job
      </button>
    </fieldset>
  );
}

function EducationEditor({ draft, onChange }: { draft: Draft; onChange: (next: Draft) => void }) {
  const update = (id: string, patch: Partial<Education>) => onChange({
    ...draft,
    education: draft.education.map((item) => item.id === id ? { ...item, ...patch } : item),
  });
  return (
    <fieldset>
      <legend>Education, certificates, and awards</legend>
      {draft.education.map((item) => (
        <div className="cv-block" key={item.id}>
          <div className="cv-grid">
            <Field label="Credential" value={item.credential} onChange={(credential) => update(item.id, { credential })} />
            <Field label="School or issuer" value={item.institution} onChange={(institution) => update(item.id, { institution })} />
            <label className="form-group">
              <span className="form-label">Kind</span>
              <select className="form-select" value={item.kind} onChange={(event) => update(item.id, { kind: event.target.value as Education["kind"] })}>
                <option value="degree">Degree or diploma</option>
                <option value="certification">Certificate</option>
                <option value="award">Award</option>
              </select>
            </label>
            <label className="form-group">
              <span className="form-label">Year</span>
              <select className="form-select" value={item.year} onChange={(event) => update(item.id, { year: event.target.value })}>
                <option value="">No year given</option>
                {YEARS.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
            </label>
          </div>
          <label className="cv-check">
            <input type="checkbox" checked={item.inProgress} onChange={(event) => update(item.id, { inProgress: event.target.checked })} />
            <span>In progress</span>
          </label>
          <label className="cv-check">
            <input type="checkbox" checked={item.include} onChange={(event) => update(item.id, { include: event.target.checked })} />
            <span>Include on the CV</span>
          </label>
        </div>
      ))}
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        onClick={() => onChange({
          ...draft,
          education: [...draft.education, {
            id: `edu-added-${draft.education.length + 1}`,
            credential: "",
            institution: "",
            year: "",
            inProgress: false,
            kind: "degree",
            include: true,
          }],
        })}
      >
        Add a missed credential
      </button>
    </fieldset>
  );
}

function QuestionsStep({
  draft, busy, onChange, onBack, onContinue,
}: {
  draft: Draft;
  busy: boolean;
  onChange: (next: Draft) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const platformName = chosenPlatformName(draft.platform, draft.otherPlatform);
  const platformAlreadyInJobs = Boolean(platformName) && draft.jobs.some((job) => employerMatchesPlatform(job.employer, platformName));
  const categories = useMemo(() => {
    const first = fieldById(draft.field).category;
    return [first, ...COURSE_CATEGORIES.filter((category) => category !== first)];
  }, [draft.field]);
  const tools = useMemo(() => Array.from(new Set([...draft.detectedTools, ...COMMON_TOOLS])), [draft.detectedTools]);

  const setJobInclude = (id: string, include: boolean) => {
    const jobs = draft.jobs.map((job) => job.id === id ? { ...job, include } : job);
    onChange({ ...draft, jobs, gaps: mergeGaps(draft.gaps, detectGaps(jobs)) });
  };

  const toggleEarned = (id: string) => {
    const exists = draft.coursesEarned.some((course) => course.id === id);
    onChange({
      ...draft,
      coursesEarned: exists
        ? draft.coursesEarned.filter((course) => course.id !== id)
        : [...draft.coursesEarned, { id, status: "completed", month: "", year: "" }],
      coursesPlan: draft.coursesPlan.filter((courseId) => courseId !== id),
    });
  };

  const patchEarned = (id: string, patch: Partial<EarnedCourse>) => onChange({
    ...draft,
    coursesEarned: draft.coursesEarned.map((course) => course.id === id ? { ...course, ...patch } : course),
  });

  return (
    <section className="cv-card">
      <h2>Questions</h2>
      <p className="cv-lead">Most answers are selections. Typing is only for the job description, and for the contact details on the previous step.</p>

      <fieldset>
        <legend>What are you applying for?</legend>
        <div className="cv-choice">
          <button type="button" className={draft.mode === "job" ? "on" : ""} onClick={() => onChange({ ...draft, mode: "job", includeTargetPreview: false })}>A normal job</button>
          <button type="button" className={draft.mode === "platform" ? "on" : ""} onClick={() => onChange({ ...draft, mode: "platform" })}>An AI training platform</button>
        </div>
        {draft.mode === "job" && (
          <label className="form-group">
            <span className="form-label">Job description or job title</span>
            <textarea className="form-input" rows={7} value={draft.jobDescription} onChange={(event) => onChange({ ...draft, jobDescription: event.target.value })} placeholder="Paste the job description, or type the job title" />
          </label>
        )}
        {draft.mode === "platform" && (
          <div className="cv-grid">
            <label className="form-group">
              <span className="form-label">Platform</span>
              <select className="form-select" value={draft.platform} onChange={(event) => onChange({ ...draft, platform: event.target.value, platformWork: { ...EMPTY_WORK } })}>
                <option value="">Choose</option>
                {APPLY_PLATFORMS.map((platform) => <option key={platform} value={platform}>{platform}</option>)}
              </select>
            </label>
            {draft.platform === "Other" && (
              <label className="form-group">
                <span className="form-label">Which platform?</span>
                <select className="form-select" value={draft.otherPlatform} onChange={(event) => onChange({ ...draft, otherPlatform: event.target.value, platformWork: { ...EMPTY_WORK } })}>
                  <option value="">Choose</option>
                  {OTHER_PLATFORMS.map((platform) => <option key={platform} value={platform}>{platform}</option>)}
                </select>
              </label>
            )}
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend>Your field</legend>
        <label className="form-group">
          <span className="form-label">Used to order courses and, for platform CVs, the headline</span>
          <select className="form-select" value={draft.field} onChange={(event) => onChange({ ...draft, field: event.target.value as FieldId })}>
            {FIELDS.map((field) => <option key={field.id} value={field.id}>{field.label}</option>)}
          </select>
        </label>
      </fieldset>

      <fieldset>
        <legend>Previous experience to include</legend>
        <p className="cv-lead">These are prefilled from the CV. Uncheck anything that should stay off.</p>
        {draft.jobs.map((job) => (
          <label className="cv-check" key={job.id}>
            <input type="checkbox" checked={job.include} onChange={(event) => setJobInclude(job.id, event.target.checked)} />
            <span>
              <strong>{job.title || "Untitled role"}</strong>
              {job.employer ? ` · ${job.employer}` : ""}
              {formatRange(job) ? ` · ${formatRange(job)}` : ""}
            </span>
          </label>
        ))}
        {draft.mode === "platform" && platformName && !platformAlreadyInJobs && (
          <div className="cv-block">
            <label className="cv-check">
              <input
                type="checkbox"
                checked={draft.platformWork.selected}
                onChange={(event) => onChange({ ...draft, platformWork: { ...draft.platformWork, selected: event.target.checked } })}
              />
              <span>I have already done paid work on {platformName}. Leave this off if you have not.</span>
            </label>
            {draft.platformWork.selected && (
              <>
                <label className="form-group">
                  <span className="form-label">Role you held</span>
                  <select className="form-select" value={draft.platformWork.role} onChange={(event) => onChange({ ...draft, platformWork: { ...draft.platformWork, role: event.target.value } })}>
                    <option value="">Choose</option>
                    {PLATFORM_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                  </select>
                </label>
                <div className="cv-grid">
                  <label className="form-group">
                    <span className="form-label">Start</span>
                    <MonthYear
                      month={draft.platformWork.startMonth}
                      year={draft.platformWork.startYear}
                      onMonth={(startMonth) => onChange({ ...draft, platformWork: { ...draft.platformWork, startMonth } })}
                      onYear={(startYear) => onChange({ ...draft, platformWork: { ...draft.platformWork, startYear } })}
                    />
                  </label>
                  <label className="form-group">
                    <span className="form-label">End</span>
                    <MonthYear
                      month={draft.platformWork.endMonth}
                      year={draft.platformWork.endYear}
                      onMonth={(endMonth) => onChange({ ...draft, platformWork: { ...draft.platformWork, endMonth } })}
                      onYear={(endYear) => onChange({ ...draft, platformWork: { ...draft.platformWork, endYear } })}
                    />
                  </label>
                </div>
                <label className="cv-check">
                  <input type="checkbox" checked={draft.platformWork.current} onChange={(event) => onChange({ ...draft, platformWork: { ...draft.platformWork, current: event.target.checked } })} />
                  <span>I currently work on this platform</span>
                </label>
              </>
            )}
          </div>
        )}
        {draft.mode === "platform" && platformAlreadyInJobs && (
          <p className="cv-lead">{platformName} is already in the jobs above. Include that job to put it on the CV.</p>
        )}
      </fieldset>

      <fieldset>
        <legend>Gaps between jobs</legend>
        {draft.gaps.length === 0 && <p className="cv-lead">No gap longer than a month was found between the jobs you included.</p>}
        {draft.gaps.map((gap) => (
          <div className="cv-block" key={gap.id}>
            <p>{gap.label}</p>
            <label className="form-group">
              <span className="form-label">Add this gap?</span>
              <select
                className="form-select"
                value={gap.reason}
                onChange={(event) => onChange({
                  ...draft,
                  gaps: draft.gaps.map((item) => item.id === gap.id ? { ...item, reason: event.target.value as GapReason } : item),
                })}
              >
                <option value="">Do not add</option>
                {GAP_REASONS.map((reason) => <option key={reason.id} value={reason.id}>{reason.label}</option>)}
              </select>
            </label>
            {gap.reason && (
              <div className="cv-grid">
                <label className="form-group">
                  <span className="form-label">From</span>
                  <MonthYear month={gap.startMonth} year={gap.startYear} onMonth={(startMonth) => onChange({ ...draft, gaps: draft.gaps.map((item) => item.id === gap.id ? { ...item, startMonth } : item) })} onYear={(startYear) => onChange({ ...draft, gaps: draft.gaps.map((item) => item.id === gap.id ? { ...item, startYear } : item) })} />
                </label>
                <label className="form-group">
                  <span className="form-label">To</span>
                  <MonthYear month={gap.endMonth} year={gap.endYear} onMonth={(endMonth) => onChange({ ...draft, gaps: draft.gaps.map((item) => item.id === gap.id ? { ...item, endMonth } : item) })} onYear={(endYear) => onChange({ ...draft, gaps: draft.gaps.map((item) => item.id === gap.id ? { ...item, endYear } : item) })} />
                </label>
              </div>
            )}
          </div>
        ))}
      </fieldset>

      <fieldset>
        <legend>Courses you have started or finished</legend>
        <p className="cv-lead">Your field is listed first. Plan-to-take courses are in the next list and stay off the CV you download to apply.</p>
        {categories.map((category) => (
          <details key={category} open={category === categories[0]}>
            <summary>{category}</summary>
            {COURSES.filter((course) => course.category === category).map((course) => {
              const selected = draft.coursesEarned.find((item) => item.id === course.id);
              return (
                <div key={course.id} className="cv-course">
                  <label className="cv-check">
                    <input type="checkbox" checked={Boolean(selected)} onChange={() => toggleEarned(course.id)} />
                    <span><strong>{course.name}</strong> — {course.provider}</span>
                  </label>
                  {selected && (
                    <div className="cv-grid">
                      <label className="form-group">
                        <span className="form-label">Status</span>
                        <select className="form-select" value={selected.status} onChange={(event) => patchEarned(course.id, { status: event.target.value as EarnedCourse["status"] })}>
                          <option value="completed">Completed</option>
                          <option value="in_progress">In progress</option>
                        </select>
                      </label>
                      <label className="form-group">
                        <span className="form-label">{selected.status === "in_progress" ? "Started" : "Completed"}</span>
                        <MonthYear month={selected.month} year={selected.year} onMonth={(month) => patchEarned(course.id, { month })} onYear={(year) => patchEarned(course.id, { year })} />
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </details>
        ))}
      </fieldset>

      <fieldset>
        <legend>Courses you plan to take</legend>
        <p className="cv-lead">These do not appear on the CV you use to apply. They can appear on the separate target preview.</p>
        {categories.map((category) => (
          <details key={`plan-${category}`}>
            <summary>{category}</summary>
            {COURSES.filter((course) => course.category === category).map((course) => {
              const earned = draft.coursesEarned.some((item) => item.id === course.id);
              return (
                <label className="cv-check" key={course.id}>
                  <input
                    type="checkbox"
                    disabled={earned}
                    checked={draft.coursesPlan.includes(course.id)}
                    onChange={() => onChange({
                      ...draft,
                      coursesPlan: draft.coursesPlan.includes(course.id)
                        ? draft.coursesPlan.filter((id) => id !== course.id)
                        : [...draft.coursesPlan, course.id],
                    })}
                  />
                  <span>{course.name}{earned ? " (already selected above)" : ""}</span>
                </label>
              );
            })}
          </details>
        ))}
      </fieldset>

      {draft.mode === "platform" && (
        <fieldset>
          <legend>English</legend>
          <div className="cv-choice">
            {(["Native", "Fluent"] as EnglishLevel[]).map((level) => (
              <button type="button" key={level} className={draft.english === level ? "on" : ""} onClick={() => onChange({ ...draft, english: level })}>{level}</button>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset>
        <legend>Tools</legend>
        <div className="cv-tools">
          {tools.map((tool) => {
            const on = draft.tools.includes(tool);
            return (
              <button
                type="button"
                key={tool}
                className={on ? "cv-tool on" : "cv-tool"}
                onClick={() => onChange({ ...draft, tools: on ? draft.tools.filter((item) => item !== tool) : [...draft.tools, tool] })}
              >
                {tool}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend>Remote setup</legend>
        {([
          ["computer", "Own computer"],
          ["webcam", "Webcam"],
          ["headset", "Headset"],
          ["internet", "Reliable internet"],
        ] as const).map(([key, label]) => (
          <label className="cv-check" key={key}>
            <input
              type="checkbox"
              checked={draft.remote[key]}
              onChange={(event) => onChange({ ...draft, remote: { ...draft.remote, [key]: event.target.checked } })}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend>Large claims</legend>
        {draft.claims.length === 0 && <p className="cv-lead">No claims such as “thousands” or “100%” were found.</p>}
        {draft.claims.map((claim) => (
          <div className="cv-block" key={claim.id}>
            <p><strong>{claim.phrase}</strong> — {claim.sentence}</p>
            <div className="cv-choice">
              {([
                ["keep", "Keep as written"],
                ["about", "Write as an about figure"],
                ["remove", "Remove"],
              ] as [ClaimDecision, string][]).map(([decision, label]) => (
                <button
                  type="button"
                  key={decision}
                  className={claim.decision === decision ? "on" : ""}
                  onClick={() => onChange({
                    ...draft,
                    claims: draft.claims.map((item) => item.id === claim.id ? { ...item, decision } : item),
                  })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </fieldset>

      {draft.mode === "platform" && (
        <fieldset>
          <legend>RLHF</legend>
          <div className="cv-choice">
            <button type="button" className={draft.rlhf ? "on" : ""} onClick={() => onChange({ ...draft, rlhf: true })}>Yes</button>
            <button type="button" className={!draft.rlhf ? "on" : ""} onClick={() => onChange({ ...draft, rlhf: false })}>No</button>
          </div>
          <p className="cv-lead">RLHF is mentioned only if you choose Yes.</p>
        </fieldset>
      )}

      <div className="cv-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onContinue}>Continue to payment</button>
      </div>
    </section>
  );
}

function PaymentStep({
  owned, signedIn, remainingCredits, totalCredits, busy, onBack, onGenerate,
}: {
  owned: boolean;
  signedIn: boolean;
  remainingCredits: number;
  totalCredits: number;
  busy: boolean;
  onBack: () => void;
  onGenerate: () => void;
}) {
  const [offer, setOffer] = useState<{ amount: string; currency: string; title: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/shop/checkout?productId=${encodeURIComponent(CV_PRODUCT_ID)}`)
      .then(async (response) => {
        const payload = await response.json() as { amount?: string; currency?: string; title?: string };
        if (!response.ok || cancelled) return;
        setOffer({ amount: payload.amount ?? "", currency: payload.currency ?? "", title: payload.title ?? "CV tailoring" });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const priceLabel = offer && offer.amount && offer.currency
    ? formatListPrice(offer.amount, offer.currency)
    : formatListPrice(CV_PRICE_AMOUNT, CV_PRICE_CURRENCY);
  const canGenerate = owned && remainingCredits > 0;

  return (
    <section className="cv-card">
      <h2>Payment</h2>
      <div className="cv-promo-card">
        <span className="cv-promo-tag">LIMITED-TIME PROMO</span>
        <div className="cv-promo-row">
          <div>
            <strong>Pay {priceLabel} now &amp; get {CV_PROMO_BONUS_CREDITS} FREE bonus CV credits</strong>
            <p className="cv-promo-sub">
              Includes your tailored CV plus {CV_PROMO_BONUS_CREDITS} free extra credits ({CV_TOTAL_CREDITS_PER_PURCHASE} tailored Word &amp; PDF CVs total) for different platforms or roles.
            </p>
          </div>
          <span className="cv-promo-price">{priceLabel}</span>
        </div>
      </div>
      <p className="cv-lead">
        Pay from your wallet or by card (hosted by Bachs). Generation unlocks right after payment is confirmed.
      </p>
      {!signedIn && <p className="cv-lead">Sign in to pay. Your answers stay in this browser.</p>}
      {owned && remainingCredits > 0 && (
        <p className="cv-ok" role="status">
          Unlocked — you have <strong>{remainingCredits} of {totalCredits} CV {remainingCredits === 1 ? "credit" : "credits"} left</strong> (includes {CV_PROMO_BONUS_CREDITS} free promo credits).
        </p>
      )}
      {owned && remainingCredits === 0 && (
        <p className="cv-note" role="status">
          You have used all {totalCredits} CV credits on this account.
        </p>
      )}
      {!owned && <BuyProduct productId={CV_PRODUCT_ID} returnPath="/cv" />}
      <div className="cv-actions">
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
        <button type="button" className="btn btn-primary" disabled={busy || !canGenerate} onClick={onGenerate}>
          {busy ? "Generating…" : canGenerate ? "Generate CV (1 credit)" : "Generate CV"}
        </button>
      </div>
    </section>
  );
}

function ResultStep({
  result,
  remainingCredits,
  totalCredits,
  onBack,
  onTailorAnother,
}: {
  result: Ready | { configured: false; message: string } | { error: string } | null;
  remainingCredits: number;
  totalCredits: number;
  onBack: () => void;
  onTailorAnother: () => void;
}) {
  if (!result) {
    return (
      <section className="cv-card">
        <h2>Result</h2>
        <p className="cv-lead">Generate a CV from the questions step.</p>
        <button type="button" className="btn btn-ghost" onClick={onBack}>Back</button>
      </section>
    );
  }
  if ("configured" in result && result.configured === false) {
    return (
      <section className="cv-card">
        <h2>Generation is not configured</h2>
        <p className="cv-lead">{result.message}</p>
        <button type="button" className="btn btn-secondary" onClick={onBack}>Back to payment</button>
      </section>
    );
  }
  if ("error" in result) {
    return (
      <section className="cv-card">
        <h2>Generation did not finish</h2>
        <p className="cv-lead">{result.error}</p>
        <button type="button" className="btn btn-secondary" onClick={onBack}>Back to payment</button>
      </section>
    );
  }
  const ready = result;
  const base = fileBase(ready.apply.name);
  return (
    <section className="cv-card">
      <h2>Your CV</h2>
      <p className="cv-lead">Wording came from {ready.model}. A code check removed anything it flagged as invented. The download matches this preview.</p>
      {totalCredits > 0 && (
        <p className="cv-ok" role="status">
          {remainingCredits > 0
            ? `You have ${remainingCredits} of ${totalCredits} CV ${remainingCredits === 1 ? "credit" : "credits"} left — tailor another CV for a different platform or job role anytime.`
            : `You have used all ${totalCredits} CV credits on this account.`}
        </p>
      )}
      {ready.flags.length === 0 ? (
        <p className="cv-ok">No invented employers, titles, dates, degrees, certificates, platforms, or numbers were flagged.</p>
      ) : (
        <ul className="cv-flags">
          {ready.flags.map((flag, index) => <li key={`${flag.kind}-${index}`}>{flag.detail}</li>)}
        </ul>
      )}
      <div className="cv-actions">
        <button type="button" className="btn btn-primary" onClick={() => download(ready.files.docx, `${base}-CV.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}>Download Word</button>
        <button type="button" className="btn btn-secondary" onClick={() => download(ready.files.pdf, `${base}-CV.pdf`, "application/pdf")}>Download PDF</button>
      </div>
      <Paper model={ready.apply} />
      <div className="cv-actions">
        {remainingCredits > 0 ? (
          <button type="button" className="btn btn-secondary" onClick={onTailorAnother}>
            Tailor another CV ({remainingCredits} {remainingCredits === 1 ? "credit" : "credits"} left)
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={onBack}>Back to payment</button>
        )}
      </div>
    </section>
  );
}

function Paper({ model }: { model: RenderModel }) {
  return (
    <article className={model.kind === "target" ? "paper target" : "paper"}>
      {model.kind === "target" && <p className="banner">TARGET CV: GOALS, NOT CURRENT EXPERIENCE. NOT FOR JOB APPLICATIONS.</p>}
      <h3 className="paper-name">{model.name}</h3>
      {model.contact && <p className="paper-contact">{model.contact}</p>}
      {model.headline && <p className="paper-headline">{model.headline}</p>}
      {model.sections.map((section) => (
        <section key={section.title}>
          <h4>{section.title}</h4>
          {section.note && <p className="paper-note">{section.note}</p>}
          {section.paragraphs?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {section.bullets && section.bullets.length > 0 && (
            <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>
          )}
          {section.jobs?.map((job) => (
            <div key={`${job.heading}${job.meta}`}>
              <p className="paper-job">{job.heading}</p>
              {job.meta && <p className="paper-note">{job.meta}</p>}
              {job.bullets.length > 0 && <ul>{job.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            </div>
          ))}
          {section.lines?.map((line) => <p key={line}>{line}</p>)}
        </section>
      ))}
      {model.closing && <p className="paper-close">{model.closing}</p>}
      {model.kind === "target" && <p className="banner">Suggested role and courses on this preview are goals, not held or earned. Not for job applications.</p>}
    </article>
  );
}

function fileBase(name: string): string {
  const clean = name.trim().replace(/[^\w\s-]/g, "").replace(/\s+/g, "-");
  return clean || "CV";
}

function download(base64: string, filename: string, mime: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function Style() {
  return (
    <style>{`
      .cv-wrap { padding: 12px 0 48px; }
      .cv-hero { text-align: left; padding: 4px 0 8px; }
      .cv-hero h1 { font-size: clamp(32px, 4vw, 40px); letter-spacing: -0.04em; margin: 8px 0 10px; }
      .cv-hero p, .cv-lead { color: var(--text-secondary); }
      .cv-hero p { max-width: 680px; margin: 0; }
      .cv-promo-banner { margin: 16px 0 4px; padding: 14px 18px; border-radius: 16px; border: 1.5px solid #f59e0b; background: linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%); display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
      .cv-promo-banner.unlocked { border-color: #10b981; background: linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%); }
      .cv-promo-card { padding: 16px 18px; border-radius: 14px; border: 1.5px solid #f59e0b; background: linear-gradient(135deg, #fffbeb 0%, #fff7ed 100%); display: flex; flex-direction: column; gap: 8px; }
      .cv-promo-tag { display: inline-flex; align-self: flex-start; font-size: 11px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; color: #9a3412; background: #ffedd5; border: 1px solid #fdba74; padding: 3px 9px; border-radius: 999px; }
      .cv-promo-banner.unlocked .cv-promo-tag { color: #065f46; background: #d1fae5; border-color: #6ee7b7; }
      .cv-promo-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
      .cv-promo-row strong, .cv-promo-banner strong { color: #1c1917; font-size: 16px; display: block; }
      .cv-promo-sub { margin: 4px 0 0; font-size: 14px; color: #57534e; max-width: 640px; }
      .cv-promo-price { font-family: var(--font-display); font-size: 22px; font-weight: 800; color: #9a3412; white-space: nowrap; }
      .cv-promo-pill { font-weight: 700; font-size: 14px; color: #065f46; background: white; border: 1px solid #a7f3d0; padding: 8px 14px; border-radius: 999px; white-space: nowrap; }
      .cv-note, .cv-error, .cv-ok { border-radius: 12px; padding: 12px 14px; margin: 12px 0; }
      .cv-note { background: #fff7ed; color: #9a3412; }
      .cv-error { background: #fef2f2; color: #991b1b; }
      .cv-ok { background: #ecfdf5; color: #065f46; }
      .cv-steps { display: flex; gap: 8px; justify-content: flex-start; list-style: none; margin: 18px 0; flex-wrap: wrap; padding: 0; }
      .cv-steps li { padding: 8px 14px; border-radius: 999px; background: white; border: 1px solid var(--border); color: var(--text-muted); font-weight: 600; font-size: 14px; }
      .cv-steps li.on { background: var(--accent-primary); color: white; border-color: transparent; }
      .cv-card { background: white; border: 1px solid var(--border); border-radius: 18px; box-shadow: var(--shadow-sm); padding: 22px; display: flex; flex-direction: column; gap: 16px; }
      .cv-card h2 { font-size: 28px; }
      .cv-drop { display: flex; flex-direction: column; align-items: center; gap: 6px; border: 1.5px dashed var(--border); border-radius: 16px; padding: 28px 16px; background: var(--bg-secondary); cursor: pointer; text-align: center; }
      .cv-drop input { margin-bottom: 8px; }
      .cv-paste, details { display: flex; flex-direction: column; gap: 10px; }
      .cv-review { display: flex; flex-direction: column; gap: 16px; }
      .cv-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
      .cv-split { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      .cv-block { border: 1px solid var(--border); border-radius: 14px; padding: 12px; display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }
      .cv-actions { display: flex; flex-wrap: wrap; gap: 10px; }
      .cv-choice { display: flex; flex-wrap: wrap; gap: 8px; }
      .cv-wrap .btn-secondary { background: white; color: var(--accent-secondary); border: 1.5px solid var(--border-accent); }
      .cv-wrap .btn:disabled { opacity: 0.55; cursor: not-allowed; }
      .cv-choice button, .cv-tool { border: 1px solid var(--border); background: white; border-radius: 999px; padding: 8px 12px; font-weight: 600; color: var(--text-secondary); }
      .cv-choice button.on, .cv-tool.on { border-color: var(--accent-primary); background: rgba(37,99,235,.08); color: var(--accent-secondary); }
      .cv-check { display: flex; gap: 10px; align-items: flex-start; padding: 6px 0; }
      .cv-tools { display: flex; flex-wrap: wrap; gap: 8px; }
      .cv-course { border-bottom: 1px solid var(--border); padding-bottom: 8px; }
      fieldset { border: 0; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 8px; }
      legend { font-family: var(--font-display); font-weight: 700; font-size: 18px; margin-bottom: 4px; }
      .cv-raw { white-space: pre-wrap; background: #f8fafc; border-radius: 12px; padding: 12px; max-height: 240px; overflow: auto; font-size: 13px; }
      .cv-flags { margin: 0; padding-left: 18px; color: var(--text-secondary); }
      .paper { background: white; border: 1px solid #d6e0f0; border-radius: 8px; padding: 28px 22px; color: #1a1a1a; }
      .paper.target { border-color: #fecaca; }
      .paper-name { text-align: center; color: #1F4E79; font-size: 28px; margin-bottom: 4px; }
      .paper-contact, .paper-headline { text-align: center; }
      .paper-headline { color: #1F4E79; font-weight: 700; }
      .paper h4 { color: #1F4E79; font-size: 13px; letter-spacing: .04em; border-bottom: 1px solid #1F4E79; margin: 14px 0 6px; }
      .paper-job { font-weight: 700; color: #1F4E79; margin-top: 8px; }
      .paper-note { color: #475569; font-style: italic; }
      .paper ul { margin: 4px 0 8px 18px; }
      .banner { color: #c00000; text-align: center; font-weight: 700; font-size: 12px; }
      .paper-close { margin-top: 12px; }
      @media (max-width: 720px) {
        .cv-grid, .cv-split { grid-template-columns: 1fr; }
        .cv-card { padding: 16px; }
        .cv-actions .btn { width: 100%; justify-content: center; }
      }
    `}</style>
  );
}
