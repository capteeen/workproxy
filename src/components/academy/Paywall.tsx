import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import BuyProduct from "@/components/shop/BuyProduct";
import { PriceOffer } from "@/components/shop/PriceOffer";
import { Card } from "@/components/ui/Card";
import styles from "./academy.module.css";
import { COURSE_NAME, MASTERCLASS_PRODUCT_ID, TRAINER_HOME } from "@/lib/academy/course";
import { loadCatalogOffer } from "@/lib/shop/catalog-price";

export async function Paywall({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  const offer = await loadCatalogOffer(MASTERCLASS_PRODUCT_ID);
  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <div className={styles.narrow}>
          <Link href={TRAINER_HOME} className={styles.back}><ArrowLeft size={15} /> All classes</Link>
          <div className={styles.kicker}>
            <span className="badge badge-green">Module 1 free</span>
            <PriceOffer offer={offer} size="sm" />
          </div>
          <h1 className={styles.h1}>{title}</h1>
          <p className={styles.lede}>{detail}</p>
          <Card>
            <h2 className={styles.h2}>{COURSE_NAME}</h2>
            <p className={styles.sub}>Module 1 is free to preview. The rest of the classes, the quizzes, and the exam are discounted.</p>
            <PriceOffer offer={offer} />
            <BuyProduct productId={MASTERCLASS_PRODUCT_ID} returnPath={TRAINER_HOME} />
          </Card>
        </div>
      </div>
    </div>
  );
}
