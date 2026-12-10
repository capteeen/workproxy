import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Markdown } from "@/components/academy/Markdown";
import styles from "@/components/academy/academy.module.css";
import { COURSE_NAME, TRAINER_HOME, course } from "@/lib/academy/course";

export const metadata: Metadata = {
  title: `${COURSE_NAME} credits`,
  description: `Sources, credits, and licences for the images and examples in the ${COURSE_NAME}.`,
  openGraph: {
    title: `${COURSE_NAME} credits`,
    description: `Sources, credits, and licences for the images and examples in the ${COURSE_NAME}.`,
  },
};

export default function CreditsPage() {
  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.kicker}>
            <span className="badge badge-blue">Credits</span>
          </div>
          <h1 className={styles.h1}>{COURSE_NAME}</h1>
          <p className={styles.sub}>Sources and licences</p>
          <p className={styles.lede}>
            {course.license} Captions under each image name the picture. This page lists where those images came from and which licence covers them.
          </p>
          {course.appendix.map((section) => (
            <section key={section.title} className={styles.section}>
              <h2 className={styles.h2}>{section.title}</h2>
              <Markdown source={section.markdown} />
            </section>
          ))}
        </div>
      </div>
      <Footer />
    </div>
  );
}
