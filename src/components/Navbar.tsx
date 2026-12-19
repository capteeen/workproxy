'use client';

import Link from "next/link";
import { useState } from "react";
import { Link as LinkIcon } from "lucide-react";
import { useSession } from "next-auth/react";

export default function Navbar() {
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initial = session?.user?.name?.charAt(0).toUpperCase() || session?.user?.email?.charAt(0).toUpperCase() || 'U';

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar-inner">
          <Link href={status === "authenticated" ? "/proxies" : "/"} className="navbar-logo">
            <img src="/logo.jpg" alt="Work Proxy Logo" style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover' }} />
            <span className="logo-text">Work <span className="logo-accent">Proxy</span></span>
          </Link>

          <div className="navbar-links">
            <Link href="/rdp" className="nav-link">RDP</Link>
            <Link href="/services" className="nav-link">Services</Link>
            <Link href="/agents" className="nav-link">Agents</Link>
            <Link href="/platforms" className="nav-link">Platforms</Link>
            <Link href="/jobs" className="nav-link">Jobs</Link>
            <Link href="/academy" className="nav-link">Academy</Link>
            <Link href="/academy/dispatch" className="nav-link nav-link-dispatch">
              <span className="nav-new-dot" aria-hidden /> Dispatch Bible
            </Link>
            <Link href="/blog" className="nav-link">Blog</Link>
          </div>

          <div className="navbar-actions">
            {status === 'authenticated' ? (
              <Link href={(session.user as any)?.role === 'admin' ? '/admin' : '/proxies'} className="avatar-link">
                <div className="avatar avatar-sm" style={(session.user as any)?.role === 'admin' ? { background: "linear-gradient(135deg, #f59e0b, #f43f5e)" } : {}}>{initial}</div>
                <span className="nav-link" style={{ fontWeight: 600 }}>
                  {(session.user as any)?.role === 'admin' ? 'Admin Panel' : 'My Dashboard'}
                </span>
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="btn btn-ghost btn-sm">Sign In</Link>
                <Link href="/auth/register?role=owner" className="btn btn-primary btn-sm">List Account</Link>
              </>
            )}
          </div>

          <button
            className="mobile-menu-btn"
            aria-label="Open menu"
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            <span /><span /><span />
          </button>
        </div>

        {mobileOpen && (
          <div className="mobile-menu">
            <Link href="/rdp" className="mobile-link" onClick={() => setMobileOpen(false)}>RDP Servers</Link>
            <Link href="/services" className="mobile-link" onClick={() => setMobileOpen(false)}>Onboarding Services</Link>
            <Link href="/agents" className="mobile-link" onClick={() => setMobileOpen(false)}>Become an Agent</Link>
            <Link href="/platforms" className="mobile-link" onClick={() => setMobileOpen(false)}>Platforms</Link>
            <Link href="/jobs" className="mobile-link" onClick={() => setMobileOpen(false)}>Jobs</Link>
            <Link href="/academy" className="mobile-link" onClick={() => setMobileOpen(false)}>Academy</Link>
            <Link href="/academy/dispatch" className="mobile-link mobile-link-dispatch" onClick={() => setMobileOpen(false)}>
              The Dispatch Bible (New · ₦30k)
            </Link>
            <Link href="/blog" className="mobile-link" onClick={() => setMobileOpen(false)}>Blog</Link>

            {status === 'authenticated' ? (
              <Link href={(session.user as any)?.role === 'admin' ? '/admin' : '/proxies'} className="mobile-link" onClick={() => setMobileOpen(false)}>
                {(session.user as any)?.role === 'admin' ? 'Go to Admin Panel' : 'Go to Dashboard'} ({session.user?.name})
              </Link>
            ) : (
              <>
                <Link href="/auth/login" className="mobile-link" onClick={() => setMobileOpen(false)}>Sign In</Link>
                <Link href="/auth/register?role=owner" className="btn btn-primary btn-sm w-full" style={{ justifyContent: "center", marginTop: 8 }}>List Account</Link>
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
          background: rgba(0,0,0,0.02);
          border: 1px solid var(--border);
          border-radius: var(--radius-full);
          padding: 4px;
        }
        .nav-link {
          padding: 6px 10px;
          border-radius: var(--radius-full);
          font-size: 12.5px;
          font-weight: 500;
          color: var(--text-muted);
          transition: all var(--transition);
          white-space: nowrap;
        }
        .nav-link:hover {
          color: var(--text-primary);
          background: #ffffff;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .nav-link-dispatch {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          color: #065f46;
          font-weight: 700;
          background: rgba(16, 185, 129, 0.12);
        }
        .nav-link-dispatch:hover {
          color: #064e3b;
          background: rgba(16, 185, 129, 0.2);
        }
        .nav-new-dot {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: #10b981;
          flex-shrink: 0;
        }
        .mobile-link-dispatch {
          color: #059669 !important;
          font-weight: 700 !important;
        }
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
        @media (max-width: 1140px) {
          .navbar-links, .navbar-actions { display: none; }
          .mobile-menu-btn { display: flex; }
        }
      `}</style>
    </nav>
  );
}
