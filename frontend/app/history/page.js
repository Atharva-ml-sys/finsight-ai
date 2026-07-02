"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import UserMenu from "../lib/UserMenu";
import { createClient } from "../lib/supabase-browser";

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    year: "numeric", month: "short", day: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

function previewOf(report) {
  const text = (report || "").replace(/[#*`>_-]/g, "").trim();
  return text.length > 200 ? `${text.slice(0, 200)}…` : text;
}

export default function History() {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let ignore = false;
    const supabase = createClient();

    (async () => {
      setLoading(true);
      const { data, error: fetchError } = await supabase
        .from("analyses")
        .select("id, created_at, file_names, processed_files, report")
        .order("created_at", { ascending: false });

      if (ignore) return;
      if (fetchError) setError(fetchError.message);
      else setAnalyses(data || []);
      setLoading(false);
    })();

    return () => { ignore = true; };
  }, []);

  const toggleExpanded = (id) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm("Delete this analysis? This can't be undone.")) return;

    const supabase = createClient();
    const { error: deleteError } = await supabase.from("analyses").delete().eq("id", id);
    if (deleteError) {
      console.error("Failed to delete analysis:", deleteError);
      return;
    }
    setAnalyses((prev) => prev.filter((a) => a.id !== id));
    setExpandedId((prev) => (prev === id ? null : prev));
  };

  return (
    <div className="min-h-screen grid-bg">
      <div
        style={{
          position: "fixed", top: "-20%", left: "50%", transform: "translateX(-50%)",
          width: "800px", height: "400px",
          background: "radial-gradient(ellipse, rgba(79,216,196,0.08), transparent 70%)",
          pointerEvents: "none", zIndex: 0,
        }}
      />

      {/* ===== Top nav ===== */}
      <nav className="nav-bar" style={{ position: "relative", zIndex: 2 }}>
        <div className="nav-inner">
          <Link href="/" className="brand" style={{ textDecoration: "none", color: "inherit" }}>
            <span className="brand-mark">FS</span>
            <span className="brand-word">
              FinSight<span className="brand-ai">AI</span>
            </span>
          </Link>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <Link href="/" className="mono nav-link">＋ New analysis</Link>
            <UserMenu />
          </div>
        </div>
      </nav>

      <main style={{ position: "relative", zIndex: 1, maxWidth: "1000px", margin: "0 auto", padding: "0 clamp(16px, 5vw, 24px)" }}>
        <header style={{ padding: "48px 0 28px" }}>
          <div className="hero-eyebrow mono">Saved analyses</div>
          <h1 style={{ fontSize: "clamp(26px, 4vw, 36px)", fontWeight: 800, letterSpacing: "-0.8px" }}>
            Analysis history
          </h1>
        </header>

        {loading && (
          <div className="mono" style={{ color: "var(--text-muted)", fontSize: "13px", padding: "20px 0" }}>
            Loading…
          </div>
        )}

        {!loading && error && (
          <div style={{
            padding: "14px 16px", borderRadius: "10px",
            background: "rgba(240,101,76,0.08)", border: "1px solid rgba(240,101,76,0.3)",
            color: "var(--danger)", fontSize: "14px",
          }}>
            {error}
          </div>
        )}

        {!loading && !error && analyses.length === 0 && (
          <div className="glass history-empty fade-up" style={{ borderRadius: "16px" }}>
            <p style={{ fontSize: "16px", marginBottom: "8px" }}>No saved analyses yet</p>
            <p className="mono" style={{ fontSize: "12.5px", color: "var(--text-muted)", marginBottom: "24px" }}>
              Run an analysis and it'll show up here automatically.
            </p>
            <Link href="/" className="btn-primary" style={{ display: "inline-flex", width: "auto", padding: "12px 24px" }}>
              Analyze a document →
            </Link>
          </div>
        )}

        {!loading && !error && analyses.length > 0 && (
          <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: "14px", paddingBottom: "60px" }}>
            {analyses.map((a) => {
              const isOpen = expandedId === a.id;
              return (
                <div
                  key={a.id}
                  className="glass history-card"
                  onClick={() => toggleExpanded(a.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggleExpanded(a.id);
                    }
                  }}
                >
                  <div className="history-card-head">
                    <div className="history-card-meta">
                      <div className="history-date mono">
                        <span className={`history-chevron${isOpen ? " open" : ""}`}>▸</span>
                        {formatDate(a.created_at)}
                      </div>
                      {a.file_names && a.file_names.length > 0 && (
                        <div className="history-badges">
                          {a.file_names.map((name, i) => (
                            <span key={i} className="mono history-badge">{name}</span>
                          ))}
                        </div>
                      )}
                      {!isOpen && <p className="history-preview">{previewOf(a.report)}</p>}
                    </div>
                    <button
                      onClick={(e) => handleDelete(a.id, e)}
                      className="mono history-delete-btn"
                      aria-label="Delete analysis"
                    >
                      Delete
                    </button>
                  </div>

                  {isOpen && (
                    <div className="history-expanded" onClick={(e) => e.stopPropagation()}>
                      {a.processed_files && a.processed_files.length > 0 && (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "20px" }}>
                          {a.processed_files.map((p, i) => (
                            <span key={i} className="mono glass" style={{
                              fontSize: "11px", padding: "6px 12px", borderRadius: "6px",
                              color: "var(--text-secondary)",
                            }}>
                              {p}
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="report-body">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={{
                            table: ({ node, ...props }) => (
                              <div className="table-wrap">
                                <table {...props} />
                              </div>
                            ),
                          }}
                        >
                          {a.report}
                        </ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
