"use client";

import { useEffect, useState } from "react";
import { createClient } from "./supabase-browser";
import { logout } from "../auth/actions";

export default function UserMenu() {
  const [email, setEmail] = useState("");

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (data?.user) setEmail(data.user.email);
    });
  }, []);

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
      {email && (
        <span className="mono" style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
          {email}
        </span>
      )}
      <form action={logout}>
        <button
          type="submit"
          className="mono"
          style={{
            padding: "7px 14px",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border-glow)",
            borderRadius: "8px",
            color: "var(--text-primary)",
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          Sign out
        </button>
      </form>
    </div>
  );
}