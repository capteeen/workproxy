"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut } from "next-auth/react";
import {
  ArrowDownLeft, ArrowUpRight, CircleHelp, FileText, Gamepad2, Gift, Globe, GraduationCap, Hash, History,
  LogOut, Menu, Monitor, MoreHorizontal, Phone, Plus, Search, Server, Truck, UserRound, X,
} from "lucide-react";
import { formatMoney } from "@/lib/geo";
import type { WalletTxnView } from "@/lib/proxies/types";
import styles from "./account.module.css";

type NavItem = {
  href: string;
  label: string;
  icon: typeof Globe;
  match: (path: string) => boolean;
};

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Proxies & Numbers",
    items: [
      { href: "/proxies", label: "Buy Proxies", icon: Globe, match: (path) => path === "/proxies" || path.startsWith("/proxies/orders") },
      { href: "/proxies/mine", label: "My proxies", icon: Server, match: (path) => path.startsWith("/proxies/mine") },
      { href: "/numbers", label: "Virtual numbers", icon: Phone, match: (path) => path === "/numbers" },
      { href: "/numbers/mine", label: "My numbers", icon: Hash, match: (path) => path.startsWith("/numbers/mine") },
      { href: "/rdp", label: "RDP servers", icon: Monitor, match: (path) => path.startsWith("/rdp") },
    ],
  },
  {
    title: "CV & Onboarding",
    items: [
      { href: "/cv", label: "Tailor your CV", icon: FileText, match: (path) => path === "/cv" || path.startsWith("/cv/") },
      { href: "/services", label: "Onboarding", icon: Gift, match: (path) => path.startsWith("/services") },
      { href: "/academy", label: "AI Training Master Class", icon: GraduationCap, match: (path) => path === "/academy" || (path.startsWith("/academy/") && !path.startsWith("/academy/dispatch")) },
      { href: "/academy/dispatch", label: "The Dispatch Bible", icon: Truck, match: (path) => path.startsWith("/academy/dispatch") },
    ],
  },
  {
    title: "Wallet",
    items: [
      { href: "/dashboard/wallet", label: "Fund Wallet", icon: Plus, match: (path) => path.startsWith("/dashboard/wallet") && !path.includes("history") },
      { href: "/dashboard/wallet/history", label: "Transaction History", icon: History, match: (path) => path.includes("/dashboard/wallet/history") },
    ],
  },
];

const SEARCHABLE = [
  ...NAV_GROUPS.flatMap((group) => group.items),
  { href: "/profile", label: "Profile", icon: UserRound, match: () => false },
  { href: "/#faq", label: "Help Center", icon: CircleHelp, match: () => false },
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

function ShellSearch() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const needle = query.trim().toLowerCase();
  const results = needle ? SEARCHABLE.filter((item) => item.label.toLowerCase().includes(needle)).slice(0, 6) : [];

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setQuery("");
    inputRef.current?.blur();
    router.push(href);
  };

  return (
    <div className={styles.shellSearch}>
      <Search size={15} />
      <input
        ref={inputRef}
        value={query}
        placeholder="Search anything..."
        aria-label="Search pages"
        onChange={(event) => setQuery(event.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 120)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && results[0]) go(results[0].href);
          if (event.key === "Escape") inputRef.current?.blur();
        }}
      />
      <kbd>⌘K</kbd>
      {focused && results.length > 0 && (
        <div className={styles.searchResults}>
          {results.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.href} type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => go(item.href)}>
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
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
  const profileActive = path === "/profile" || path.startsWith("/profile/");
  const initial = (user?.name || user?.email || "A").charAt(0).toUpperCase();
  const close = () => setOpen(false);

  return (
    <div className={styles.shell}>
      <aside className={`${styles.side} ${open ? styles.sideOpen : ""}`}>
        <div className={styles.sideHead}>
          <Link href="/proxies" className={styles.brand} onClick={close}>
            <img src="/logo.jpg" alt="" />
            <strong>Work <span>Proxy</span></strong>
          </Link>
          <button type="button" className={styles.sideClose} aria-label="Close menu" onClick={close}><X size={18} /></button>
        </div>

        <nav className={styles.nav}>
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className={styles.group}>
              <p>{group.title}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.match(path);
                return (
                  <Link key={item.href} href={item.href} className={`${styles.link} ${active ? styles.active : ""}`} onClick={close}>
                    <Icon size={17} /> <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
          <div className={styles.group}>
            <p>More</p>
            <Link href={user ? "/profile" : "/auth/login?next=/profile"} className={`${styles.link} ${profileActive ? styles.active : ""}`} onClick={close}>
              <UserRound size={17} /> <span>Profile</span>
            </Link>
            <Link href="/#faq" className={styles.link} onClick={close}>
              <CircleHelp size={17} /> <span>Help Center</span>
            </Link>
            <div className={styles.soon}><Gamepad2 size={17} /> <span>Invite &amp; Earn</span> <em>Soon</em></div>
          </div>
        </nav>

        <div className={styles.accountBlock}>
          <Link href={user ? "/profile" : "/auth/login"} className={`${styles.account} ${profileActive ? styles.accountOn : ""}`} onClick={close}>
            <span className={styles.avatar}>{user ? initial : <UserRound size={16} />}</span>
            <span className={styles.accountText}>
              <b>{user ? (user.name || "Profile") : "Sign in"}</b>
              <small>{user ? user.email : "Open your account"}</small>
            </span>
          </Link>
          {user && (
            <button type="button" className={styles.signOut} onClick={() => signOut({ callbackUrl: "/auth/login" })}>
              <LogOut size={15} /> Sign out
            </button>
          )}
        </div>
      </aside>
      {open && <button className={styles.backdrop} aria-label="Close menu" onClick={close} />}

      <div className={styles.workspace}>
        <header className={styles.topbar}>
          <button type="button" className={styles.menuBtn} aria-label="Open menu" onClick={() => setOpen(true)}><Menu size={18} /></button>
          <ShellSearch />
          <div className={styles.topActions}>
            <Link href="/dashboard/wallet" className={styles.chip}>
              {wallet ? money(wallet.balance, wallet.currency) : "Wallet"}
            </Link>
            <Link href="/#faq" className={styles.iconBtn} aria-label="Help center"><CircleHelp size={17} /></Link>
            <Link href={user ? "/profile" : "/auth/login"} className={styles.topAvatar} aria-label="Profile">
              {user ? initial : <UserRound size={15} />}
            </Link>
          </div>
        </header>

        <div className={`${styles.body} ${showRail ? styles.bodyRail : ""}`}>
          <main className={styles.main}>{children}</main>
          {showRail && (
            <aside className={styles.rail}>
              <section className={styles.balance}>
                <div className={styles.kicker}>Wallet balance</div>
                <div className={styles.amount}>{wallet ? money(wallet.balance, wallet.currency) : "—"}</div>
                <div className={styles.balanceActions}>
                  <Link href="/dashboard/wallet" className={styles.orange}><Plus size={15} /> Top up</Link>
                  <Link href="/dashboard/wallet/history" className={styles.dark}>History</Link>
                </div>
              </section>

              <section className={styles.panel}>
                <div className={styles.panelHead}>
                  <h2>Recent transactions</h2>
                  <Link href="/dashboard/wallet/history" aria-label="See all transactions"><MoreHorizontal size={18} /></Link>
                </div>
                {transactions.length === 0 && <p className={styles.empty}>No transactions yet.</p>}
                {transactions.slice(0, 4).map((txn) => {
                  const credit = txn.direction === "CREDIT";
                  return (
                    <div key={txn.id} className={styles.txn}>
                      <span className={`${styles.bubble} ${credit ? styles.bubbleIn : ""}`}>
                        {credit ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}
                      </span>
                      <span className={styles.txnText}>
                        <b>{txn.description}</b>
                        <small>{when(txn.createdAt)}</small>
                      </span>
                      <span className={credit ? styles.plus : styles.minus}>
                        {credit ? "+" : "−"}{money(txn.amount, txn.currency)}
                        <span>{statusLabel(txn)}</span>
                      </span>
                    </div>
                  );
                })}
                {transactions.length > 0 && (
                  <Link href="/dashboard/wallet/history" className={styles.seeAll}>See all transactions</Link>
                )}
              </section>

              <section className={`${styles.panel} ${styles.invite}`}>
                <span className={styles.inviteIcon}><Gift size={17} /></span>
                <div>
                  <b>Invite friends</b>
                  <p>Coming soon. Referrals will share this same account wallet.</p>
                </div>
              </section>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
