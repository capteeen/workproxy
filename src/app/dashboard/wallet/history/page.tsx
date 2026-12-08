import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";
import AccountShell from "@/components/account/AccountShell";
import { shellData } from "@/lib/shell-data";
import { formatMoney } from "@/lib/geo";
import styles from "@/components/account/account.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Transaction history" };

function label(status: string, kind: string) {
  if (status === "PENDING") return "Pending";
  if (status === "FAILED" || status === "HELD") return "Failed";
  if (status === "EXPIRED") return "Expired";
  if (kind === "REFUND") return "Refunded";
  if (kind === "DEPOSIT") return "Added";
  return "Paid";
}

export default async function WalletHistoryPage() {
  const data = await shellData();
  if (!data.user) redirect("/auth/login");
  return (
    <AccountShell user={data.user} wallet={data.wallet} transactions={data.transactions} showRail>
      <div id="txn-history">
        <div className={styles.eyebrow}>WALLET</div>
        <h1 className={styles.hey}>Transaction history</h1>
        <p className={styles.sub}>Deposits and purchases on your Work Proxy account.</p>
        <section className={styles.panel}>
          {data.transactions.length === 0 && <p style={{ color: "#8a8178" }}>No transactions yet. Fund the wallet to see them here.</p>}
          {data.transactions.map((txn) => (
            <div key={txn.id} className={styles.txn}>
              <span className={styles.bubble}><Wallet size={16} color="#7c3aed" /></span>
              <span>
                <b>{txn.description}</b>
                <small>{new Date(txn.createdAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}{txn.testMode ? " · Test" : ""}</small>
              </span>
              <span className={txn.direction === "CREDIT" ? styles.plus : styles.minus}>
                {txn.direction === "CREDIT" ? "+" : "−"}{formatMoney(txn.amount, txn.currency)}
                <span>{label(txn.status, txn.kind)}</span>
              </span>
            </div>
          ))}
        </section>
      </div>
    </AccountShell>
  );
}
