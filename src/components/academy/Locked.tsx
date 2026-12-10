import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import styles from "./academy.module.css";

export function Locked({ title }: { title: string }) {
  return (
    <div className={styles.page}>
      <Navbar />
      <div className={`${styles.wrap} ${styles.locked}`}>
        <h1 className={styles.h1}>{title}</h1>
        <p className={styles.lede}>This class is not open on the free course.</p>
        <div className={styles.actions}>
          <Link href="/academy/ai-trainer" className="btn btn-primary">Back to classes</Link>
          <Link href="/academy" className="btn btn-outline">Academy home</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
