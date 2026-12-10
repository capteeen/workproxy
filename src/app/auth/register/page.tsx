'use client';

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SIGNED_IN_HOME } from "@/lib/signed-in-home";
import { AuthShell, PasswordField } from "../AuthShell";

function splitName(fullName: string) {
  const trimmed = fullName.trim();
  const space = trimmed.indexOf(" ");
  if (space === -1) return { firstName: trimmed, lastName: "" };
  return {
    firstName: trimmed.slice(0, space),
    lastName: trimmed.slice(space + 1).trim(),
  };
}

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !password || !confirm) {
      setError("Please fill in all fields.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const { firstName, lastName } = splitName(name);
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          firstName,
          lastName,
          // A plain account. Owner listings and worker applications stay on their own flows.
          role: "user",
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong!");
        setLoading(false);
        return;
      }

      router.push(`/auth/login?next=${encodeURIComponent(SIGNED_IN_HOME)}`);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <AuthShell
      aside={
        <>
          Have an account? <Link href="/auth/login">Sign in</Link>
        </>
      }
    >
      <p className="wp-kicker">Create account</p>
      <h1>
        Sign up for
        <br />
        Work Proxy
      </h1>
      <p className="wp-lead">Create a free account. It only takes a minute.</p>

      <form onSubmit={handleSubmit} className="wp-form">
        {error && (
          <div className="wp-error" role="alert">
            {error}
          </div>
        )}
        <div className="wp-field">
          <label htmlFor="reg-name">Name</label>
          <input
            id="reg-name"
            name="name"
            type="text"
            placeholder="Your name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </div>
        <div className="wp-field">
          <label htmlFor="reg-email">Email address</label>
          <input
            id="reg-email"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <PasswordField
          id="reg-password"
          name="password"
          label="Password"
          placeholder="Create a password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
        />
        <PasswordField
          id="reg-confirm"
          name="confirm"
          label="Confirm password"
          placeholder="Repeat your password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
        />
        <button id="reg-submit" type="submit" className="wp-submit" disabled={loading}>
          {loading ? <span className="wp-spinner" /> : "Create account →"}
        </button>
      </form>

      <p className="wp-switch">
        Already have an account? <Link href="/auth/login">Sign in</Link>
      </p>
    </AuthShell>
  );
}
