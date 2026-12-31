import Link from "next/link";
import AuthCta from "./AuthCta";
import HeroVisual from "./HeroVisual";
import ThemeToggle from "../lib/ThemeToggle";
import BrandLogo from "../lib/BrandLogo";
import { IconDocument, IconData, IconVision, IconSynthesis } from "../lib/AgentIcons";

// Public marketing page: no auth guard here.

const FORMATS = ["PDF", "Excel", "CSV", "Charts", "Images"];

const STEPS = [
  { title: "Upload your files", body: "Any mix of PDF, spreadsheet, or chart image, all in one go." },
  { title: "Specialists read them", body: "Each file is routed to the agent built for that format." },
  { title: "Findings are compared", body: "A synthesis agent cross-references the sources and flags conflicts." },
  { title: "You get one report", body: "A single grounded report, saved to your history." },
];

const AGENTS = [
  { name: "Document", icon: <IconDocument />, reads: "Reads PDF", body: "Pulls revenue, profit, guidance, and risks out of earnings reports and filings." },
  { name: "Data", icon: <IconData />, reads: "Reads CSV and Excel", body: "Computes growth, trends, and margins from your tables, and flags outliers." },
  { name: "Vision", icon: <IconVision />, reads: "Reads PNG and JPG", body: "Reads the axes, highs, lows, and overall direction of a chart screenshot." },
  { name: "Synthesis", icon: <IconSynthesis />, reads: "Reads all findings", body: "Merges what the others found into one report and notes where sources disagree." },
];

// Previews are illustrative and hidden from screen readers; the card text carries the meaning.
const FEATURES = [
  {
    title: "Multimodal",
    body: "Text, tables, and chart images in the same analysis.",
    preview: (
      <>
        <div className="preview-row"><span>northwind-q3-earnings.pdf</span><span>→ Document</span></div>
        <div className="preview-row"><span>segment-revenue.xlsx</span><span>→ Data</span></div>
        <div className="preview-row"><span>operating-costs.csv</span><span>→ Data</span></div>
        <div className="preview-row"><span>revenue-trend.png</span><span>→ Vision</span></div>
      </>
    ),
  },
  {
    title: "Multi-agent",
    body: "A specialist for each format, and a lead to combine their work.",
    preview: (
      <>
        <div className="preview-row"><span className="preview-agent"><IconDocument />Document</span><span>1 file</span></div>
        <div className="preview-row"><span className="preview-agent"><IconData />Data</span><span>2 files</span></div>
        <div className="preview-row"><span className="preview-agent"><IconVision />Vision</span><span>1 file</span></div>
        <div className="preview-row"><span className="preview-agent"><IconSynthesis />Synthesis</span><span>4 sources</span></div>
      </>
    ),
  },
  {
    title: "Grounded & cross-referenced",
    body: "Agents are instructed to use only what your files contain, and to point out conflicts.",
    preview: (
      <>
        <div className="preview-row"><span>Q3 revenue, earnings PDF</span><span>$48.3M</span></div>
        <div className="preview-row"><span>Q3 revenue, chart image</span><span>about $46M</span></div>
        <div className="preview-flag">Sources conflict: the chart reads lower than the stated figure.</div>
      </>
    ),
  },
  {
    title: "Private saved history",
    body: "Every report is saved to your account, and only you can see it.",
    preview: (
      <>
        <div className="preview-row"><span>Northwind Q3 results</span><span>4 files</span></div>
        <div className="preview-row"><span>Northwind Q2 results</span><span>2 files</span></div>
        <div className="preview-row"><span>Segment comparison</span><span>3 files</span></div>
      </>
    ),
  },
];

export default function Landing() {
  return (
    <div className="landing">
      <div className="landing-glow" />

      <nav className="nav-bar">
        <div className="nav-inner">
          <Link href="/landing" className="brand">
            <BrandLogo />
            <span className="brand-word">
              FinSight<span className="brand-ai">AI</span>
            </span>
          </Link>
          <div className="landing-nav-actions">
            <ThemeToggle />
            <AuthCta variant="nav" />
          </div>
        </div>
      </nav>

      <main className="landing-wrap">
        <header className="landing-hero">
          <div>
            <div className="landing-eyebrow">Multi-agent financial intelligence</div>
            <h1 className="landing-headline">
              The analyst that reads<br />
              <span>every format at once.</span>
            </h1>
            <p className="landing-sub">
              Drop an earnings PDF, a spreadsheet, and a chart screenshot. A team of AI agents reads each one,
              cross-references them, and returns a single grounded report.
            </p>
            <ul className="landing-formats" aria-label="Supported formats">
              {FORMATS.map((format) => <li key={format}>{format}</li>)}
            </ul>
            <div className="landing-cta-row">
              <AuthCta variant="hero" />
            </div>
          </div>
          <HeroVisual />
        </header>

        <section className="landing-section" aria-labelledby="how-it-works">
          <h2 id="how-it-works" className="landing-title">How it works</h2>
          <ol className="landing-steps">
            {STEPS.map((step, i) => (
              <li key={step.title} className="landing-step">
                <span className="landing-step-num" aria-hidden="true">{i + 1}</span>
                <h3 className="landing-item-title">{step.title}</h3>
                <p className="landing-item-body">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="landing-section" aria-labelledby="agent-team">
          <h2 id="agent-team" className="landing-title">The agent team</h2>
          <div className="landing-agents">
            {AGENTS.map((agent) => (
              <article key={agent.name} className="landing-agent">
                <div className="landing-agent-icon">{agent.icon}</div>
                <h3 className="landing-item-title">{agent.name}</h3>
                <p className="landing-item-body">{agent.body}</p>
                <div className="landing-agent-reads">{agent.reads}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section" aria-labelledby="features">
          <h2 id="features" className="landing-title">Built for mixed sources</h2>
          <div className="landing-features">
            {FEATURES.map((feature) => (
              <article key={feature.title} className="landing-feature">
                <div>
                  <h3 className="landing-item-title">{feature.title}</h3>
                  <p className="landing-item-body">{feature.body}</p>
                </div>
                <div className="preview" aria-hidden="true">{feature.preview}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-band" aria-labelledby="final-cta">
          <h2 id="final-cta" className="landing-title">Ready to analyse your financials?</h2>
          <AuthCta variant="band" />
        </section>

        <footer className="landing-footer">
          <span>Multi-agent · LangGraph</span>
          <span>Multimodal · Groq + Gemini</span>
          <span>Grounded · Cross-referenced</span>
        </footer>
      </main>
    </div>
  );
}
