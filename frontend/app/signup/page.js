"use client";

import { useActionState } from "react";
import { signup } from "../auth/actions";
import Link from "next/link";

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, null);

  return (
    <div className="min-h-screen grid-bg" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: "24px" }}>
      <div
        style={{
          position: "fixed", top: "-10%", left: "50%", transform: "translateX(-50%)",
          width: "600px", height: "300px",
          background: "radial-gradient(ellipse, rgba(79,216,196,0.1), transparent 70%)",
          pointerEvents: "none", zIndex: 0,
        }}
      />
      <div className="glass fade-up" style={{ position: "relative", zIndex: 1, width: "100%", maxWidth: "400px", borderRadius: "16px", padding: "40px" }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <div style={{
            width: "28px", height: "28px", borderRadius: "7px",
            background: "linear-gradient(135deg, var(--signal), var(--signal-dim))",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "11px", fontWeight: 800, color: "#04140f",
          }}>FS</div>
          <span style={{ fontSize: "16px", fontWeight: 700 }}>
            FinSight <span className="mono" style={{ fontSize: "10px", color: "var(--signal)" }}>AI</span>
          </span>
        </div>

        <h1 style={{ fontSize: "24px", fontWeight: 700, marginBottom: "4px", marginTop: "16px" }}>Create your account</h1>
        <p style={{ fontSize: "14px", color: "var(--text-secondary)", marginBottom: "28px" }}>
          Start analysing financial documents in seconds.
        </p>

        <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label className="mono" style={{ fontSize: "11px", letterSpacing: "1px", color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
              Email
            </label>
            <input
              type="email" name="email" required autoComplete="email"
              placeholder="you@example.com"
              style={{
                width: "100%", padding: "12px 14px", borderRadius: "10px",
                background: "var(--bg-deep)", border: "1px solid var(--border-glow)",
                color: "var(--text-primary)", fontSize: "14px", outline: "none",
              }}
            />
          </div>

          <div>
            <label className="mono" style={{ fontSize: "11px", letterSpacing: "1px", color: "var(--text-muted)", textTransform: "uppercase", display: "block", marginBottom: "6px" }}>
              Password
            </label>
            <input
              type="password" name="password" required autoComplete="new-password"
              placeholder="At least 6 characters"
              style={{
                width: "100%", padding: "12px 14px", borderRadius: "10px",
                background: "var(--bg-deep)", border: "1px solid var(--border-glow)",
                color: "var(--text-primary)", fontSize: "14px", outline: "none",
              }}
            />
          </div>

          {state?.error && (
            <div style={{
              padding: "10px 14px", borderRadius: "8px",
              background: "rgba(240,101,76,0.08)", border: "1px solid rgba(240,101,76,0.3)",
              color: "var(--danger)", fontSize: "13px",
            }}>
              {state.error}
            </div>
          )}

          <button
            type="submit" disabled={pending}
            style={{
              width: "100%", padding: "14px", marginTop: "4px",
              background: "var(--signal)", color: "#04140f",
              border: "none", borderRadius: "10px", fontSize: "15px", fontWeight: 700,
              cursor: pending ? "wait" : "pointer", opacity: pending ? 0.7 : 1,
            }}
          >
            {pending ? "Creating account…" : "Create account"}
          </button>
        </form>

        <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "24px", textAlign: "center" }}>
          Already have an account?{" "}
          <Link href="/login" style={{ color: "var(--signal)", textDecoration: "none", fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}