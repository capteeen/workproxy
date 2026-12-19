'use client';

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useSession } from "next-auth/react";

const publicLinks = [
  { href: "/academy/dispatch", label: "Dispatch Bible" },
  { href: "/academy", label: "AI Training" },
  { href: "/cv", label: "CV Creator" },
  { href: "/jobs", label: "Jobs" },
  { href: "/#tools", label: "Tools" },
  { href: "/blog", label: "Blog" },
];

export default function Navbar() {
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = (session?.user as { role?: string } | undefined)?.role === "admin";
  const initial = session?.user?.name?.charAt(0).toUpperCase() || session?.user?.email?.charAt(0).toUpperCase() || 'U';

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-inner">
          <Link href={status === "authenticated" ? "/proxies" : "/"} className="navbar-logo">
            <Image src="/logo.jpg" alt="" width={32} height={32} unoptimized style={{ borderRadius: 6, objectFit: "cover" }} />
            <span className="logo-text">Work <span className="logo-accent">Proxy</span></span>
          </Link>

          <div className="navbar-links">
            {publicLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="nav-link">{label}</Link>
            ))}
          </div>

          <div className="navbar-actions">
            {status === 'authenticated' ? (
              <Link href={isAdmin ? '/admin' : '/proxies'} className="avatar-link">
                <div className="avatar avatar-sm" style={isAdmin ? { background: "linear-gradient(135deg, #f59e0b, #f43f5e)" } : {}}>{initial}</div>
                <span className="nav-link" style={{ fontWeight: 600 }}>
                  {isAdmin ? 'Admin Panel' : 'My Dashboard'}
                </span>
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="btn btn-ghost btn-sm">Sign In</Link>
                <Link href="/auth/register" className="btn btn-primary btn-sm">Create account</Link>
              </>
            )}
          </div>

          <button
            className="mobile-menu-btn"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            aria-controls={mobileOpen ? "public-mobile-menu" : undefined}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span /><span /><span />
          </button>
        </div>

        {mobileOpen && (
          <div id="public-mobile-menu" className="mobile-menu">
            {publicLinks.map(({ href, label }) => (
              <Link key={href} href={href} className="mobile-link" onClick={() => setMobileOpen(false)}>
                {label}
              </Link>
            ))}

            {status === 'authenticated' ? (
              <Link href={isAdmin ? '/admin' : '/proxies'} className="mobile-link" onClick={() => setMobileOpen(false)}>
                {isAdmin ? 'Go to Admin Panel' : 'Go to Dashboard'} ({session.user?.name})
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="mobile-link" onClick={() => setMobileOpen(false)}>Sign In</Link>
                <Link href="/auth/register" className="btn btn-primary btn-sm w-full" style={{ justifyContent: "center", marginTop: 8 }}>Create account</Link>
              </>
            )}
          </div>
        )}
      </div>

      <style>{`
        .navbar {
          position: sticky;
          top: 0;
          z-index: 100;
          border-bottom: 1px solid var(--border);
          background: color-mix(in srgb, var(--bg-secondary) 92%, transparent);
          backdrop-filter: blur(20px) saturate(140%);
          -webkit-backdrop-filter: blur(20px) saturate(140%);
          box-shadow: 0 4px 16px rgba(0,0,0,0.02);
        }
        .navbar-inner {
          display: flex;
          align-items: center;
          height: 68px;
          gap: 14px;
        }
        .navbar-logo {
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          flex-shrink: 0;
        }
        .logo-icon { font-size: 22px; }
        .logo-text {
          font-family: var(--font-display);
          font-size: 20px;
          font-weight: 800;
          letter-spacing: -0.03em;
          color: var(--text-primary);
        }
        .logo-accent { color: var(--accent-primary); }
        .navbar-links {
          display: flex;
          align-items: center;
          gap: 2px;
          margin-left: 6px;
          flex: 1;
          min-width: 0;
        }
        .nav-link {
          padding: 6px 10px;
          border-radius: var(--radius-full);
          font-size: 12.5px;
          font-weight: 500;
          color: var(--text-secondary);
          transition: all var(--transition);
          white-space: nowrap;
        }
        .nav-link:hover { color: var(--text-primary); text-decoration: underline; }
        .avatar-link {
          display: flex;
          align-items: center;
          gap: 8px;
          text-decoration: none;
          padding: 4px 8px;
          border-radius: var(--radius-full);
          transition: all var(--transition);
        }
        .avatar-link:hover {
          background: rgba(0,0,0,0.03);
        }
        .navbar-actions {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-left: auto;
        }
        .mobile-menu-btn {
          display: none;
          flex-direction: column;
          gap: 5px;
          background: rgba(255,255,255,0.05);
          border: 1px solid var(--border-glass);
          border-radius: var(--radius-md);
          padding: 8px;
          cursor: pointer;
          margin-left: auto;
        }
        .mobile-menu-btn span {
          display: block;
          width: 20px;
          height: 1.5px;
          background: var(--text-secondary);
          border-radius: 2px;
          transition: all var(--transition);
        }
        .mobile-menu {
          padding: 16px 0 20px;
          border-top: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 6px;
          background: rgba(255,255,255,0.95);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
        }
        .mobile-link {
          display: block;
          padding: 11px 4px;
          font-size: 15px;
          font-weight: 500;
          color: var(--text-secondary);
          border-bottom: 1px solid var(--border);
          transition: color var(--transition);
        }
        .mobile-link:hover { color: var(--accent-primary); }
        @media (max-width: 960px) {
          .navbar-links, .navbar-actions { display: none; }
          .mobile-menu-btn { display: flex; }
        }
      `}</style>
    </nav>
  );
}
