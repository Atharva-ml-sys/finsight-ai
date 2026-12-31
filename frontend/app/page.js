"use client";

import { useState, useRef, useCallback, useEffect, Fragment } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import UserMenu from "./lib/UserMenu";
import BrandLogo from "./lib/BrandLogo";
import ThemeToggle from "./lib/ThemeToggle";
import { IconDocument, IconData, IconVision, IconSynthesis } from "./lib/AgentIcons";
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

// Offset between nodes in the 10s CSS loop (see .run-pipeline in globals.css).
// The loop is cosmetic: the backend does not report per-agent progress.
const STAGE_SECONDS = 1.8;

export default function Home() {
  const router = useRouter();

  // Auth guard: if not logged in, go to /landing (replaces the middleware).
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data?.user) router.replace("/landing");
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
    <div className="landing app">
      <div className="landing-glow" />

      {/* ===== Top nav ===== */}
      <nav className="nav-bar">
        <div className="nav-inner">
          <div className="brand">
            <BrandLogo />
            <span className="brand-word">
              FinSight<span className="brand-ai">AI</span>
            </span>
          </div>
          <div className="app-nav-actions">
            <div className="agent-indicator">
              <span className="live-dot" />
              <span className="agent-indicator-full">4 agents · Document / Data / Vision / Synthesis</span>
              <span className="agent-indicator-short">4 agents online</span>
            </div>
            <Link href="/history" className="nav-link">History</Link>
            <ThemeToggle />
            <UserMenu />
          </div>
        </div>
      </nav>

      <main style={{ position: "relative", zIndex: 1, maxWidth: "1000px", margin: "0 auto", padding: "0 clamp(16px, 5vw, 24px)" }}>

        {/* ===== Header ===== */}
        <header className="app-hero">
          <div className="landing-eyebrow">Multi-agent financial intelligence</div>

          <h1 className="landing-headline">
            The analyst that reads<br />
            <span>every format at once.</span>
          </h1>

          <p className="landing-sub">
            Drop an earnings PDF, a spreadsheet, and a chart screenshot. A team of AI agents reads each one,
            cross-references them, and returns a single grounded report.
          </p>

          <div className="format-row">
            {FORMAT_BADGES.map((f) => (
              <span key={f.label} className={`format-badge ${f.variant}`}>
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
              <div className="dropzone-hint">
                PDF · CSV · XLSX · PNG · JPG
              </div>
            </div>

            {/* Selected files */}
            {files.length > 0 && (
              <div style={{ marginTop: "24px" }}>
                <div style={{ fontSize: "13.5px", color: "var(--text-secondary)", marginBottom: "12px" }}>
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
                          <span className="file-ext">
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

                <button onClick={analyze} className="btn-accent btn-inline app-submit">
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
                  <span className="loading-label">Agents working</span>
                </div>
                <span className="mono loading-timer">{formatElapsed(elapsed)}</span>
              </div>

              <div className="run-pipeline">
                {PIPELINE.map((stage, i) => {
                  // Agents with no files to read stay dim (Synthesis always runs).
                  const idle = stage.key !== "Synthesis" && !routedCounts[stage.key];
                  return (
                    <Fragment key={stage.key}>
                      {i > 0 && (
                        <div className="hero-link" style={{ "--delay": `${(i - 0.6) * STAGE_SECONDS}s` }} />
                      )}
                      <div className={`hero-stage${idle ? " idle" : ""}`}>
                        <div className="hero-node" style={{ "--delay": `${i * STAGE_SECONDS}s`, "--settle": `run-settle-${i}` }}>
                          {stage.icon}
                        </div>
                        <div className="run-label">{stage.key}</div>
                        <div className="run-sub">{stage.sub(routedCounts, files.length)}</div>
                      </div>
                    </Fragment>
                  );
                })}
              </div>

              <p className="loading-footnote">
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
                <span style={{ fontSize: "20px", color: "var(--signal)" }}>✓</span>
                <span style={{ fontSize: "20px", fontWeight: 700 }}>Analysis complete</span>
              </div>
              <button onClick={reset} className="btn-accent btn-compact">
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
        <footer className="landing-footer">
          <span>Multi-agent · LangGraph</span>
          <span>Multimodal · Groq + Gemini</span>
          <span>Grounded · Cross-referenced</span>
        </footer>
      </main>
    </div>
  );
}