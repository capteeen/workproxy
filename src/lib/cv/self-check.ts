import { createHmac } from "node:crypto";
import { execSync } from "node:child_process";
import fs from "node:fs";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { assembleCv } from "./assemble";
import { extractUpload } from "./extract";
import { moneyEqual } from "@/lib/money";
import { parseCv } from "./parse";
import { webhooks } from "@bachs/sdk";
import { renderDocx } from "./render-docx";
import { renderPdf } from "./render-pdf";
import type { CvRequest, ModelCopy } from "./types";

const SAMPLE = `
JANE COLE
14 River Street
Virden, MB, Canada
+1 (204) 555-0199
jane.cole@example.com
linkedin.com/in/jane-cole

PROFESSIONAL SUMMARY
Financial services professional who reviews client files for accuracy. Served thousands of customers with 100% accuracy.

PROFESSIONAL EXPERIENCE
Financial Service Representative
CIBC | December 2024 – Present | Virden, MB
- Review documentation and transaction requests for accuracy and completeness, apply KYC and privacy procedures, and escalate concerns.
- Served thousands of customers with 100% accuracy.

Account Technician & Seasonal Tax Preparer
MNP LLP | February 2024 – May 2024 | Brandon, MB
- Reviewed records and investigated discrepancies while preparing personal and business tax returns.

EDUCATION
Advanced Diploma in Finance | Assiniboine College, 2025
BSc Business & Management | University of Derby, 2023

SKILLS
Microsoft Excel, KYC, customer service, Google Docs
`;

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

function baseRequest(over: Partial<CvRequest> = {}): CvRequest {
  const parsed = parseCv(SAMPLE);
  return {
    rawText: parsed.rawText,
    contact: parsed.contact,
    jobs: parsed.jobs,
    education: parsed.education,
    skills: parsed.skills,
    practiceNotes: parsed.practiceNotes,
    practiceInclude: false,
    claims: parsed.claims.map((claim) => ({
      ...claim,
      decision: claim.phrase.toLowerCase() === "thousands" ? "about" : claim.phrase === "100%" ? "remove" : "keep",
    })),
    mode: "platform",
    jobDescription: "",
    platform: "Outlier",
    otherPlatform: "",
    platformWork: { selected: false, role: "", startMonth: "", startYear: "", endMonth: "", endYear: "", current: false },
    coursesEarned: [],
    coursesPlan: ["generative-ai-for-everyone"],
    english: "Fluent",
    tools: parsed.tools,
    remote: { computer: true, webcam: true, headset: true, internet: true },
    gaps: [],
    field: parsed.field,
    includeTargetPreview: true,
    rlhf: false,
    ...over,
  };
}

const invented: ModelCopy = {
  headline: "AI Response Evaluator | Financial Services & Banking | Outlier Lead",
  summary: "Jane led 5000 reviews at Goldman Sachs and used RLHF daily. She finished Generative AI for Everyone.",
  highlights: ["Maintained 100% accuracy across 5000 files at Acme Corp."],
  fieldExpertise: "Banking files, checked for accuracy.",
  jobs: [
    { id: "job-1", bullets: ["Verified KYC files at CIBC against the checklist.", "Delivered 100% accuracy for thousands of customers."] },
    { id: "job-2", bullets: ["Investigated tax-return discrepancies at MNP LLP."] },
  ],
  practiceBullets: [],
  suggestedRoleTitle: "Invented Chief Evaluator at Outlier",
  suggestedRoleBullets: ["Score model answers for accuracy and name the specific error."],
};

function signedEvent(secret: string, body: string) {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const digest = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
  return {
    "X-Bachs-Signature-V2": `t=${timestamp},v1=${digest}`,
  };
}

async function main() {
  assert(moneyEqual("29.00", "29"), "money 29");
  assert(moneyEqual("29.10", "29.1"), "money fraction");
  assert(!moneyEqual("29.00", "30.00"), "money mismatch");
  const secret = "whsec_test";
  const body = JSON.stringify({
    id: "evt_test",
    type: "checkout.completed",
    created_at: "2026-12-08T00:00:00Z",
    organization_id: "acct_test",
    data: { checkout_id: "chk_test", payment_status: "paid", amount: "29.00", currency: "USD" },
  });
  const event = webhooks.constructEvent(body, signedEvent(secret, body), secret);
  assert(event.type === "checkout.completed", "webhook type");
  assert((event.data as { payment_status?: string }).payment_status === "paid", "payment status");
  let rejected = false;
  try {
    webhooks.constructEvent(body, signedEvent("other", body), secret);
  } catch {
    rejected = true;
  }
  assert(rejected, "bad signature rejected");

  const parsed = parseCv(SAMPLE);
  assert(parsed.contact.name === "JANE COLE", `name was ${parsed.contact.name}`);
  assert(parsed.contact.city === "Virden", `city was ${parsed.contact.city}`);
  assert(parsed.contact.region === "MB", `region was ${parsed.contact.region}`);
  assert(parsed.contact.country === "Canada", `country was ${parsed.contact.country}`);
  assert(parsed.contact.email === "jane.cole@example.com", "email");
  assert(parsed.contact.phone.includes("204"), "phone");
  assert(/linkedin\.com\/in\/jane-cole/i.test(parsed.contact.linkedin), "linkedin");
  assert(!parsed.rawText.includes("River Street") || !parsed.contact.city.includes("River"), "street stayed out of the city");
  assert(parsed.jobs.length === 2, `jobs ${parsed.jobs.length}`);
  assert(parsed.jobs[0].employer === "CIBC", parsed.jobs[0].employer);
  assert(parsed.jobs[0].title.includes("Financial"), parsed.jobs[0].title);
  assert(parsed.jobs[0].current, "current job");
  assert(parsed.jobs[0].startYear === "2024" && parsed.jobs[0].startMonth === "December", "start");
  assert(parsed.jobs[1].employer === "MNP LLP", parsed.jobs[1].employer);
  assert(parsed.education.length === 2, `education ${parsed.education.length}`);
  assert(parsed.field === "finance", parsed.field);
  assert(parsed.tools.includes("Microsoft Excel") && parsed.tools.includes("Google Docs"), parsed.tools.join(","));
  assert(parsed.claims.some((claim) => claim.phrase.toLowerCase() === "thousands"), "thousands claim");
  assert(parsed.claims.some((claim) => claim.phrase === "100%"), "percent claim");

  const input = baseRequest();
  const { apply, target } = assembleCv(input, invented);
  const { flags, ...applyBody } = apply;
  const applyText = JSON.stringify(applyBody);
  void flags;
  assert(!applyText.includes("Goldman"), "invented employer removed");
  assert(!applyText.includes("Acme"), "invented org removed");
  assert(!applyText.includes("5000") && !applyText.includes("5,000"), "invented number removed");
  assert(!/RLHF/i.test(applyText), "RLHF removed");
  assert(!applyText.toLowerCase().includes("outlier"), "unselected platform removed");
  assert(!applyText.includes("Generative AI for Everyone"), "plan course removed");
  assert(!applyText.includes("NOT HELD") && !applyText.includes("[Start date]"), "target role stayed off the apply CV");
  assert(applyText.includes("CIBC"), "real employer kept");
  assert(applyText.includes("MNP LLP"), "second employer kept");
  assert(apply.headline.split("|").length === 3, apply.headline);
  assert(/Fluent English speaker, Canada-based/.test(apply.closing), apply.closing);
  assert(apply.closing.includes("Own computer, webcam & headset"), apply.closing);
  assert(apply.flags.length > 0, "flags recorded");
  assert(apply.flags.some((flag) => /Goldman|5000|Outlier|RLHF|Generative/i.test(flag.detail)), "flags name what was removed");
  assert(target, "target preview built");
  assert(target!.sections.some((section) => section.title.includes("NOT HELD")), "suggested role section");
  assert(JSON.stringify(target).includes("Generative AI for Everyone"), "plan course on preview");
  assert(!JSON.stringify(target).includes("NOT HELD YET") || target!.kind === "target", "preview kind");

  const jobMode = assembleCv(baseRequest({ mode: "job", jobDescription: "Tax associate", includeTargetPreview: true, english: "" }), invented);
  const jobText = JSON.stringify(jobMode.apply);
  assert(!jobMode.apply.headline, "job mode has no AI headline");
  assert(!jobMode.apply.closing, "job mode has no AI closing line");
  assert(!jobText.includes("EVALUATION"), "job mode has no AI highlights");
  assert(jobMode.target === null, "job mode has no target preview");

  const withPlatform = assembleCv(baseRequest({
    platformWork: {
      selected: true,
      role: "AI response evaluator",
      startMonth: "January",
      startYear: "2025",
      endMonth: "",
      endYear: "",
      current: true,
    },
  }), invented);
  assert(JSON.stringify(withPlatform.apply).includes("Outlier"), "selected platform kept");
  assert(JSON.stringify(withPlatform.apply).includes("January 2025"), "selected dates kept");

  const docx = await renderDocx(apply);
  assert(docx.subarray(0, 2).toString() === "PK", "docx zip");
  fs.writeFileSync("/tmp/cv-apply.docx", docx);
  fs.writeFileSync("/tmp/cv-target.docx", await renderDocx(target!));
  const core = execSync("unzip -p /tmp/cv-apply.docx docProps/core.xml").toString();
  assert(core.includes("<dc:creator>JANE COLE</dc:creator>"), "docx author");
  assert(core.includes("<dc:title>JANE COLE</dc:title>"), "docx title");
  const header = execSync("unzip -p /tmp/cv-target.docx word/header1.xml").toString();
  assert(header.includes("TARGET CV: GOALS, NOT CURRENT EXPERIENCE. NOT FOR JOB APPLICATIONS."), "target header");
  const footer = execSync("unzip -p /tmp/cv-target.docx word/footer1.xml").toString();
  assert(footer.includes("Not for job applications."), "target footer");
  const applyXml = execSync("unzip -p /tmp/cv-apply.docx word/document.xml").toString();
  assert(!applyXml.includes("NOT HELD"), "apply docx has no target role");
  assert(applyXml.includes("Calibri"), "apply docx uses Calibri");
  const pdf = await renderPdf(apply);
  assert(Buffer.from(pdf.subarray(0, 4)).toString() === "%PDF", "pdf header");
  const targetPdf = await renderPdf(target!);
  const targetDoc = await PDFDocument.load(targetPdf);
  assert(targetDoc.getTitle() === "JANE COLE", "pdf title");
  assert(targetDoc.getAuthor() === "JANE COLE", "pdf author");
  assert(targetDoc.getPageCount() <= 2, `pages ${targetDoc.getPageCount()}`);

  const roundTrip = await extractUpload("jane.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", new Uint8Array(docx));
  assert(roundTrip.includes("JANE COLE"), "docx text");
  assert(roundTrip.includes("CIBC"), "docx employer");

  const blank = await PDFDocument.create();
  blank.addPage();
  try {
    await extractUpload("scan.pdf", "application/pdf", await blank.save());
    throw new Error("blank pdf should fail");
  } catch (error) {
    assert(error instanceof Error && /scan|no extractable/i.test(error.message), error instanceof Error ? error.message : "blank");
  }

  const textPdf = await PDFDocument.create();
  const page = textPdf.addPage();
  const font = await textPdf.embedFont(StandardFonts.Helvetica);
  page.drawText("JANE COLE jane.cole@example.com Financial Service Representative at CIBC", { x: 50, y: 700, size: 12, font });
  const extracted = await extractUpload("text.pdf", "application/pdf", await textPdf.save());
  assert(extracted.includes("JANE COLE"), extracted);

  const tooBig = new Uint8Array(4.5 * 1024 * 1024 + 10);
  try {
    await extractUpload("big.pdf", "application/pdf", tooBig);
    throw new Error("big file should fail");
  } catch (error) {
    assert(error instanceof Error && /4\.5 MB/.test(error.message), "size message");
  }

  console.log("cv self-check ok", { flags: apply.flags.length, pages: targetDoc.getPageCount() });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
