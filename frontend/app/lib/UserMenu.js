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
        <span className="user-email" title={email}>
          {email}
        </span>
      )}
      <form action={logout}>
        <button
          type="submit"
          className="btn-ghost btn-compact"
          style={{ cursor: "pointer" }}
        >
          Sign out
        </button>
      </form>
    </div>
  );
}