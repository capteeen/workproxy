import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { AI_TRAINING_COVER, DISPATCH_BIBLE_COVER } from "@/lib/academy/covers";
import styles from "./home.module.css";

const courses = [
  {
    label: "Freight dispatch",
    title: "The Dispatch Bible",
    description: "Price a load with empty miles included, negotiate with brokers, and track a shipment through delivery.",
    href: "/academy/dispatch",
    cover: DISPATCH_BIBLE_COVER,
  },
  {
    label: "AI evaluation",
    title: "AI Training Master Class",
    description: "Compare two AI answers, check claims against sources, and explain your rating. Practice with examples and quizzes.",
    href: "/academy",
    cover: AI_TRAINING_COVER,
  },
];

const tools = [
  { title: "CV Creator", description: "Tailor an existing CV to a job description and download it in Word or PDF.", href: "/cv" },
  { title: "Jobs", description: "Browse open roles and review the requirements before applying.", href: "/jobs" },
  { title: "Virtual numbers", description: "Browse available numbers by country.", href: "/numbers" },
  { title: "Proxies", description: "Compare proxy types and locations.", href: "/proxies" },
  { title: "Windows desktops", description: "Compare remote Windows plans and their specs.", href: "/rdp" },
];

export default function HomePage() {
  return (
    <>
      <Navbar />
      <main className={styles.main}>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>Work Proxy</p>
          <h1>Learn freight dispatch or AI evaluation.</h1>
          <p className={styles.lede}>
            Work through a freight booking or rate an AI answer. The first lesson of each course is free.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="#courses">Explore courses <ArrowDown size={16} aria-hidden /></Link>
            <Link className={styles.secondary} href="/cv">Tailor your CV <ArrowUpRight size={16} aria-hidden /></Link>
          </div>
        </header>

        <section className={styles.section} id="courses" aria-labelledby="courses-title">
          <div className={styles.sectionHeading}>
            <h2 id="courses-title">Courses</h2>
            <p>No account needed for the first lesson.</p>
          </div>
          <div className={styles.courses}>
            {courses.map((course) => (
              <article key={course.href} className={styles.course}>
                <Image {...course.cover} alt="" unoptimized className={styles.cover} />
                <div className={styles.courseBody}>
                  <p className={styles.eyebrow}>{course.label}</p>
                  <h3>{course.title}</h3>
                  <p>{course.description}</p>
                  <Link href={course.href} className={styles.courseLink}>
                    View {course.title} <ArrowRight size={16} aria-hidden />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.section} id="tools" aria-labelledby="tools-title">
          <div className={styles.sectionHeading}><h2 id="tools-title">Tools and job listings</h2></div>
          <ul className={styles.tools}>
            {tools.map((tool) => (
              <li key={tool.href}>
                <Link href={tool.href}>
                  <span><strong>{tool.title}</strong><span>{tool.description}</span></span>
                  <ArrowUpRight size={17} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className={styles.section} id="faq" aria-labelledby="faq-title">
          <div className={styles.sectionHeading}><h2 id="faq-title">Help</h2></div>
          <div className={styles.faq}>
            <details>
              <summary>Can I try a course without an account?</summary>
              <p>Yes. The first lesson and its quiz are free. Sign in to save your scores or buy a course.</p>
            </details>
            <details>
              <summary>Does a course come with a job?</summary>
              <p>No. The courses offer practice and an exam. Employers and platforms set their own hiring requirements.</p>
            </details>
            <details>
              <summary>How can I get help with my account or payment?</summary>
              <p>Use the Help button at the bottom of the page to contact Work Proxy on WhatsApp.</p>
            </details>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
