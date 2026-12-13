"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { signOut } from "next-auth/react";
import {
  CircleHelp, FileText, Gamepad2, Gift, Globe, GraduationCap, Hash, History, LogOut, Menu, Monitor,
  Phone, Plus, Server, UserRound, Wallet,
} from "lucide-react";
import { formatMoney } from "@/lib/geo";
import type { WalletTxnView } from "@/lib/proxies/types";
import styles from "./account.module.css";

const NAV_GROUPS = [
  {
    title: "PROXIES & NUMBERS",
    items: [
      { href: "/proxies", label: "Buy Proxies", icon: Globe, match: (path: string) => path === "/proxies" || path.startsWith("/proxies/orders") },
      { href: "/proxies/mine", label: "My proxies", icon: Server, match: (path: string) => path.startsWith("/proxies/mine") },
      { href: "/numbers", label: "Virtual numbers", icon: Phone, match: (path: string) => path === "/numbers" },
      { href: "/numbers/mine", label: "My numbers", icon: Hash, match: (path: string) => path.startsWith("/numbers/mine") },
      { href: "/rdp", label: "RDP servers", icon: Monitor, match: (path: string) => path.startsWith("/rdp") },
    ],
  },
  {
    title: "CV & ONBOARDING",
    items: [
      { href: "/cv", label: "Tailor your CV", icon: FileText, match: (path: string) => path === "/cv" || path.startsWith("/cv/") },
      { href: "/services", label: "Onboarding", icon: Gift, match: (path: string) => path.startsWith("/services") },
      { href: "/academy", label: "AI Training Master Class", icon: GraduationCap, match: (path: string) => path.startsWith("/academy") },
    ],
  },
];

function money(amount: string, currency: string) {
  return formatMoney(amount, currency);
}

function when(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function statusLabel(txn: WalletTxnView) {
  if (txn.status === "PENDING") return "Pending";
  if (txn.status === "HELD" || txn.status === "FAILED") return "Failed";
  if (txn.status === "EXPIRED") return "Expired";
  if (txn.kind === "REFUND") return "Refunded";
  if (txn.kind === "DEPOSIT") return "Added";
  return "Paid";
}

export default function AccountShell({
  user,
  wallet,
  transactions,
  showRail = false,
  children,
}: {
  user: { name: string | null; email: string } | null;
  wallet: { balance: string; currency: string } | null;
  transactions: WalletTxnView[];
  showRail?: boolean;
  children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const fundActive = path.startsWith("/dashboard/wallet") && !path.includes("history");
  const historyActive = path.includes("/dashboard/wallet/history");
  const profileActive = path === "/profile" || path.startsWith("/profile/");
  const initial = (user?.name || user?.email || "A").charAt(0).toUpperCase();

  const side = (
    <aside className={`${styles.side} ${open ? styles.sideOpen : ""}`}>
      <Link href="/proxies" className={styles.brand} onClick={() => setOpen(false)}>
        <img src="/logo.jpg" alt="" />
        <strong>Work <span>Proxy</span></strong>
      </Link>
      {NAV_GROUPS.map((group) => (
        <div key={group.title} className={styles.group}>
          <p>{group.title}</p>
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = item.match(path);
            return (
              <Link key={item.href} href={item.href} className={`${styles.link} ${active ? styles.active : ""}`} onClick={() => setOpen(false)}>
                <Icon size={18} /> {item.label}
              </Link>
            );
          })}
        </div>
      ))}
      <div className={styles.group}>
        <p>WALLET</p>
        <Link href="/dashboard/wallet" className={`${styles.link} ${fundActive ? styles.active : ""}`} onClick={() => setOpen(false)}>
          <Plus size={18} /> Fund Wallet
        </Link>
        <Link href="/dashboard/wallet/history" className={`${styles.link} ${historyActive ? styles.active : ""}`} onClick={() => setOpen(false)}>
          <History size={18} /> Transaction History
        </Link>
      </div>
      <div className={styles.group}>
        <p>MORE</p>
        <Link href={user ? "/profile" : "/auth/login?next=/profile"} className={`${styles.link} ${profileActive ? styles.active : ""}`} onClick={() => setOpen(false)}>
          <UserRound size={18} /> Profile
        </Link>
        <Link href="/#faq" className={styles.link} onClick={() => setOpen(false)}>
          <CircleHelp size={18} /> Help Center
        </Link>
        <div className={styles.soon}><Gamepad2 size={18} /> Invite & Earn <em>Soon</em></div>
      </div>
      <div className={styles.accountBlock}>
        <Link href={user ? "/profile" : "/auth/login"} className={`${styles.account} ${profileActive ? styles.accountOn : ""}`} onClick={() => setOpen(false)}>
          <span className={styles.avatar}>{user ? initial : <UserRound size={16} />}</span>
          <span>
            <b>{user ? (user.name || "Profile") : "Sign in"}</b>
            <small>{user ? "Profile and sign out" : "Open your Work Proxy account"}</small>
          </span>
        </Link>
        {user && (
          <button type="button" className={styles.signOut} onClick={() => signOut({ callbackUrl: "/auth/login" })}>
            <LogOut size={16} /> Sign out
          </button>
        )}
      </div>
    </aside>
  );

  return (
    <div className={`${styles.shell} ${showRail ? "" : styles.shellNoRail}`}>
      {side}
      {open && <button className={styles.backdrop} aria-label="Close menu" onClick={() => setOpen(false)} />}
      <div>
        <div className={styles.mobileBar}>
          <button className={styles.menuBtn} aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <Link href="/proxies" className={styles.brand} style={{ padding: 0 }}><strong>Work <span>Proxy</span></strong></Link>
          <Link href="/dashboard/wallet" className={styles.chip}>
            {wallet ? money(wallet.balance, wallet.currency) : "Wallet"}
          </Link>
        </div>
        <div className={styles.main}>{children}</div>
      </div>
      {showRail && (
        <aside className={styles.rail}>
          <section className={styles.balance}>
            <div className={styles.kicker}>WALLET BALANCE</div>
            <div className={styles.amount}>{wallet ? money(wallet.balance, wallet.currency) : "—"}</div>
            <div className={styles.balanceActions}>
              <Link href="/dashboard/wallet" className={styles.orange}><Plus size={16} /> Top up wallet</Link>
              <Link href="/dashboard/wallet/history" className={styles.dark}>History</Link>
            </div>
          </section>
          <section className={styles.panel}>
            <div className={styles.panelHead}>
              <h2>Recent transactions</h2>
              <Link href="/dashboard/wallet/history">See all</Link>
            </div>
            {transactions.length === 0 && <p style={{ color: "#8a8178", fontSize: 14 }}>No transactions yet.</p>}
            {transactions.slice(0, 4).map((txn) => (
              <div key={txn.id} className={styles.txn}>
                <span className={styles.bubble}><Wallet size={16} color="#7c3aed" /></span>
                <span>
                  <b>{txn.description}</b>
                  <small>{when(txn.createdAt)}</small>
                </span>
                <span className={txn.direction === "CREDIT" ? styles.plus : styles.minus}>
                  {txn.direction === "CREDIT" ? "+" : "−"}{money(txn.amount, txn.currency)}
                  <span>{statusLabel(txn)}</span>
                </span>
              </div>
            ))}
          </section>
          <section className={styles.panel}>
            <div className={styles.invite}>
              <Gift size={18} />
              <div>
                <b>Invite friends</b>
                <p>Coming soon. Referrals will share this same account wallet.</p>
              </div>
            </div>
          </section>
        </aside>
      )}
    </div>
  );
}
