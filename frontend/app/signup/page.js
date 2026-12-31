"use client";

import { useActionState } from "react";
import { signup } from "../auth/actions";
import Link from "next/link";
import BrandLogo from "../lib/BrandLogo";
import ThemeToggle from "../lib/ThemeToggle";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, null);

  return (
    <div className="landing auth-page">
      <div className="auth-backdrop" />
      <ThemeToggle />
      <div className="auth-card fade-up">
        {/* Brand */}
        <div className="brand">
          <BrandLogo />
          <span className="brand-word">
            FinSight<span className="brand-ai">AI</span>
          </span>
        </div>

        <h1 className="auth-title">Create your account</h1>
        <p className="auth-sub">
          Start analysing financial documents in seconds.
        </p>

        <form action={formAction} className="auth-form">
          <div>
            <label htmlFor="email" className="auth-label">
              Email
            </label>
            <input
              id="email" type="email" name="email" required autoComplete="email"
              placeholder="you@example.com"
              className="auth-input"
            />
          </div>

          <div>
            <label htmlFor="password" className="auth-label">
              Password
            </label>
            <input
              id="password" type="password" name="password" required autoComplete="new-password"
              placeholder="At least 6 characters"
              className="auth-input"
            />
          </div>

          {state?.error && (
            <div className="auth-error" role="alert">
              {state.error}
            </div>
          )}

          <button
            type="submit" disabled={pending}
            className="btn-accent btn-inline auth-submit"
          >
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{" "}
          <Link href="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}