'use client';

import Link from "next/link";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { useSession } from "next-auth/react";
import { Eye, EyeOff } from "lucide-react";

export function AuthShell({
  aside,
  children,
}: {
  aside: ReactNode;
  children: ReactNode;
}) {
  const { status } = useSession();
  const home = status === "authenticated" ? "/proxies" : "/";
  return (
    <div className="wp-auth">
      <header className="wp-auth-bar">
        <Link href={home} className="wp-auth-brand" aria-label="Work Proxy home">
          <Image src="/logo.jpg" alt="" width={28} height={28} />
          <span>Work Proxy</span>
        </Link>
        <p className="wp-auth-aside">{aside}</p>
      </header>
      <main className="wp-auth-main">
        <div className="wp-auth-card">{children}</div>
      </main>
      <style>{`
        .wp-auth {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: var(--bg-primary);
          color: #161616;
          font-family: var(--font-body);
        }
        .wp-auth-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 22px 32px 8px;
        }
        .wp-auth-brand {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          min-width: 0;
          color: #111111;
        }
        .wp-auth-brand img {
          width: 28px;
          height: 28px;
          border-radius: 7px;
          object-fit: cover;
          flex-shrink: 0;
        }
        .wp-auth-brand span {
          font-family: var(--font-display);
          font-size: 18px;
          font-weight: 700;
          letter-spacing: -0.02em;
          white-space: nowrap;
        }
        .wp-auth-aside {
          margin: 0;
          font-size: 14px;
          color: #5c5854;
          text-align: right;
        }
        .wp-auth-aside a {
          color: #2563eb;
          font-weight: 600;
        }
        .wp-auth-aside a:hover { text-decoration: underline; }
        .wp-auth-main {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px 16px 56px;
        }
        .wp-auth-card {
          width: 100%;
          max-width: 440px;
          background: #ffffff;
          border: 1px solid rgba(22, 18, 14, 0.06);
          border-radius: 18px;
          box-shadow: 0 12px 40px rgba(22, 18, 14, 0.06);
          padding: 36px 32px 28px;
        }
        .wp-kicker {
          margin: 0 0 12px;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #2563eb;
        }
        .wp-auth h1 {
          margin: 0 0 10px;
          font-family: var(--font-display);
          font-size: 36px;
          font-weight: 800;
          letter-spacing: -0.035em;
          line-height: 1.08;
          color: #111111;
        }
        .wp-lead {
          margin: 0 0 28px;
          font-size: 15px;
          line-height: 1.5;
          color: #6d6862;
        }
        .wp-form {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }
        .wp-field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .wp-field label {
          font-size: 14px;
          font-weight: 600;
          color: #1c1c1c;
        }
        .wp-field input {
          width: 100%;
          height: 48px;
          padding: 0 14px;
          border: 1px solid #e4e0da;
          border-radius: 10px;
          background: #ffffff;
          color: #161616;
          font-size: 15px;
          font-family: inherit;
          outline: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }
        .wp-field input::placeholder { color: #a39e97; }
        .wp-field input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.14);
        }
        .wp-password { position: relative; }
        .wp-password input { padding-right: 46px; }
        .wp-eye {
          position: absolute;
          top: 50%;
          right: 6px;
          transform: translateY(-50%);
          display: flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          border: 0;
          border-radius: 8px;
          background: transparent;
          color: #8a847c;
          cursor: pointer;
        }
        .wp-eye:hover { color: #161616; }
        .wp-eye:focus-visible {
          outline: 2px solid #2563eb;
          outline-offset: 1px;
        }
        .wp-forgot {
          display: flex;
          justify-content: flex-end;
          margin-top: -6px;
        }
        .wp-forgot a {
          font-size: 13px;
          font-weight: 600;
          color: #2563eb;
        }
        .wp-forgot a:hover { text-decoration: underline; }
        .wp-error {
          background: #fef2f2;
          border: 1px solid #fecaca;
          color: #dc2626;
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 13px;
          line-height: 1.4;
        }
        .wp-submit {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 100%;
          height: 48px;
          margin-top: 4px;
          border: 0;
          border-radius: 10px;
          background: #2563eb;
          color: #ffffff;
          font-family: inherit;
          font-size: 15px;
          font-weight: 600;
          letter-spacing: 0.01em;
          cursor: pointer;
          transition: background 0.15s ease;
        }
        .wp-submit:hover { background: #1d4ed8; }
        .wp-submit:disabled {
          cursor: progress;
          opacity: 0.75;
        }
        .wp-switch {
          margin: 22px 0 0;
          text-align: center;
          font-size: 14px;
          color: #6d6862;
        }
        .wp-switch a {
          color: #2563eb;
          font-weight: 600;
        }
        .wp-switch a:hover { text-decoration: underline; }
        .wp-spinner {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255, 255, 255, 0.35);
          border-top-color: #ffffff;
          border-radius: 50%;
          animation: wp-spin 0.7s linear infinite;
        }
        @keyframes wp-spin { to { transform: rotate(360deg); } }
        @media (max-width: 640px) {
          .wp-auth-bar { padding: 16px 16px 4px; }
          .wp-auth-card {
            padding: 28px 20px 22px;
            border-radius: 16px;
          }
          .wp-auth h1 { font-size: 30px; }
          .wp-lead { margin-bottom: 22px; }
        }
        @media (max-width: 380px) {
          .wp-auth-bar { align-items: flex-start; flex-wrap: wrap; }
          .wp-auth-aside { font-size: 13px; text-align: left; }
          .wp-auth-brand span { font-size: 16px; }
        }
      `}</style>
    </div>
  );
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  name,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder: string;
  name: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="wp-field">
      <label htmlFor={id}>{label}</label>
      <div className="wp-password">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
        />
        <button
          type="button"
          className="wp-eye"
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}
