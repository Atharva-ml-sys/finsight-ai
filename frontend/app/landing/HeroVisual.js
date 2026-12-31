import { Fragment } from "react";
import { IconDocument, IconData, IconVision, IconSynthesis } from "../lib/AgentIcons";

const STAGES = [
  { name: "Document", icon: <IconDocument /> },
  { name: "Data", icon: <IconData /> },
  { name: "Vision", icon: <IconVision /> },
  { name: "Synthesis", icon: <IconSynthesis /> },
];

const STAGE_SECONDS = 1.7; // offset between nodes in the 8s CSS loop

// Illustrative figures for a made-up company.
const ROWS = [
  ["Revenue", "$42.0M", "$48.3M", "+15.0%"],
  ["Operating cost", "$18.4M", "$19.9M", "+8.2%"],
  ["Gross margin", "61.2%", "63.0%", "+1.8 pts"],
];

export default function HeroVisual() {
  return (
    <div
      className="hero-visual"
      role="img"
      aria-label="Sample analysis: files pass through the Document, Data, Vision and Synthesis agents, producing a report with a table of quarterly results."
    >
      <div className="hero-panel" aria-hidden="true">
        <div className="hero-panel-head">
          <span>Agents working</span>
          <span>4 files</span>
        </div>

        <div className="hero-pipeline">
          {STAGES.map((stage, i) => (
            <Fragment key={stage.name}>
              {i > 0 && (
                <div className="hero-link" style={{ "--delay": `${(i - 0.6) * STAGE_SECONDS}s` }} />
              )}
              <div className="hero-stage">
                <div className="hero-node" style={{ "--delay": `${i * STAGE_SECONDS}s` }}>{stage.icon}</div>
                {stage.name}
              </div>
            </Fragment>
          ))}
        </div>

        <div className="hero-report">
          <div className="hero-report-head">
            <div className="hero-report-title">Northwind Q3 results</div>
            <div className="hero-report-tag">Sample report</div>
          </div>
          <table>
            <thead>
              <tr><th>Metric</th><th>Q2</th><th>Q3</th><th>Change</th></tr>
            </thead>
            <tbody>
              {ROWS.map((row) => (
                <tr key={row[0]}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>
              ))}
            </tbody>
          </table>
          <p><strong>Revenue grew faster than cost.</strong> The PDF and the spreadsheet agree on both figures.</p>
        </div>
      </div>
    </div>
  );
}
