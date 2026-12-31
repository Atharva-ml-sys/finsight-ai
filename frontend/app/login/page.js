"use client";

import { useActionState } from "react";
import { login } from "../auth/actions";
import Link from "next/link";
import BrandLogo from "../lib/BrandLogo";
import ThemeToggle from "../lib/ThemeToggle";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, null);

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

        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">
          Sign in to run a new analysis.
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
              id="password" type="password" name="password" required autoComplete="current-password"
              placeholder="••••••••"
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
            {pending ? "Signing in…" : "Sign in"}
          </button>
        </form>

        <p className="auth-switch">
          New here?{" "}
          <Link href="/signup">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}