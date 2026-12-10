import Link from "next/link";

export default function ShopCancelledPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f6f4f1", padding: 24 }}>
      <section style={{ background: "white", borderRadius: 24, padding: 32, maxWidth: 460 }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 36 }}>Payment cancelled</h1>
        <p style={{ color: "#78716c", margin: "8px 0 18px" }}>Nothing was purchased. You can try again from the product page.</p>
        <Link href="/academy" style={{ background: "#2563eb", color: "white", borderRadius: 12, padding: "12px 16px", fontWeight: 700 }}>Back</Link>
      </section>
    </main>
  );
}
