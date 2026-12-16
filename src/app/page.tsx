import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  Globe2,
  GraduationCap,
  Lock,
  Phone,
  Server,
  ShieldCheck,
  Sparkles,
  Truck,
  Waypoints,
} from "lucide-react";

const featuredPlatforms = [
  { name: "Outlier", role: "RLHF, coding, STEM & domain evaluation", logo: "/platforms/outlier.jpg" },
  { name: "Mercor", role: "Specialist AI lab contracts & interviews", logo: "/platforms/mercor.jpg" },
  { name: "DataAnnotation", role: "Prompt writing, grading & code review", logo: "/platforms/dataannotation.png" },
  { name: "Alignerr", role: "Labelbox expert evaluation network", logo: "/platforms/alignerr.png" },
  { name: "OneForma", role: "Multilingual annotation, search & audio", logo: "/platforms/oneforma.jpg" },
  { name: "TELUS Digital AI", role: "Search rating & linguistic evaluation", logo: "/platforms/telus-digital-ai.png" },
  { name: "Surge AI", role: "Frontier model rubrics & expert datasets", logo: "/platforms/surge-ai.jpg" },
  { name: "Mindrift", role: "Domain prompt writing & model scoring", logo: "/platforms/mindrift.png" },
  { name: "Micro1", role: "Vetted technical & multimodal AI roles", logo: "/platforms/micro1.png" },
  { name: "Snorkel AI", role: "Academic & professional benchmark data", logo: "/platforms/snorkel-ai.png" },
  { name: "Turing", role: "Software engineering & RLHF environments", logo: "/platforms/turing.svg" },
  { name: "RWS TrainAI", role: "Comparison tasks, speech & data checks", logo: "/platforms/rws-trainai.png" },
];

const tierRows = [
  {
    tier: "Probation",
    window: "Weeks 1 to 2",
    workerShare: "10%",
    ownerShare: "40%",
    platformShare: "50%",
    requirement: "Initial identity check, contract signature, and first graded batches",
  },
  {
    tier: "Standard",
    window: "Month 1+",
    workerShare: "16.5%",
    ownerShare: "36.5%",
    platformShare: "47%",
    requirement: "3.5+ quality score and consistent weekly submission hours",
  },
  {
    tier: "Verified",
    window: "Month 3+",
    workerShare: "23%",
    ownerShare: "33%",
    platformShare: "44%",
    requirement: "4.0+ quality score across multiple projects with zero compliance flags",
  },
  {
    tier: "Elite",
    window: "Month 6+",
    workerShare: "30%",
    ownerShare: "30%",
    platformShare: "40%",
    requirement: "Top 10% reviewer accuracy and long-term account stewardship",
  },
];

const memberNotes = [
  {
    quote:
      "Before Work Proxy, every application stopped at the country dropdown. Within three weeks of matching, I was submitting steady evaluation batches and getting paid every Friday.",
    name: "Chinedu O.",
    meta: "Verified Contributor · Lagos",
    tag: "23% tier",
  },
  {
    quote:
      "My Appen and Outlier profiles sat unused after I changed day jobs. Having a signed agreement and monthly statements turned dead accounts into predictable extra income.",
    name: "James W.",
    meta: "Account Partner · Manchester, UK",
    tag: "Account owner",
  },
  {
    quote:
      "The Academy classes and CV tool fixed how I wrote rationales. I passed screening on my first attempt and moved up to Elite in six months.",
    name: "Aisha B.",
    meta: "Elite Contributor · Abuja",
    tag: "30% tier",
  },
];

const faqs = [
  {
    q: "Can Nigerians really earn $2,000–$10,000+/month with The Dispatch Bible without a US visa or truck?",
    a: "Yes. Independent freight dispatchers work remotely from Nigeria using a laptop and +1 US VoIP number as contracted agents for US truck owners, earning 5%–10% of each truck's weekly gross revenue ($520/week per truck at 8% on $6,500 gross) paid weekly in USD via Grey, Raenest, or Payoneer. Chapter 01 is completely free to read before paying the ₦20,000 launch fee (33% off ₦30,000).",
  },
  {
    q: "How does an account partnership stay safe for both sides?",
    a: "Neither side hands over raw logins in chat. Both parties sign an Account Management Agreement defining revenue splits, acceptable use, and ban liability. Credentials stay encrypted in the vault until escrow is active.",
  },
  {
    q: "How and when do contributors get paid?",
    a: "Contributors are paid weekly or bi-weekly once platform earnings clear verification. Payouts run through Payoneer, Grey, Geegpay, or USDT, while account owners receive consolidated monthly distributions.",
  },
  {
    q: "Can I use Work Proxy tools if I manage my own independent account?",
    a: "Yes. You can buy residential, mobile, or datacenter proxies, rent foreign SMS numbers, run dedicated Windows RDP desktops, tailor your CV for AI roles, or take The Dispatch Bible and AI Training Master Class without joining a managed partnership.",
  },
  {
    q: "What happens if an account is paused or flagged by a platform?",
    a: "Every partnership contract separates platform-wide pauses from contributor negligence. Our team reviews audit logs within 48 hours and resolves escrow balances based on documented evidence.",
  },
];

export default function HomePage() {
  return (
    <>
      <Navbar />

      <main className="lp">
        {/* ── 0. Top Launch Announcement Bar ── */}
        <div className="lp-launch-bar">
          <div className="container lp-launch-inner">
            <span className="lp-launch-pill">
              <Sparkles size={12} /> NEW 2026 COURSE
            </span>
            <p className="lp-launch-text">
              <strong>The Dispatch Bible:</strong> Earn $2,000–$10,000+/mo dispatching US trucks remotely from Nigeria —{" "}
              <span className="lp-launch-price"><s>₦30,000</s> <strong>₦20,000</strong> (33% off)</span>
            </p>
            <div className="lp-launch-links">
              <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-launch-cta">
                Read Chapter 01 Free <ArrowRight size={13} />
              </Link>
              <Link href="/academy/dispatch" className="lp-launch-sublink">
                See Syllabus
              </Link>
            </div>
          </div>
        </div>

        {/* ── 1. Editorial Split Hero ── */}
        <section className="lp-hero">
          <div className="container">
            <div className="lp-hero-grid">
              <div className="lp-hero-copy">
                <p className="lp-kicker">
                  <span className="lp-dot" aria-hidden />
                  Remote AI Work, US Freight Dispatch Training &amp; Infrastructure
                </p>
                <h1 className="lp-h1">
                  Work on global AI platforms, backed by real contracts and tools.
                </h1>
                <p className="lp-lede">
                  Work Proxy pairs UK and US account holders with vetted Nigerian contributors under written escrow agreements. We also supply proxies, dedicated RDP desktops, CV tooling, and high-income remote career manuals including <strong>The Dispatch Bible</strong> and our AI Training Master Class.
                </p>

                <div className="lp-hero-actions">
                  <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-btn lp-btn-emerald">
                    <Truck size={16} /> The Dispatch Bible · Free Ch. 01 <ArrowRight size={15} />
                  </Link>
                  <Link href="/workers/apply" className="lp-btn lp-btn-ink">
                    Apply as a Contributor
                  </Link>
                  <Link href="/academy" className="lp-btn lp-btn-blue">
                    Try Free AI Class 01
                  </Link>
                  <Link href="/auth/register?role=owner" className="lp-btn lp-btn-paper">
                    List an Idle Account
                  </Link>
                </div>

                <div className="lp-hero-dispatch-bar">
                  <div className="lp-hero-dispatch-meta">
                    <span className="lp-tag lp-tag-green">New Launch · 33% Off</span>
                    <span>
                      <strong>The Dispatch Bible (12 Chapters + 60-Min Exam):</strong> Learn how Nigerians earn $520/week per US truck in daytime WAT hours.{" "}
                      <strong>₦20,000</strong> <s>₦30,000</s>.
                    </span>
                  </div>
                  <div className="lp-hero-dispatch-links">
                    <Link href="/academy/dispatch">Open Course →</Link>
                    <Link href="/blog/how-nigerians-earn-usd-weekly-us-freight-dispatching">Read Income Breakdown →</Link>
                  </div>
                </div>

                <dl className="lp-ledger-strip">
                  <div>
                    <dt>40+ Platforms</dt>
                    <dd>Tracked across RLHF, code, stem, and annotation</dd>
                  </div>
                  <div>
                    <dt>$2k–$10k+/mo</dt>
                    <dd>Remote US freight dispatch potential (1–5 trucks)</dd>
                  </div>
                  <div>
                    <dt>Weekly Payouts</dt>
                    <dd>Settled via Payoneer, Grey, Raenest, or USDT</dd>
                  </div>
                </dl>
              </div>

              <div className="lp-hero-media">
                <figure className="lp-photo-frame">
                  <img
                    src="/landing/hero-worker-lagos.jpg"
                    alt="Remote AI contributor working from a sunlit timber desk in Lagos"
                    width={1400}
                    height={1050}
                  />
                  <figcaption className="lp-photo-caption">
                    <span>Lagos, NG · Morning evaluation block</span>
                    <span>Escrow-backed partnership</span>
                  </figcaption>
                </figure>

                <div className="lp-receipt-card" aria-label="Sample weekly settlement summary">
                  <div className="lp-receipt-head">
                    <span>Weekly Escrow Settlement</span>
                    <span className="lp-pill-green">Cleared</span>
                  </div>
                  <div className="lp-receipt-rows">
                    <div>
                      <span>Project batch (Outlier STEM)</span>
                      <strong>$640.00</strong>
                    </div>
                    <div>
                      <span>Verified contributor share (23%)</span>
                      <strong>$147.20</strong>
                    </div>
                    <div>
                      <span>UK account partner share (33%)</span>
                      <strong>$211.20</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 1B. Flagship Launch Spotlight: The Dispatch Bible ── */}
        <section className="lp-dispatch-band" aria-label="Featured Course: The Dispatch Bible">
          <div className="container">
            <div className="lp-dispatch-grid">
              <div className="lp-dispatch-copy">
                <div className="lp-dispatch-badges">
                  <span className="lp-db-pill lp-db-pill-emerald">
                    <Sparkles size={13} /> Flagship 2026 Launch · 33% Off
                  </span>
                  <span className="lp-db-pill">12 Field Chapters</span>
                  <span className="lp-db-pill">60-Min Certification Exam</span>
                </div>

                <h2 className="lp-dispatch-h2">
                  The Dispatch Bible: Earn $2,000 to $10,000+/Month Dispatching US Trucks from Nigeria.
                </h2>

                <p className="lp-dispatch-lede">
                  Over 90% of US trucking companies are small 1–6 truck owner-operators who happily pay <strong>5% to 10% every Friday</strong> to a sharp dispatcher who finds high-RPM loads and handles broker calls. Work daytime Nigerian hours (1 PM–4 PM WAT), collect USD directly via Grey, Raenest, or Payoneer, and build recurring weekly income — with <strong>zero truck ownership, zero visa, and zero $75,000 broker bond</strong>.
                </p>

                <div className="lp-dispatch-stats">
                  <div>
                    <span>1 Starter Box Truck</span>
                    <strong>$1,280/mo</strong>
                    <small>~₦1.92M / month</small>
                  </div>
                  <div>
                    <span>1 Full Semi-Truck</span>
                    <strong>$2,080/mo</strong>
                    <small>~₦3.12M / month</small>
                  </div>
                  <div>
                    <span>3 Trucks (Solo)</span>
                    <strong>$6,240/mo</strong>
                    <small>~₦9.36M / month</small>
                  </div>
                  <div className="lp-dispatch-stat-hi">
                    <span>5 Trucks (Agency)</span>
                    <strong>$10,400/mo</strong>
                    <small>~₦15.6M / month</small>
                  </div>
                </div>

                <ul className="lp-dispatch-checks">
                  <li><Check size={15} /> <strong>Chapter 01 Free Preview:</strong> Full Nigerian USD/Naira income math &amp; benefits — no login required</li>
                  <li><Check size={15} /> <strong>Scripts, Math &amp; Playbooks:</strong> 10 trailer specs, All-In RPM math, broker call scripts &amp; 8 road-crisis guides</li>
                  <li><Check size={15} /> <strong>Nigeria-to-USA Setup:</strong> +1 US VoIP numbers, Grey/Raenest/Payoneer ACH, WAT shift &amp; remote US LLC</li>
                  <li><Check size={15} /> <strong>Interactive Certification Exam:</strong> 26 MCQs + 2 RateCon/ELD visual canvas labs + 4 dispatch simulations</li>
                </ul>

                <div className="lp-dispatch-price-row">
                  <div className="lp-dispatch-price">
                    <s>₦30,000</s>
                    <strong>₦20,000</strong>
                    <span className="lp-db-save">Save 33% · Lifetime Access</span>
                  </div>
                </div>

                <div className="lp-hero-actions">
                  <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-btn lp-btn-emerald">
                    Read Chapter 01 Free <ArrowRight size={16} />
                  </Link>
                  <Link href="/academy/dispatch#buy" className="lp-btn lp-btn-light">
                    Unlock All 12 Chapters (₦20,000)
                  </Link>
                  <Link href="/blog/how-nigerians-earn-usd-weekly-us-freight-dispatching" className="lp-btn lp-btn-outline-dark">
                    Read the Blog Breakdown
                  </Link>
                </div>
              </div>

              <div className="lp-dispatch-media">
                <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-dispatch-visual-main">
                  <img
                    src="/academy/images/dispatch_nigerian_income.jpg"
                    alt="Earning in USD from Nigeria: Independent Freight Dispatch Income Roadmap"
                    width={1344}
                    height={756}
                    loading="eager"
                  />
                  <span>Chapter 01 Free Preview · Click to read the full USD/Naira breakdown →</span>
                </Link>
                <div className="lp-dispatch-visual-row">
                  <Link href="/academy/dispatch" className="lp-dispatch-mini-card">
                    <img
                      src="/academy/images/dispatch_cover.jpg"
                      alt="The Dispatch Bible 2026 Edition cover"
                      width={1344}
                      height={756}
                      loading="lazy"
                    />
                    <div>
                      <strong>12-Chapter Field Manual</strong>
                      <span>60 chapter quiz items &amp; scripts</span>
                    </div>
                  </Link>
                  <Link href="/academy/dispatch/exam" className="lp-dispatch-mini-card">
                    <img
                      src="/academy/images/dispatch_exam_ratecon.jpg"
                      alt="Interactive RateCon audit certification exam lab"
                      width={1344}
                      height={756}
                      loading="lazy"
                    />
                    <div>
                      <strong>60-Min Certification Exam</strong>
                      <span>Interactive RateCon &amp; ELD labs</span>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. Real Platform Directory Showcase ── */}
        <section className="lp-band lp-band-white">
          <div className="container">
            <div className="lp-sec-split">
              <div>
                <p className="lp-eyebrow">Platform Directory</p>
                <h2 className="lp-h2">43 AI labs and annotation platforms, mapped in one directory.</h2>
              </div>
              <div className="lp-sec-right">
                <p className="lp-body">
                  Stop chasing dead referral links. Browse real hiring companies across RLHF, software, law, medicine, multilingual speech, and robotics data, then pair your application with our CV Maker or managed onboarding.
                </p>
                <Link href="/platforms" className="lp-text-link">
                  Open all 43 platforms <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="lp-platform-grid">
              {featuredPlatforms.map((platform) => (
                <Link href="/platforms" key={platform.name} className="lp-platform-card">
                  <img
                    src={platform.logo}
                    alt={`${platform.name} logo`}
                    width={42}
                    height={42}
                    loading="lazy"
                    className="lp-platform-logo"
                  />
                  <div className="lp-platform-meta">
                    <h3>{platform.name}</h3>
                    <p>{platform.role}</p>
                  </div>
                  <ArrowUpRight size={15} className="lp-platform-arrow" aria-hidden />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* ── 3. Two-Sided Documentary Story: Owners & Contributors ── */}
        <section className="lp-band" id="how">
          <div className="container">
            <div className="lp-sec-head">
              <p className="lp-eyebrow">How Managed Partnerships Work</p>
              <h2 className="lp-h2">Idle UK and US accounts meet trained full-time contributors.</h2>
              <p className="lp-body">
                Informal account sharing breaks down over missing payments, leaked passwords, and sloppy task quality. Work Proxy replaces guesswork with written contracts, encrypted credential access, and graded quality tiers.
              </p>
            </div>

            <div className="lp-story-grid">
              <article className="lp-story-card">
                <div className="lp-story-img">
                  <img
                    src="/landing/partner-manchester.jpg"
                    alt="Account partner in a brick flat in Manchester checking monthly earnings over coffee"
                    width={1400}
                    height={1050}
                    loading="lazy"
                  />
                </div>
                <div className="lp-story-body">
                  <span className="lp-tag">01 · For UK &amp; US Account Holders</span>
                  <h3>Turn an unused platform profile into monthly passive income</h3>
                  <p>
                    Submit your verified account, sign the management agreement, and keep full visibility into weekly output. You earn 30% to 40% of gross payouts each month without logging in to run tasks yourself.
                  </p>
                  <ul className="lp-checks">
                    <li><Check size={15} /> AES-256 encrypted credential vault with audit logs</li>
                    <li><Check size={15} /> Clear contract liability rules if a contributor breaks guidelines</li>
                    <li><Check size={15} /> Automated monthly statements and payout tracking</li>
                  </ul>
                  <Link href="/auth/register?role=owner" className="lp-text-link">
                    Register as an account partner <ArrowRight size={15} />
                  </Link>
                </div>
              </article>

              <article className="lp-story-card">
                <div className="lp-story-img">
                  <img
                    src="/landing/evaluator-desk.jpg"
                    alt="Clean dual-screen desk setup with handwritten rubric notes and wired headphones"
                    width={1400}
                    height={788}
                    loading="lazy"
                  />
                </div>
                <div className="lp-story-body">
                  <span className="lp-tag">02 · For Skilled Contributors &amp; Specialists</span>
                  <h3>Access geo-restricted projects and grow your cut to 30%</h3>
                  <p>
                    Pass vetting, sign your contributor agreement, and work consistent weekly blocks on platforms that pay in USD. As your quality ratings hold steady, your share triples automatically over six months.
                  </p>
                  <ul className="lp-checks">
                    <li><Check size={15} /> Weekly payouts to Payoneer, Grey, Geegpay, or USDT</li>
                    <li><Check size={15} /> Done-for-you qualification help available through Onboarding Services</li>
                    <li><Check size={15} /> 48-hour human dispute mediation backed by task records</li>
                  </ul>
                  <div className="lp-inline-links">
                    <Link href="/workers/apply" className="lp-text-link">
                      Apply to work <ArrowRight size={15} />
                    </Link>
                    <Link href="/services" className="lp-text-link lp-text-muted">
                      Explore onboarding help <ArrowRight size={15} />
                    </Link>
                  </div>
                </div>
              </article>
            </div>

            {/* Clean Financial Split Schedule */}
            <div className="lp-table-card" id="earnings">
              <div className="lp-table-head">
                <div>
                  <h3>Transparent Revenue Schedule</h3>
                  <p>Every dollar earned on a managed account follows a fixed, pre-agreed split.</p>
                </div>
                <span className="lp-mono-note">Automatic progression based on verified quality ratings</span>
              </div>
              <div className="lp-table-scroll">
                <table className="lp-table">
                  <thead>
                    <tr>
                      <th>Tier</th>
                      <th>Timeline</th>
                      <th>Contributor</th>
                      <th>Account Owner</th>
                      <th>Work Proxy</th>
                      <th>Qualification Benchmark</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tierRows.map((row) => (
                      <tr key={row.tier}>
                        <td><strong>{row.tier}</strong></td>
                        <td className="lp-mono">{row.window}</td>
                        <td className="lp-mono lp-blue">{row.workerShare}</td>
                        <td className="lp-mono">{row.ownerShare}</td>
                        <td className="lp-mono lp-muted">{row.platformShare}</td>
                        <td>{row.requirement}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>

        {/* ── 4. Complete Work Proxy Toolkit (Proxies, Numbers, CV, Academy, Services) ── */}
        <section className="lp-band lp-band-white">
          <div className="container">
            <div className="lp-sec-split">
              <div>
                <p className="lp-eyebrow">Self-Serve Shop &amp; Career Tools</p>
                <h2 className="lp-h2">Everything you need to apply, connect, and pass review.</h2>
              </div>
              <p className="lp-body lp-sec-right">
                Managing your own remote career? Top up your NGN wallet once and provision clean IPs, foreign verification numbers, ATS-safe evaluator CVs, or hands-on training in minutes.
              </p>
            </div>

            {/* Featured Academy Card 01: The Dispatch Bible */}
            <div className="lp-academy-feature lp-academy-dispatch">
              <div className="lp-academy-copy">
                <div className="lp-badge-row">
                  <span className="lp-tag lp-tag-green">
                    <Truck size={14} /> New Launch · 12 Chapters + 60-Min Exam
                  </span>
                  <span className="lp-tag lp-tag-blue">Chapter 01 Free Preview</span>
                </div>
                <h3>The Dispatch Bible: Independent US Freight Dispatching from Nigeria (2026 Edition)</h3>
                <p>
                  Learn the complete beginner-to-pro operational system to earn $2,000–$10,000+/month remotely dispatching US trucks. Covers Nigerian USD/Naira fleet math, 49 CFR § 371.2 compliance, 10 commercial trailer specs, All-In RPM math, word-for-word broker negotiation scripts, 8 emergency playbooks, +1 US VoIP &amp; Grey/Raenest ACH setup, and a timed 60-minute Certification Exam.
                </p>
                <div className="lp-academy-price">
                  <s>₦30,000</s>
                  <strong>₦20,000</strong>
                  <span>Launch discount (33% off) · One-time payment · Lifetime access</span>
                </div>
                <div className="lp-hero-actions">
                  <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-btn lp-btn-emerald">
                    Read Chapter 01 Free <ArrowRight size={15} />
                  </Link>
                  <Link href="/academy/dispatch" className="lp-btn lp-btn-ink">
                    Explore 12 Chapters
                  </Link>
                  <Link href="/academy/dispatch/exam" className="lp-btn lp-btn-paper">
                    Preview 60-Min Exam
                  </Link>
                </div>
              </div>

              <div className="lp-academy-shots">
                <figure className="lp-shot-main">
                  <img
                    src="/academy/images/dispatch_nigeria_us.jpg"
                    alt="Remote cross-border Nigeria-to-USA freight dispatch operations tech stack"
                    width={1344}
                    height={756}
                    loading="lazy"
                  />
                  <figcaption>Nigeria-to-USA VoIP, load boards &amp; weekly USD ACH payouts</figcaption>
                </figure>
                <figure className="lp-shot-sub">
                  <img
                    src="/academy/images/dispatch_rpm_math.jpg"
                    alt="Rate-per-mile and deadhead cost breakdown calculator visual"
                    width={1344}
                    height={756}
                    loading="lazy"
                  />
                  <figcaption>All-In RPM freight math, scripts &amp; 8-point RateCon audits</figcaption>
                </figure>
              </div>
            </div>

            {/* Featured Academy Card 02: AI Training Master Class */}
            <div className="lp-academy-feature">
              <div className="lp-academy-copy">
                <div className="lp-badge-row">
                  <span className="lp-tag lp-tag-blue">
                    <GraduationCap size={14} /> Work Proxy Academy · 21 Classes
                  </span>
                  <span className="lp-tag lp-tag-green">Class 01 Free Preview</span>
                </div>
                <h3>AI Training Master Class: learn annotation, RLHF, CV tailoring, and rubric grading</h3>
                <p>
                  Most applicants fail platform screening because they write generic resumes or vague one-line justifications. Our structured curriculum walks through real pairwise evaluations, fact-checking, coding &amp; SQL rubrics, medical scribing, STEM math, robotics video labeling, and a timed 75-minute final exam.
                </p>
                <div className="lp-academy-price">
                  <s>₦50,000</s>
                  <strong>₦30,000</strong>
                  <span>One-time payment · Lifetime access</span>
                </div>
                <div className="lp-hero-actions">
                  <Link href="/academy/how-ai-training-jobs-work" className="lp-btn lp-btn-blue">
                    Read Class 01 Free <ArrowRight size={15} />
                  </Link>
                  <Link href="/academy" className="lp-btn lp-btn-paper">
                    Browse Full Syllabus
                  </Link>
                </div>
              </div>

              <div className="lp-academy-shots">
                <figure className="lp-shot-main">
                  <img
                    src="/academy/images/ex_m16_perception_boxes.jpg"
                    alt="Robotics perception bounding box annotation lesson from Work Proxy Academy"
                    width={1600}
                    height={873}
                    loading="lazy"
                  />
                  <figcaption>Robotics &amp; multimodal perception exercises</figcaption>
                </figure>
                <figure className="lp-shot-sub">
                  <img
                    src="/academy/images/mock_m04_rlhf.jpg"
                    alt="RLHF side-by-side model evaluation workspace lesson"
                    width={1600}
                    height={893}
                    loading="lazy"
                  />
                  <figcaption>Side-by-side RLHF rubric grading</figcaption>
                </figure>
              </div>
            </div>

            {/* 2 Grouped Service Panels: (1) Proxies & Numbers, (2) CV Making & Onboarding */}
            <div className="lp-tool-groups">
              <div className="lp-tool-group">
                <div className="lp-tool-group-head">
                  <span className="lp-tool-group-kicker">Group 01 · Connections &amp; Verification</span>
                  <h3>Proxies &amp; Virtual Numbers</h3>
                </div>
                <div className="lp-tool-pair">
                  <Link href="/proxies" className="lp-tool-card">
                    <div className="lp-tool-icon"><Waypoints size={20} /></div>
                    <h4>Residential, Mobile &amp; ISP Proxies</h4>
                    <p>Clean static and rotating IPs across key countries, funded straight from your Work Proxy wallet with instant credentials.</p>
                    <span className="lp-tool-cta">Open proxy shop <ArrowRight size={14} /></span>
                  </Link>

                  <Link href="/numbers" className="lp-tool-card">
                    <div className="lp-tool-icon"><Phone size={20} /></div>
                    <h4>Foreign Virtual Numbers</h4>
                    <p>Rent dedicated international numbers to receive SMS and OTP verification codes directly inside your dashboard inbox.</p>
                    <span className="lp-tool-cta">Browse numbers <ArrowRight size={14} /></span>
                  </Link>
                </div>
              </div>

              <div className="lp-tool-group">
                <div className="lp-tool-group-head">
                  <span className="lp-tool-group-kicker">Group 02 · Applications &amp; Assessments</span>
                  <h3>CV Making &amp; Onboarding</h3>
                </div>
                <div className="lp-tool-pair">
                  <Link href="/cv" className="lp-tool-card">
                    <div className="lp-tool-icon"><FileText size={20} /></div>
                    <h4>AI Evaluator CV Maker</h4>
                    <p>Reframe real banking, teaching, healthcare, legal, or technical work into an ATS-clean AI evaluator CV without invented claims. <strong>Promo:</strong> pay ₦5,000 now and get <strong>3 free bonus CV credits</strong> (4 CVs total).</p>
                    <span className="lp-tool-cta">Tailor your CV · ₦5,000 <ArrowRight size={14} /></span>
                  </Link>

                  <Link href="/services" className="lp-tool-card">
                    <div className="lp-tool-icon"><ShieldCheck size={20} /></div>
                    <h4>Done-For-You Onboarding</h4>
                    <p>Need hands-on help? Book qualification assessment writing (from ₦60,000), full account registration, or 1-on-1 coaching.</p>
                    <span className="lp-tool-cta">View services <ArrowRight size={14} /></span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 5. Dedicated Windows RDP Infrastructure (Real Colocation Photography) ── */}
        <section className="lp-band">
          <div className="container">
            <div className="lp-rdp-grid">
              <figure className="lp-rdp-photo">
                <img
                  src="/landing/datacenter-london.jpg"
                  alt="Perforated black steel server cabinets with yellow and blue fiber-optic cabling inside a European colocation facility"
                  width={1400}
                  height={788}
                  loading="lazy"
                />
                <figcaption className="lp-rdp-caption">
                  <span><Server size={14} /> Dedicated vCores · NVMe · Dual 25 Gbps uplinks</span>
                  <span className="lp-mono">18 global cities</span>
                </figcaption>
              </figure>

              <div className="lp-rdp-copy">
                <p className="lp-eyebrow">Dedicated Windows RDP</p>
                <h2 className="lp-h2">Always-on remote desktops in 18 real datacenters.</h2>
                <p className="lp-body">
                  Run browser sessions and long evaluation blocks from a licensed Windows Server machine with a dedicated IP in London, New York, Frankfurt, Amsterdam, Toronto, or 13 other metro hubs.
                </p>

                <div className="lp-rdp-plans">
                  <div className="lp-rdp-plan">
                    <span className="lp-rdp-name">Starter</span>
                    <strong>$20<span>/mo</span></strong>
                    <span className="lp-mono">1 vCore · 2 GB · 30 GB NVMe</span>
                  </div>
                  <div className="lp-rdp-plan lp-rdp-plan-featured">
                    <span className="lp-rdp-name">Pro · Most Picked</span>
                    <strong>$30<span>/mo</span></strong>
                    <span className="lp-mono">2 vCore · 4 GB · 50 GB NVMe</span>
                  </div>
                  <div className="lp-rdp-plan">
                    <span className="lp-rdp-name">Elite</span>
                    <strong>$40<span>/mo</span></strong>
                    <span className="lp-mono">4 vCore · 8 GB · 100 GB NVMe</span>
                  </div>
                </div>

                <div className="lp-hero-actions">
                  <Link href="/rdp" className="lp-btn lp-btn-ink">
                    Configure RDP Server <ArrowRight size={15} />
                  </Link>
                  <Link href="/rdp#locations" className="lp-btn lp-btn-paper">
                    <Globe2 size={15} /> See all 18 locations
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ── 6. Grounded Member Notes & FAQ ── */}
        <section className="lp-band lp-band-white" id="faq">
          <div className="container">
            <div className="lp-sec-head">
              <p className="lp-eyebrow">From the Network</p>
              <h2 className="lp-h2">What contributors and account partners report.</h2>
            </div>

            <div className="lp-quotes-grid">
              {memberNotes.map((note) => (
                <figure key={note.name} className="lp-quote-card">
                  <blockquote>&ldquo;{note.quote}&rdquo;</blockquote>
                  <figcaption>
                    <div>
                      <strong>{note.name}</strong>
                      <span>{note.meta}</span>
                    </div>
                    <span className="lp-quote-tag">{note.tag}</span>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="lp-faq-wrap">
              <div className="lp-faq-intro">
                <p className="lp-eyebrow">Questions &amp; Answers</p>
                <h3>Straight answers before you start.</h3>
                <p>
                  Still unsure which path fits your situation? Read{" "}
                  <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential">Chapter 01 of The Dispatch Bible</Link>{" "}
                  (free Nigerian USD income breakdown), our{" "}
                  <Link href="/how-to-register">registration walkthrough</Link>, or Class 01 of the{" "}
                  <Link href="/academy">AI Training Master Class</Link> at no cost.
                </p>
              </div>

              <div className="lp-faq-list">
                {faqs.map((item, idx) => (
                  <details key={item.q} className="lp-faq-item" open={idx === 0}>
                    <summary>{item.q}</summary>
                    <p>{item.a}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── 7. Clean Editorial Closing Panel ── */}
        <section className="lp-band">
          <div className="container">
            <div className="lp-closing">
              <div className="lp-closing-copy">
                <p className="lp-closing-kicker">
                  <Lock size={14} /> Written contracts · Encrypted vault · Wallet &amp; card checkout
                </p>
                <h2>Pick where you want to start today.</h2>
                <p>
                  Read Chapter 01 of <strong>The Dispatch Bible</strong> free (₦20,000 launch discount — 33% off ₦30,000), apply for a managed AI contributor seat, list an idle UK or US platform account, or jump into the self-serve proxy shop.
                </p>
              </div>
              <div className="lp-closing-actions">
                <Link href="/academy/dispatch/earning-usd-from-nigeria-benefits-and-income-potential" className="lp-btn lp-btn-emerald">
                  <Truck size={16} /> Start The Dispatch Bible Free <ArrowRight size={16} />
                </Link>
                <Link href="/workers/apply" className="lp-btn lp-btn-blue">
                  Apply as Contributor
                </Link>
                <Link href="/auth/register?role=owner" className="lp-btn lp-btn-light">
                  List Your Account
                </Link>
                <Link href="/proxies" className="lp-btn lp-btn-outline-dark">
                  Open Proxy Shop
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      <style>{`
        .lp {
          color: var(--text-primary);
          background: var(--bg-primary);
        }

        /* ── Top Launch Announcement Bar ── */
        .lp-launch-bar {
          background: linear-gradient(90deg, #0b1324 0%, #111f38 60%, #0b241d 100%);
          color: #f8fafc;
          border-bottom: 1px solid rgba(52, 211, 153, 0.25);
          padding: 10px 0;
        }
        .lp-launch-inner {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-wrap: wrap;
          gap: 10px 16px;
          text-align: center;
        }
        .lp-launch-pill {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          font-weight: 800;
          letter-spacing: 0.06em;
          color: #064e3b;
          background: #34d399;
          padding: 3px 10px;
          border-radius: 999px;
          flex-shrink: 0;
        }
        .lp-launch-text {
          font-size: 13.5px;
          color: #e2e8f0;
          margin: 0;
        }
        .lp-launch-text strong {
          color: #ffffff;
        }
        .lp-launch-price s {
          color: #94a3b8;
          margin-right: 4px;
        }
        .lp-launch-price strong {
          color: #6ee7b7;
        }
        .lp-launch-links {
          display: inline-flex;
          align-items: center;
          gap: 12px;
        }
        .lp-launch-cta {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 12.5px;
          font-weight: 700;
          color: #ffffff;
          background: #059669;
          padding: 5px 12px;
          border-radius: 999px;
          text-decoration: none;
          transition: background 0.15s ease;
        }
        .lp-launch-cta:hover {
          background: #047857;
        }
        .lp-launch-sublink {
          font-size: 12.5px;
          font-weight: 600;
          color: #93c5fd;
          text-decoration: underline;
          text-underline-offset: 3px;
        }

        /* ── Emerald Accent Button & Hero Dispatch Strip ── */
        .lp-btn-emerald {
          background: #059669;
          color: #ffffff;
        }
        .lp-btn-emerald:hover {
          background: #047857;
        }
        .lp-hero-dispatch-bar {
          margin-top: 18px;
          padding: 14px 16px;
          border-radius: 14px;
          background: linear-gradient(135deg, #ecfdf5 0%, #eff6ff 100%);
          border: 1px solid #a7f3d0;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .lp-hero-dispatch-meta {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px 10px;
          font-size: 13.5px;
          line-height: 1.5;
          color: #1e293b;
        }
        .lp-hero-dispatch-meta .lp-tag {
          margin-bottom: 0;
        }
        .lp-hero-dispatch-meta s {
          color: #64748b;
          margin-left: 4px;
        }
        .lp-hero-dispatch-links {
          display: flex;
          flex-wrap: wrap;
          gap: 14px;
          font-size: 13px;
          font-weight: 700;
        }
        .lp-hero-dispatch-links a {
          color: #047857;
          text-decoration: none;
        }
        .lp-hero-dispatch-links a:hover {
          text-decoration: underline;
        }

        /* ── 1B. Flagship Post-Hero Dispatch Bible Spotlight ── */
        .lp-dispatch-band {
          background: linear-gradient(135deg, #0b1324 0%, #101b33 55%, #0c221d 100%);
          color: #f8fafc;
          padding: 72px 0;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .lp-dispatch-grid {
          display: grid;
          grid-template-columns: 1.12fr 0.88fr;
          gap: 44px;
          align-items: center;
        }
        @media (max-width: 980px) {
          .lp-dispatch-band {
            padding: 52px 0;
          }
          .lp-dispatch-grid {
            grid-template-columns: 1fr;
            gap: 30px;
          }
        }
        .lp-dispatch-badges {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 16px;
        }
        .lp-db-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: 0.04em;
          padding: 5px 12px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.09);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #e2e8f0;
        }
        .lp-db-pill-emerald {
          background: rgba(16, 185, 129, 0.18);
          border-color: rgba(52, 211, 153, 0.45);
          color: #6ee7b7;
        }
        .lp-dispatch-h2 {
          font-family: var(--font-display);
          font-size: clamp(28px, 3.6vw, 44px);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.03em;
          color: #ffffff;
          margin: 0 0 16px;
        }
        .lp-dispatch-lede {
          font-size: 15.5px;
          line-height: 1.72;
          color: #cbd5e1;
          margin: 0 0 22px;
        }
        .lp-dispatch-lede strong {
          color: #ffffff;
        }
        .lp-dispatch-stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
          margin-bottom: 22px;
        }
        @media (max-width: 640px) {
          .lp-dispatch-stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        .lp-dispatch-stats > div {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 13px;
          padding: 12px 13px;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }
        .lp-dispatch-stats .lp-dispatch-stat-hi {
          background: rgba(16, 185, 129, 0.14);
          border-color: rgba(52, 211, 153, 0.42);
        }
        .lp-dispatch-stats span {
          font-size: 11px;
          font-weight: 600;
          color: #94a3b8;
        }
        .lp-dispatch-stats strong {
          font-family: var(--font-display);
          font-size: 19px;
          font-weight: 800;
          color: #6ee7b7;
          letter-spacing: -0.02em;
        }
        .lp-dispatch-stats small {
          font-size: 11.5px;
          color: #e2e8f0;
        }
        .lp-dispatch-checks {
          list-style: none;
          padding: 0;
          margin: 0 0 22px;
          display: flex;
          flex-direction: column;
          gap: 9px;
        }
        .lp-dispatch-checks li {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          font-size: 14px;
          line-height: 1.55;
          color: #cbd5e1;
        }
        .lp-dispatch-checks svg {
          color: #34d399;
          flex-shrink: 0;
          margin-top: 3px;
        }
        .lp-dispatch-checks strong {
          color: #ffffff;
        }
        .lp-dispatch-price-row {
          margin-bottom: 18px;
        }
        .lp-dispatch-price {
          display: inline-flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 10px;
        }
        .lp-dispatch-price s {
          font-size: 17px;
          color: #94a3b8;
        }
        .lp-dispatch-price strong {
          font-family: var(--font-display);
          font-size: 34px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #ffffff;
        }
        .lp-db-save {
          font-size: 12.5px;
          font-weight: 700;
          color: #6ee7b7;
          background: rgba(16, 185, 129, 0.16);
          border: 1px solid rgba(52, 211, 153, 0.35);
          padding: 4px 10px;
          border-radius: 999px;
        }
        .lp-dispatch-media {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .lp-dispatch-visual-main {
          display: block;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(52, 211, 153, 0.35);
          border-radius: 18px;
          padding: 10px;
          text-decoration: none;
          transition: transform 0.16s ease, border-color 0.16s ease;
        }
        .lp-dispatch-visual-main:hover {
          transform: translateY(-2px);
          border-color: #34d399;
        }
        .lp-dispatch-visual-main img {
          width: 100%;
          height: auto;
          display: block;
          border-radius: 12px;
        }
        .lp-dispatch-visual-main span {
          display: block;
          padding: 10px 6px 4px;
          font-size: 12.5px;
          font-weight: 700;
          color: #6ee7b7;
        }
        .lp-dispatch-visual-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
        }
        @media (max-width: 520px) {
          .lp-dispatch-visual-row {
            grid-template-columns: 1fr;
          }
        }
        .lp-dispatch-mini-card {
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 14px;
          padding: 8px;
          text-decoration: none;
          transition: border-color 0.16s ease, transform 0.16s ease;
        }
        .lp-dispatch-mini-card:hover {
          border-color: rgba(147, 197, 253, 0.55);
          transform: translateY(-2px);
        }
        .lp-dispatch-mini-card img {
          width: 100%;
          height: 110px;
          object-fit: cover;
          border-radius: 9px;
          display: block;
        }
        .lp-dispatch-mini-card div {
          padding: 8px 4px 2px;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        .lp-dispatch-mini-card strong {
          font-size: 13px;
          color: #ffffff;
        }
        .lp-dispatch-mini-card span {
          font-size: 11.5px;
          color: #94a3b8;
        }
        .lp-academy-dispatch {
          border-color: #a7f3d0;
          background: linear-gradient(180deg, #ffffff 0%, #f4fdf9 100%);
        }

        /* ── Typography & Shared Elements ── */
        .lp-kicker,
        .lp-eyebrow {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text-muted);
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 14px;
        }
        .lp-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #059669;
          flex-shrink: 0;
        }
        .lp-h1 {
          font-family: var(--font-display);
          font-size: clamp(36px, 4.6vw, 60px);
          font-weight: 800;
          line-height: 1.04;
          letter-spacing: -0.035em;
          color: #171513;
          margin-bottom: 20px;
        }
        .lp-h2 {
          font-family: var(--font-display);
          font-size: clamp(28px, 3.4vw, 44px);
          font-weight: 800;
          line-height: 1.08;
          letter-spacing: -0.03em;
          color: #171513;
        }
        .lp-lede {
          font-size: 17.5px;
          line-height: 1.72;
          color: var(--text-secondary);
          max-width: 58ch;
          margin-bottom: 30px;
        }
        .lp-body {
          font-size: 15.5px;
          line-height: 1.72;
          color: var(--text-secondary);
          max-width: 60ch;
        }
        .lp-mono {
          font-family: ui-monospace, "SF Mono", Menlo, monospace;
          font-size: 12.5px;
        }
        .lp-blue {
          color: var(--accent-primary);
          font-weight: 700;
        }
        .lp-muted {
          color: var(--text-muted);
        }

        /* ── Buttons ── */
        .lp-hero-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          align-items: center;
        }
        .lp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 13px 20px;
          border-radius: 11px;
          font-size: 14px;
          font-weight: 700;
          text-decoration: none;
          transition: background 0.16s ease, border-color 0.16s ease, transform 0.16s ease;
        }
        .lp-btn:active {
          transform: translateY(1px);
        }
        .lp-btn-ink {
          background: #171717;
          color: #ffffff;
        }
        .lp-btn-ink:hover {
          background: #292524;
        }
        .lp-btn-blue {
          background: var(--accent-primary);
          color: #ffffff;
        }
        .lp-btn-blue:hover {
          background: var(--accent-secondary);
        }
        .lp-btn-paper {
          background: #ffffff;
          color: var(--text-primary);
          border: 1px solid #dfd9d0;
        }
        .lp-btn-paper:hover {
          background: #faf8f5;
          border-color: #c8c0b4;
        }
        .lp-btn-light {
          background: #ffffff;
          color: #171717;
        }
        .lp-btn-light:hover {
          background: #f5f2ed;
        }
        .lp-btn-outline-dark {
          background: transparent;
          color: #f5f2ed;
          border: 1px solid rgba(255, 255, 255, 0.22);
        }
        .lp-btn-outline-dark:hover {
          background: rgba(255, 255, 255, 0.08);
          border-color: rgba(255, 255, 255, 0.4);
        }

        .lp-text-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 14px;
          font-weight: 700;
          color: var(--accent-primary);
          margin-top: 14px;
        }
        .lp-text-link:hover {
          text-decoration: underline;
        }
        .lp-text-muted {
          color: var(--text-secondary);
        }
        .lp-inline-links {
          display: flex;
          flex-wrap: wrap;
          gap: 20px;
          align-items: center;
        }

        /* ── Hero ── */
        .lp-hero {
          padding: 64px 0 84px;
          border-bottom: 1px solid var(--border);
        }
        .lp-hero-grid {
          display: grid;
          grid-template-columns: 1.08fr 0.92fr;
          gap: 52px;
          align-items: center;
        }
        @media (max-width: 980px) {
          .lp-hero {
            padding: 40px 0 60px;
          }
          .lp-hero-grid {
            grid-template-columns: 1fr;
            gap: 36px;
          }
        }

        .lp-ledger-strip {
          margin-top: 38px;
          padding-top: 24px;
          border-top: 1px solid #e4ded5;
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 20px;
        }
        @media (max-width: 600px) {
          .lp-ledger-strip {
            grid-template-columns: 1fr;
            gap: 14px;
          }
        }
        .lp-ledger-strip dt {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: #171513;
        }
        .lp-ledger-strip dd {
          font-size: 13px;
          line-height: 1.45;
          color: var(--text-muted);
          margin-top: 3px;
        }

        .lp-hero-media {
          position: relative;
        }
        .lp-photo-frame {
          background: #ffffff;
          border: 1px solid #e2dcd3;
          border-radius: 20px;
          padding: 10px;
          box-shadow: 0 20px 44px rgba(28, 25, 23, 0.08);
        }
        .lp-photo-frame img {
          width: 100%;
          height: auto;
          aspect-ratio: 4 / 3;
          object-fit: cover;
          border-radius: 13px;
        }
        .lp-photo-caption {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 10px 6px 4px;
          font-size: 12px;
          color: var(--text-muted);
          font-weight: 500;
        }

        .lp-receipt-card {
          margin-top: -42px;
          margin-left: 24px;
          margin-right: 24px;
          position: relative;
          z-index: 2;
          background: #ffffff;
          border: 1px solid #dfd9d0;
          border-radius: 16px;
          padding: 16px 18px;
          box-shadow: 0 14px 32px rgba(28, 25, 23, 0.09);
        }
        @media (max-width: 540px) {
          .lp-receipt-card {
            margin-left: 10px;
            margin-right: 10px;
            margin-top: 12px;
          }
        }
        .lp-receipt-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          padding-bottom: 10px;
          border-bottom: 1px solid var(--border);
          margin-bottom: 10px;
        }
        .lp-pill-green {
          background: #ecfdf5;
          color: #047857;
          border: 1px solid #a7f3d0;
          padding: 2px 9px;
          border-radius: 999px;
          font-size: 11px;
          letter-spacing: 0.03em;
        }
        .lp-receipt-rows {
          display: flex;
          flex-direction: column;
          gap: 7px;
          font-size: 13.5px;
        }
        .lp-receipt-rows > div {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          color: var(--text-secondary);
        }
        .lp-receipt-rows strong {
          font-family: ui-monospace, "SF Mono", Menlo, monospace;
          font-size: 13px;
          color: #171513;
        }

        /* ── Section Bands ── */
        .lp-band {
          padding: 84px 0;
          border-bottom: 1px solid var(--border);
        }
        .lp-band-white {
          background: #fbfaf8;
        }
        @media (max-width: 768px) {
          .lp-band {
            padding: 56px 0;
          }
        }

        .lp-sec-split {
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: 40px;
          align-items: end;
          margin-bottom: 40px;
        }
        @media (max-width: 860px) {
          .lp-sec-split {
            grid-template-columns: 1fr;
            gap: 16px;
          }
        }
        .lp-sec-head {
          max-width: 680px;
          margin-bottom: 44px;
        }
        .lp-sec-head .lp-h2 {
          margin-bottom: 14px;
        }

        /* ── Real Platform Grid ── */
        .lp-platform-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 14px;
        }
        @media (max-width: 1024px) {
          .lp-platform-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }
        @media (max-width: 560px) {
          .lp-platform-grid {
            grid-template-columns: 1fr;
          }
        }
        .lp-platform-card {
          display: flex;
          align-items: flex-start;
          gap: 13px;
          background: #ffffff;
          border: 1px solid var(--border);
          border-radius: 14px;
          padding: 16px;
          transition: border-color 0.16s ease, box-shadow 0.16s ease;
        }
        .lp-platform-card:hover {
          border-color: #cfc7bc;
          box-shadow: var(--shadow-sm);
        }
        .lp-platform-logo {
          width: 40px;
          height: 40px;
          border-radius: 9px;
          object-fit: cover;
          border: 1px solid #ece7e0;
          background: #ffffff;
          flex-shrink: 0;
        }
        .lp-platform-meta {
          flex: 1;
          min-width: 0;
        }
        .lp-platform-meta h3 {
          font-family: var(--font-display);
          font-size: 15.5px;
          font-weight: 700;
          color: #171513;
          margin-bottom: 3px;
        }
        .lp-platform-meta p {
          font-size: 12.5px;
          line-height: 1.45;
          color: var(--text-muted);
        }
        .lp-platform-arrow {
          color: var(--text-light);
          flex-shrink: 0;
          margin-top: 2px;
        }
        .lp-platform-card:hover .lp-platform-arrow {
          color: var(--accent-primary);
        }

        /* ── Two-Sided Story Cards ── */
        .lp-story-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
          margin-bottom: 32px;
        }
        @media (max-width: 900px) {
          .lp-story-grid {
            grid-template-columns: 1fr;
          }
        }
        .lp-story-card {
          background: #ffffff;
          border: 1px solid #e3ddd4;
          border-radius: 20px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        .lp-story-img img {
          width: 100%;
          height: 270px;
          object-fit: cover;
          border-bottom: 1px solid var(--border);
        }
        .lp-story-body {
          padding: 28px;
          display: flex;
          flex-direction: column;
          flex: 1;
        }
        .lp-tag {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          align-self: flex-start;
          font-size: 12px;
          font-weight: 700;
          color: #44403c;
          background: #f4f1ec;
          border: 1px solid #e5dfd6;
          padding: 4px 10px;
          border-radius: 999px;
          margin-bottom: 14px;
        }
        .lp-tag-blue {
          background: #eff6ff;
          color: #1d4ed8;
          border-color: #bfdbfe;
        }
        .lp-tag-green {
          background: #ecfdf5;
          color: #047857;
          border-color: #a7f3d0;
        }
        .lp-story-body h3 {
          font-family: var(--font-display);
          font-size: 22px;
          font-weight: 800;
          letter-spacing: -0.02em;
          margin-bottom: 10px;
        }
        .lp-story-body p {
          font-size: 14.5px;
          line-height: 1.7;
          color: var(--text-secondary);
          margin-bottom: 18px;
        }
        .lp-checks {
          list-style: none;
          display: flex;
          flex-direction: column;
          gap: 9px;
          margin-top: auto;
          padding-top: 14px;
          border-top: 1px solid var(--border);
        }
        .lp-checks li {
          display: flex;
          align-items: flex-start;
          gap: 9px;
          font-size: 13.5px;
          color: var(--text-primary);
          line-height: 1.5;
        }
        .lp-checks svg {
          color: #059669;
          flex-shrink: 0;
          margin-top: 3px;
        }

        /* ── Financial Split Table ── */
        .lp-table-card {
          background: #ffffff;
          border: 1px solid #e3ddd4;
          border-radius: 20px;
          overflow: hidden;
        }
        .lp-table-head {
          padding: 22px 26px;
          border-bottom: 1px solid var(--border);
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: baseline;
          gap: 12px;
        }
        .lp-table-head h3 {
          font-size: 19px;
          font-weight: 800;
        }
        .lp-table-head p {
          font-size: 13.5px;
          color: var(--text-secondary);
          margin-top: 2px;
        }
        .lp-mono-note {
          font-size: 12px;
          color: var(--text-muted);
          background: #f6f4f1;
          padding: 5px 10px;
          border-radius: 8px;
        }
        .lp-table-scroll {
          overflow-x: auto;
        }
        .lp-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 14px;
        }
        .lp-table th {
          text-align: left;
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
          background: #faf8f5;
          padding: 13px 22px;
          border-bottom: 1px solid var(--border);
        }
        .lp-table td {
          padding: 15px 22px;
          border-bottom: 1px solid #f2ede6;
          color: var(--text-secondary);
        }
        .lp-table tr:last-child td {
          border-bottom: none;
        }

        /* ── Academy Feature Card ── */
        .lp-academy-feature {
          background: #ffffff;
          border: 1px solid #dfd9d0;
          border-radius: 22px;
          padding: 34px;
          display: grid;
          grid-template-columns: 1.05fr 0.95fr;
          gap: 36px;
          align-items: center;
          margin-bottom: 22px;
        }
        @media (max-width: 940px) {
          .lp-academy-feature {
            grid-template-columns: 1fr;
            padding: 24px;
          }
        }
        .lp-badge-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-bottom: 12px;
        }
        .lp-badge-row .lp-tag {
          margin-bottom: 0;
        }
        .lp-academy-copy h3 {
          font-family: var(--font-display);
          font-size: clamp(22px, 2.5vw, 30px);
          font-weight: 800;
          letter-spacing: -0.025em;
          line-height: 1.15;
          margin-bottom: 12px;
        }
        .lp-academy-copy p {
          font-size: 15px;
          line-height: 1.7;
          color: var(--text-secondary);
          margin-bottom: 18px;
        }
        .lp-academy-price {
          display: flex;
          flex-wrap: wrap;
          align-items: baseline;
          gap: 10px;
          margin-bottom: 22px;
        }
        .lp-academy-price s {
          font-size: 16px;
          color: var(--text-light);
        }
        .lp-academy-price strong {
          font-family: var(--font-display);
          font-size: 30px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: #171513;
        }
        .lp-academy-price span {
          font-size: 13px;
          color: var(--text-muted);
        }

        .lp-academy-shots {
          display: grid;
          gap: 12px;
        }
        .lp-shot-main,
        .lp-shot-sub {
          background: #f7f5f1;
          border: 1px solid #e6e0d7;
          border-radius: 14px;
          padding: 8px;
        }
        .lp-shot-main img,
        .lp-shot-sub img {
          width: 100%;
          height: 165px;
          object-fit: cover;
          border-radius: 9px;
        }
        .lp-shot-main figcaption,
        .lp-shot-sub figcaption {
          font-size: 12px;
          color: var(--text-muted);
          padding: 6px 4px 2px;
          font-weight: 500;
        }

        /* ── 2 Grouped Self-Serve Panels ── */
        .lp-tool-groups {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 18px;
        }
        @media (max-width: 1024px) {
          .lp-tool-groups {
            grid-template-columns: 1fr;
          }
        }
        .lp-tool-group {
          background: #f4f1ec;
          border: 1px solid #e4ded5;
          border-radius: 22px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        .lp-tool-group-head {
          padding: 2px 4px;
        }
        .lp-tool-group-kicker {
          display: block;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 3px;
        }
        .lp-tool-group-head h3 {
          font-family: var(--font-display);
          font-size: 19px;
          font-weight: 800;
          letter-spacing: -0.02em;
          color: #171513;
        }
        .lp-tool-pair {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 12px;
          flex: 1;
        }
        @media (max-width: 560px) {
          .lp-tool-pair {
            grid-template-columns: 1fr;
          }
        }
        .lp-tool-card {
          background: #ffffff;
          border: 1px solid #e4ded5;
          border-radius: 16px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          transition: border-color 0.16s ease, transform 0.16s ease, box-shadow 0.16s ease;
        }
        .lp-tool-card:hover {
          border-color: #c5bdb0;
          transform: translateY(-2px);
          box-shadow: var(--shadow-md);
        }
        .lp-tool-icon {
          width: 38px;
          height: 38px;
          border-radius: 10px;
          background: #f4f1ec;
          border: 1px solid #e5dfd6;
          color: #1c1917;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 14px;
        }
        .lp-tool-card h4 {
          font-family: var(--font-display);
          font-size: 16.5px;
          font-weight: 800;
          margin-bottom: 8px;
          letter-spacing: -0.015em;
          color: #171513;
        }
        .lp-tool-card p {
          font-size: 13.5px;
          line-height: 1.62;
          color: var(--text-secondary);
          margin-bottom: 18px;
          flex: 1;
        }
        .lp-tool-cta {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 700;
          color: var(--accent-primary);
        }

        /* ── Dedicated RDP Section ── */
        .lp-rdp-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 48px;
          align-items: center;
        }
        @media (max-width: 940px) {
          .lp-rdp-grid {
            grid-template-columns: 1fr;
            gap: 28px;
          }
        }
        .lp-rdp-photo {
          background: #171717;
          border-radius: 20px;
          padding: 10px;
          color: #d6d3d1;
          box-shadow: 0 20px 44px rgba(23, 23, 23, 0.14);
        }
        .lp-rdp-photo img {
          width: 100%;
          height: 340px;
          object-fit: cover;
          border-radius: 13px;
        }
        .lp-rdp-caption {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
          padding: 11px 8px 4px;
          font-size: 12.5px;
        }
        .lp-rdp-caption span {
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }
        .lp-rdp-copy .lp-h2 {
          margin-bottom: 14px;
        }
        .lp-rdp-copy .lp-body {
          margin-bottom: 24px;
        }
        .lp-rdp-plans {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 10px;
          margin-bottom: 26px;
        }
        @media (max-width: 540px) {
          .lp-rdp-plans {
            grid-template-columns: 1fr;
          }
        }
        .lp-rdp-plan {
          background: #ffffff;
          border: 1px solid #e2dcd3;
          border-radius: 14px;
          padding: 15px;
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .lp-rdp-plan-featured {
          border-color: var(--accent-primary);
          box-shadow: 0 0 0 1px rgba(37, 99, 235, 0.14);
        }
        .lp-rdp-name {
          font-size: 11.5px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--text-muted);
        }
        .lp-rdp-plan-featured .lp-rdp-name {
          color: var(--accent-primary);
        }
        .lp-rdp-plan strong {
          font-family: var(--font-display);
          font-size: 26px;
          font-weight: 800;
          line-height: 1;
          color: #171513;
        }
        .lp-rdp-plan strong span {
          font-size: 13px;
          font-weight: 500;
          color: var(--text-muted);
        }

        /* ── Member Notes & FAQ ── */
        .lp-quotes-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 18px;
          margin-bottom: 64px;
        }
        @media (max-width: 900px) {
          .lp-quotes-grid {
            grid-template-columns: 1fr;
          }
        }
        .lp-quote-card {
          background: #ffffff;
          border: 1px solid #e4ded5;
          border-radius: 18px;
          padding: 26px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 22px;
        }
        .lp-quote-card blockquote {
          font-size: 15px;
          line-height: 1.72;
          color: #292524;
        }
        .lp-quote-card figcaption {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding-top: 16px;
          border-top: 1px solid var(--border);
        }
        .lp-quote-card figcaption strong {
          display: block;
          font-size: 14px;
          color: #171513;
        }
        .lp-quote-card figcaption span {
          font-size: 12.5px;
          color: var(--text-muted);
        }
        .lp-quote-tag {
          background: #f5f2ed;
          border: 1px solid #e4ded5;
          padding: 3px 10px;
          border-radius: 999px;
          font-weight: 600;
          font-size: 11.5px !important;
          color: #44403c !important;
          white-space: nowrap;
        }

        .lp-faq-wrap {
          display: grid;
          grid-template-columns: 0.78fr 1.22fr;
          gap: 44px;
          align-items: start;
          padding-top: 48px;
          border-top: 1px solid var(--border);
        }
        @media (max-width: 860px) {
          .lp-faq-wrap {
            grid-template-columns: 1fr;
            gap: 24px;
          }
        }
        .lp-faq-intro h3 {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: -0.025em;
          margin-bottom: 10px;
        }
        .lp-faq-intro p {
          font-size: 14.5px;
          line-height: 1.7;
          color: var(--text-secondary);
        }
        .lp-faq-intro a {
          color: var(--accent-primary);
          font-weight: 600;
          text-decoration: underline;
        }
        .lp-faq-list {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .lp-faq-item {
          background: #ffffff;
          border: 1px solid #e4ded5;
          border-radius: 14px;
          padding: 16px 20px;
        }
        .lp-faq-item summary {
          font-family: var(--font-display);
          font-size: 16px;
          font-weight: 700;
          color: #171513;
          cursor: pointer;
          list-style: none;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .lp-faq-item summary::-webkit-details-marker {
          display: none;
        }
        .lp-faq-item summary::after {
          content: "+";
          font-size: 19px;
          font-weight: 500;
          color: var(--text-muted);
          flex-shrink: 0;
        }
        .lp-faq-item[open] summary::after {
          content: "−";
        }
        .lp-faq-item p {
          margin-top: 10px;
          font-size: 14.5px;
          line-height: 1.7;
          color: var(--text-secondary);
        }

        /* ── Closing Panel ── */
        .lp-closing {
          background: #171615;
          color: #f5f3ef;
          border-radius: 24px;
          padding: 48px 44px;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 28px;
        }
        @media (max-width: 768px) {
          .lp-closing {
            padding: 34px 24px;
          }
        }
        .lp-closing-copy {
          max-width: 540px;
        }
        .lp-closing-kicker {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          font-size: 12px;
          font-weight: 600;
          color: #a8a29e;
          margin-bottom: 10px;
        }
        .lp-closing h2 {
          font-size: clamp(26px, 3vw, 36px);
          font-weight: 800;
          color: #ffffff;
          letter-spacing: -0.03em;
          margin-bottom: 8px;
        }
        .lp-closing p {
          font-size: 15px;
          line-height: 1.65;
          color: #d6d3d1;
        }
        .lp-closing-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
        }
      `}</style>
    </>
  );
}
