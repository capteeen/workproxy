import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BuyProduct from "@/components/shop/BuyProduct";
import styles from "./academy.module.css";
import { COURSE_NAME, COURSE_PRICE_LABEL, MASTERCLASS_PRODUCT_ID, TRAINER_HOME } from "@/lib/academy/course";

export function Paywall({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.kicker}>
            <span className="badge badge-amber">{COURSE_PRICE_LABEL}</span>
          </div>
          <h1 className={styles.h1}>{title}</h1>
          <p className={styles.lede}>{detail}</p>
          <div className={styles.card}>
            <h2 className={styles.h2}>{COURSE_NAME}</h2>
            <p className={styles.sub}>Module 1 is free to preview. The rest of the classes, the quizzes, and the exam are {COURSE_PRICE_LABEL}.</p>
            <p className={styles.h2}>{COURSE_PRICE_LABEL}</p>
            <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={TRAINER_HOME} />
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
