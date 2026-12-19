import Link from "next/link";
import Image from "next/image";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="footer-logo">
              <Image src="/logo.jpg" alt="" width={28} height={28} unoptimized style={{ borderRadius: 6, objectFit: "cover" }} />
              <span className="logo-txt" style={{ color: "var(--text-primary)" }}>Work Proxy</span>
            </div>
            <p className="footer-tagline">
              Courses in freight dispatch and AI evaluation, a CV creator, and job listings.
            </p>
          </div>

          <div className="footer-col">
            <h4>Courses</h4>
            <Link href="/academy/dispatch">The Dispatch Bible</Link>
            <Link href="/academy">AI Training Master Class</Link>
            <Link href="/academy/credits">Course credits</Link>
          </div>

          <div className="footer-col">
            <h4>Tools</h4>
            <Link href="/cv">CV Creator</Link>
            <Link href="/proxies">Proxies</Link>
            <Link href="/numbers">Virtual numbers</Link>
            <Link href="/rdp">Windows desktops</Link>
          </div>

          <div className="footer-col">
            <h4>More</h4>
            <Link href="/jobs">Jobs</Link>
            <Link href="/blog">Blog</Link>
            <Link href="/auth/login">Sign in</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="text-muted text-sm">© 2026 Work Proxy. All rights reserved.</p>
          <p className="text-muted text-xs" style={{ marginTop: 4 }}>Work Proxy is independent of the companies and platforms mentioned on this site.</p>
        </div>
      </div>

      <style>{`
        .footer {
          background: var(--bg-secondary);
          border-top: 1px solid var(--border);
          padding: 64px 0 32px;
          margin-top: 40px;
          position: relative;
        }
        .footer-grid {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 48px;
          margin-bottom: 48px;
        }
        @media (max-width: 900px) {
          .footer-grid { grid-template-columns: 1fr 1fr; }
          .footer-brand { grid-column: 1 / -1; }
        }
        @media (max-width: 480px) {
          .footer-grid { grid-template-columns: 1fr; }
        }
        .footer-logo {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 20px;
          margin-bottom: 16px;
        }
        .logo-txt {
          font-family: var(--font-display);
          font-weight: 700;
          font-size: 20px;
        }
        .footer-tagline {
          font-size: 14px;
          color: var(--text-secondary);
          line-height: 1.8;
          max-width: 300px;
          margin-bottom: 16px;
        }
        .footer-meta { display: flex; align-items: center; gap: 10px; }
        .footer-col {
          display: flex;
          flex-direction: column;
          gap: 10px;
        }
        .footer-col h4 {
          font-family: var(--font-display);
          font-size: 13px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--text-muted);
          margin-bottom: 4px;
          font-weight: 600;
        }
        .footer-col a {
          font-size: 14px;
          color: var(--text-secondary);
          transition: color var(--transition);
        }
        .footer-col a:hover { color: var(--accent-primary); }

        .footer-bottom {
          border-top: 1px solid var(--border);
          padding-top: 24px;
        }
      `}</style>
    </footer>
  );
}
