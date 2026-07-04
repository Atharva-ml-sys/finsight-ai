"use client";

import { useState, useRef, useCallback, useEffect, Fragment } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import UserMenu from "./lib/UserMenu";
import { createClient } from "./lib/supabase-browser";

const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000") + "/analyze";

// File type → which agent handles it (for the UI badges)
const FILE_ROUTING = {
  pdf: { agent: "Document", color: "var(--signal)" },
  csv: { agent: "Data", color: "var(--signal)" },
  xlsx: { agent: "Data", color: "var(--signal)" },
  xls: { agent: "Data", color: "var(--signal)" },
  png: { agent: "Vision", color: "var(--alert)" },
  jpg: { agent: "Vision", color: "var(--alert)" },
  jpeg: { agent: "Vision", color: "var(--alert)" },
  webp: { agent: "Vision", color: "var(--alert)" },
};

function extOf(name) {
  return name.split(".").pop().toLowerCase();
}

function formatElapsed(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

// ---- Icons (inline SVG — no icon dependency) ----
function IconUpload() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="M7 8l5-5 5 5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}
function IconDocument() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3h7l4 4v14a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
      <path d="M14 3v4h4" />
      <path d="M9 13h6M9 17h6M9 9h2" />
    </svg>
  );
}
function IconData() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20V10M12 20V4M20 20v-7" />
    </svg>
  );
}
function IconVision() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" />
      <circle cx="12" cy="12" r="2.6" />
    </svg>
  );
}
function IconSynthesis() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" />
    </svg>
  );
}

const FORMAT_BADGES = [
  { label: "PDF", variant: "signal" },
  { label: "CSV / XLSX", variant: "signal" },
  { label: "PNG / JPG", variant: "alert" },
];

// Loading-state pipeline — visualizes the actual agent team while the backend works
const PIPELINE = [
  { key: "Document", variant: "signal", icon: <IconDocument />, sub: (rc) => `${rc.Document || 0} file${(rc.Document || 0) === 1 ? "" : "s"}` },
  { key: "Data", variant: "signal", icon: <IconData />, sub: (rc) => `${rc.Data || 0} file${(rc.Data || 0) === 1 ? "" : "s"}` },
  { key: "Vision", variant: "alert", icon: <IconVision />, sub: (rc) => `${rc.Vision || 0} file${(rc.Vision || 0) === 1 ? "" : "s"}` },
  { key: "Synthesis", variant: "core", icon: <IconSynthesis />, sub: (_rc, total) => `${total} source${total === 1 ? "" : "s"}` },
];

export default function Home() {
  const router = useRouter();

  // Auth guard: if not logged in, go to /login (replaces the middleware).
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data?.user) router.replace("/login");
    });
  }, [router]);

  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [processed, setProcessed] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const inputRef = useRef(null);

  // Purely cosmetic timer for the loading screen — doesn't touch analyze()/fetch logic.
  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  const addFiles = useCallback((newFiles) => {
    setError("");
    const arr = Array.from(newFiles).filter((f) => FILE_ROUTING[extOf(f.name)]);
    setFiles((prev) => {
      const names = new Set(prev.map((f) => f.name));
      return [...prev, ...arr.filter((f) => !names.has(f.name))];
    });
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  }, [addFiles]);

  const removeFile = (name) => setFiles((prev) => prev.filter((f) => f.name !== name));

  const saveAnalysis = async (fileNames, processedFiles, reportText) => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { error: saveError } = await supabase.from("analyses").insert({
        user_id: user.id,
        file_names: fileNames,
        processed_files: processedFiles,
        report: reportText,
      });
      if (saveError) console.error("Failed to save analysis:", saveError);
    } catch (e) {
      console.error("Failed to save analysis:", e);
    }
  };

  const analyze = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError("");
    setReport("");
    setProcessed([]);

    const fileNames = files.map((f) => f.name);
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    try {
      const res = await fetch(API_URL, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Analysis failed. Check the server and try again.");
      } else {
        const reportText = data.report || "";
        const processedFiles = data.processed_files || [];
        setReport(reportText);
        setProcessed(processedFiles);
        saveAnalysis(fileNames, processedFiles, reportText);
      }
    } catch (e) {
      setError("Couldn't reach the analysis server. Is the backend running on port 8000?");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFiles([]);
    setReport("");
    setError("");
    setProcessed([]);
  };

  const routedCounts = files.reduce((acc, f) => {
    const route = FILE_ROUTING[extOf(f.name)];
    if (route) acc[route.agent] = (acc[route.agent] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="min-h-screen grid-bg">
      {/* Ambient glow */}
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
          <div className="brand">
            <span className="brand-mark">FS</span>
            <span className="brand-word">
              FinSight<span className="brand-ai">AI</span>
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div className="agent-indicator">
              <span className="live-dot" />
              <span className="agent-indicator-full">4 agents · Document / Data / Vision / Synthesis</span>
              <span className="agent-indicator-short">4 agents online</span>
            </div>
            <Link href="/history" className="mono nav-link">History</Link>
            <UserMenu />
          </div>
        </div>
      </nav>

      <main style={{ position: "relative", zIndex: 1, maxWidth: "1000px", margin: "0 auto", padding: "0 clamp(16px, 5vw, 24px)" }}>

        {/* ===== Header ===== */}
        <header className="hero">
          <div className="hero-eyebrow mono">Multi-agent financial intelligence</div>

          <h1 className="hero-title">
            The analyst that reads<br />
            <span className="hero-highlight">every format at once.</span>
          </h1>

          <p className="hero-sub">
            Drop an earnings PDF, a spreadsheet, and a chart screenshot. A team of AI agents reads each one,
            cross-references them, and returns a single grounded report.
          </p>

          <div className="format-row">
            {FORMAT_BADGES.map((f) => (
              <span key={f.label} className={`format-badge mono ${f.variant}`}>
                <span className="format-dot" />
                {f.label}
              </span>
            ))}
          </div>
        </header>

        {/* ===== Upload Zone ===== */}
        {!report && !loading && (
          <div className="fade-up">
            <div
              className={`dropzone${dragging ? " dragging" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  inputRef.current?.click();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Upload financial documents"
            >
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.csv,.xlsx,.xls,.png,.jpg,.jpeg,.webp"
                style={{ display: "none" }}
                onChange={(e) => addFiles(e.target.files)}
              />
              <div className="dropzone-icon">
                <IconUpload />
              </div>
              <div className="dropzone-title">
                {dragging ? "Drop to add" : "Drop files or click to browse"}
              </div>
              <div className="dropzone-hint mono">
                PDF · CSV · XLSX · PNG · JPG
              </div>
            </div>

            {/* Selected files */}
            {files.length > 0 && (
              <div style={{ marginTop: "24px" }}>
                <div className="mono" style={{ fontSize: "11px", letterSpacing: "1px", color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "12px" }}>
                  {files.length} file{files.length > 1 ? "s" : ""} queued
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {files.map((f) => {
                    const route = FILE_ROUTING[extOf(f.name)];
                    return (
                      <div key={f.name} className="glass file-row" style={{
                        display: "flex", alignItems: "center", justifyContent: "space-between",
                        padding: "12px 16px", borderRadius: "10px",
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                          <span className="mono" style={{
                            fontSize: "10px", padding: "3px 8px", borderRadius: "4px",
                            background: "rgba(79,216,196,0.1)", color: route.color,
                            border: `1px solid ${route.color}33`, textTransform: "uppercase", flexShrink: 0,
                          }}>
                            {extOf(f.name)}
                          </span>
                          <span style={{ fontSize: "14px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {f.name}
                          </span>
                          <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", flexShrink: 0 }}>
                            → {route.agent}
                          </span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeFile(f.name); }}
                          className="remove-btn"
                          aria-label={`Remove ${f.name}`}
                        >×</button>
                      </div>
                    );
                  })}
                </div>

                <button onClick={analyze} className="btn-primary" style={{ marginTop: "20px" }}>
                  Analyze {files.length} file{files.length > 1 ? "s" : ""} →
                </button>
              </div>
            )}

            {error && (
              <div style={{
                marginTop: "16px", padding: "14px 16px", borderRadius: "10px",
                background: "rgba(240,101,76,0.08)", border: "1px solid rgba(240,101,76,0.3)",
                color: "var(--danger)", fontSize: "14px",
              }}>
                {error}
              </div>
            )}
          </div>
        )}

        {/* ===== Loading ===== */}
        {loading && (
          <div className="fade-up" style={{ padding: "40px 0" }}>
            <div className="glass loading-card" role="status" aria-live="polite">
              <div className="loading-head">
                <div className="loading-head-left">
                  <div className="blink-dot" />
                  <span className="mono loading-label">Agents working</span>
                </div>
                <span className="mono loading-timer">{formatElapsed(elapsed)}</span>
              </div>

              <div className="pipeline">
                {PIPELINE.map((stage, i) => (
                  <Fragment key={stage.key}>
                    <div className="pipeline-node-wrap">
                      <div className={`pipeline-node ${stage.variant}`} style={{ animationDelay: `${i * 0.5}s` }}>
                        {stage.icon}
                      </div>
                      <div className="pipeline-label mono">{stage.key}</div>
                      <div className="pipeline-sub mono">{stage.sub(routedCounts, files.length)}</div>
                    </div>
                    {i < PIPELINE.length - 1 && (
                      <div className="pipeline-track">
                        <div className="pipeline-flow" style={{ animationDelay: `${i * 0.5}s` }} />
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>

              <p className="loading-footnote mono">
                Large PDFs and multi-file batches can take a few minutes — feel free to keep this tab open.
              </p>
            </div>
          </div>
        )}

        {/* ===== Report ===== */}
        {report && !loading && (
          <div className="fade-up" style={{ paddingBottom: "60px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "20px" }}>✓</span>
                <span style={{ fontSize: "20px", fontWeight: 700 }}>Analysis complete</span>
              </div>
              <button onClick={reset} className="mono btn-secondary">
                + New analysis
              </button>
            </div>

            {/* Processed files chips */}
            {processed.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginBottom: "24px" }}>
                {processed.map((p, i) => (
                  <span key={i} className="mono glass" style={{
                    fontSize: "11px", padding: "6px 12px", borderRadius: "6px",
                    color: "var(--text-secondary)",
                  }}>
                    {p}
                  </span>
                ))}
              </div>
            )}

            {/* Report body */}
            <div className="glass report-body" style={{ borderRadius: "16px", padding: "clamp(20px, 5vw, 36px)" }}>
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
                {report}
              </ReactMarkdown>
            </div>
          </div>
        )}

        {/* ===== Footer ===== */}
        <footer style={{ padding: "32px 0", borderTop: "1px solid var(--border-subtle)", marginTop: "40px" }}>
          <div className="mono" style={{ fontSize: "11px", color: "var(--text-muted)", display: "flex", gap: "16px", flexWrap: "wrap" }}>
            <span>Multi-agent · LangGraph</span>
            <span>Multimodal · Groq + Gemini</span>
            <span>Grounded · Cross-referenced</span>
          </div>
        </footer>
      </main>
    </div>
  );
}