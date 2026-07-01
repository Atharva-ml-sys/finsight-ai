"use client";

import { useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const API_URL = "http://127.0.0.1:8000/analyze";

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

export default function Home() {
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [processed, setProcessed] = useState([]);
  const inputRef = useRef(null);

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

  const analyze = async () => {
    if (files.length === 0) return;
    setLoading(true);
    setError("");
    setReport("");
    setProcessed([]);

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    try {
      const res = await fetch(API_URL, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || "Analysis failed. Check the server and try again.");
      } else {
        setReport(data.report || "");
        setProcessed(data.processed_files || []);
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

      <main style={{ position: "relative", zIndex: 1, maxWidth: "1000px", margin: "0 auto", padding: "0 24px" }}>

        {/* ===== Header ===== */}
        <header style={{ paddingTop: "56px", paddingBottom: "40px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
            <div style={{
              width: "10px", height: "10px", borderRadius: "50%",
              background: "var(--signal)",
            }} className="pulse-ring" />
            <span className="mono" style={{ fontSize: "12px", letterSpacing: "2px", color: "var(--signal)", textTransform: "uppercase" }}>
              FinSight AI · Live
            </span>
          </div>

          <h1 style={{ fontSize: "56px", fontWeight: 800, lineHeight: 1.05, letterSpacing: "-1.5px", marginBottom: "16px" }}>
            The analyst that reads<br />
            <span style={{
              background: "linear-gradient(100deg, var(--signal), #7ee8d8)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>
              every format at once.
            </span>
          </h1>

          <p style={{ fontSize: "17px", color: "var(--text-secondary)", maxWidth: "560px", lineHeight: 1.6 }}>
            Drop an earnings PDF, a spreadsheet, and a chart screenshot. A team of AI agents reads each one,
            cross-references them, and returns a single grounded report.
          </p>
        </header>

        {/* ===== Upload Zone ===== */}
        {!report && !loading && (
          <div className="fade-up">
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current?.click()}
              style={{
                border: `1.5px dashed ${dragging ? "var(--signal)" : "var(--border-glow)"}`,
                borderRadius: "16px",
                padding: "56px 32px",
                textAlign: "center",
                cursor: "pointer",
                background: dragging ? "rgba(79,216,196,0.04)" : "var(--bg-panel)",
                transition: "all 0.2s ease",
              }}
            >
              <input
                ref={inputRef}
                type="file"
                multiple
                accept=".pdf,.csv,.xlsx,.xls,.png,.jpg,.jpeg,.webp"
                style={{ display: "none" }}
                onChange={(e) => addFiles(e.target.files)}
              />
              <div style={{ fontSize: "32px", marginBottom: "12px" }}>⊕</div>
              <div style={{ fontSize: "17px", fontWeight: 600, marginBottom: "6px" }}>
                {dragging ? "Drop to add" : "Drop files or click to browse"}
              </div>
              <div className="mono" style={{ fontSize: "12px", color: "var(--text-muted)" }}>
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
                      <div key={f.name} className="glass" style={{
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
                          style={{
                            background: "none", border: "none", color: "var(--text-muted)",
                            cursor: "pointer", fontSize: "18px", padding: "0 4px", flexShrink: 0,
                          }}
                        >×</button>
                      </div>
                    );
                  })}
                </div>

                <button
                  onClick={analyze}
                  style={{
                    marginTop: "20px", width: "100%", padding: "16px",
                    background: "var(--signal)", color: "#04140f",
                    border: "none", borderRadius: "12px", fontSize: "16px", fontWeight: 700,
                    cursor: "pointer", transition: "opacity 0.2s",
                  }}
                >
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
            <div className="glass" style={{ borderRadius: "16px", padding: "32px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
                <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--signal)" }} className="blink" />
                <span className="mono" style={{ fontSize: "13px", color: "var(--signal)" }}>
                  Agents working — this can take a few minutes on large PDFs
                </span>
              </div>
              {["Parsing uploaded files", "Document · Data · Vision agents analyzing", "Synthesis agent cross-referencing sources"].map((step, i) => (
                <div key={i} style={{ marginBottom: "12px" }}>
                  <div className="shimmer" style={{ height: "14px", borderRadius: "4px", marginBottom: "8px", width: `${90 - i * 12}%` }} />
                  <span className="mono" style={{ fontSize: "11px", color: "var(--text-muted)" }}>{step}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ===== Report ===== */}
        {report && !loading && (
          <div className="fade-up" style={{ paddingBottom: "60px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ fontSize: "20px" }}>✓</span>
                <span style={{ fontSize: "20px", fontWeight: 700 }}>Analysis complete</span>
              </div>
              <button
                onClick={reset}
                className="mono"
                style={{
                  padding: "10px 18px", background: "var(--bg-elevated)",
                  border: "1px solid var(--border-glow)", borderRadius: "8px",
                  color: "var(--text-primary)", fontSize: "13px", cursor: "pointer",
                }}
              >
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
            <div className="glass report-body" style={{ borderRadius: "16px", padding: "36px" }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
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