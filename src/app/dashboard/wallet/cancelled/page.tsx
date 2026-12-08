import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/access";

export const dynamic = "force-dynamic";

export default async function WalletCancelledPage() {
  const user = await currentUser();
  if (!user) redirect("/auth/login");
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f4f1", padding: 24 }}>
      <section style={{ background: "white", borderRadius: 24, padding: 32, maxWidth: 460 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 36 }}>Top-up cancelled</h1>
        <p style={{ color: "#78716c", margin: "8px 0 18px" }}>No money was added. You can try another amount.</p>
        <Link href="/dashboard/wallet" style={{ background: "#ff4f12", color: "white", borderRadius: 12, padding: "12px 16px", fontWeight: 700 }}>Back to Fund Wallet</Link>
      </section>
    </main>
  );
}
