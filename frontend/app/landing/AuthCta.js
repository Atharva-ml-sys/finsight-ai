"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "../lib/supabase-browser";

// Sign-in / sign-up buttons, or "Go to app" if a session already exists.
// getSession() only reads the local session: enough to pick a label, not for access control.
export default function AuthCta({ variant }) {
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    let ignore = false;
    createClient().auth.getSession().then(({ data }) => {
      if (!ignore) setSignedIn(Boolean(data?.session));
    });
    return () => { ignore = true; };
  }, []);

  if (variant === "nav") {
    return signedIn ? (
      <Link href="/" className="btn-accent btn-compact">Go to app</Link>
    ) : (
      <>
        <Link href="/login" className="nav-link">Sign in</Link>
        <Link href="/signup" className="btn-accent btn-compact">Get started</Link>
      </>
    );
  }

  if (variant === "band") {
    return (
      <Link href={signedIn ? "/" : "/signup"} className="btn-light btn-inline">
        {signedIn ? "Go to app" : "Get started"}
      </Link>
    );
  }

  return signedIn ? (
    <Link href="/" className="btn-accent btn-inline">Go to app</Link>
  ) : (
    <>
      <Link href="/signup" className="btn-accent btn-inline">Get started</Link>
      <Link href="/login" className="btn-ghost btn-inline">Sign in</Link>
    </>
  );
}
