'use client';

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthShell, PasswordField } from "../AuthShell";

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.email || !form.password) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: form.email,
        password: form.password,
      });

      if (res?.error) {
        setError(res.error);
        setLoading(false);
        return;
      }

      const next = new URLSearchParams(window.location.search).get("next");
      const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !next.includes("://")
        ? next
        : "/dashboard";
      router.push(safe);
      router.refresh();
    } catch {
      setError("An unexpected error occurred.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      aside={
        <>
          No account? <Link href="/auth/register">Sign up free</Link>
        </>
      }
    >
      <p className="wp-kicker">Welcome back</p>
      <h1>
        Sign in to
        <br />
        Work Proxy
      </h1>
      <p className="wp-lead">Good to have you back.</p>

      <form onSubmit={handleSubmit} className="wp-form">
        {error && (
          <div className="wp-error" role="alert">
            {error}
          </div>
        )}
        <div className="wp-field">
          <label htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            autoComplete="email"
          />
        </div>
        <PasswordField
          id="login-password"
          name="password"
          label="Password"
          placeholder="Your password"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          autoComplete="current-password"
        />
        <div className="wp-forgot">
          <Link href="/auth/forgot">Forgot password?</Link>
        </div>
        <button id="login-submit" type="submit" className="wp-submit" disabled={loading}>
          {loading ? <span className="wp-spinner" /> : "Sign in →"}
        </button>
      </form>

      <p className="wp-switch">
        Don&apos;t have an account? <Link href="/auth/register">Sign up free</Link>
      </p>
    </AuthShell>
  );
}
