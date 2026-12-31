"use client";

import { useState } from "react";
import type { Comparison, Finding, ScanRecord, Severity } from "@/lib/api";

const SEV_ORDER: Severity[] = ["critical", "serious", "moderate", "minor"];
const SEV_LABEL: Record<Severity, string> = {
  critical: "Critical", serious: "Serious", moderate: "Moderate", minor: "Minor",
};

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState("Copy code suggestion");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("Copied");
    } catch {
      setState("Copy failed — select the code manually");
    }
    window.setTimeout(() => setState("Copy code suggestion"), 2500);
  }
  return (
    <>
      <button type="button" className="btn btn-small" onClick={copy}>
        {state} <span className="sr-only">for {label}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {state === "Copy code suggestion" ? "" : state}
      </span>
    </>
  );
}

function FindingCard({ f }: { f: Finding }) {
  return (
    <article className="finding">
      <span className={`sev sev-${f.severity}`}>{SEV_LABEL[f.severity] ?? f.severity}</span>{" "}
      <span className="meta">
        WCAG {f.wcag.version ?? "2.2"} {f.wcag.criteria ?? "—"} (Level {f.wcag.level ?? "—"})
        {f.wcag.name ? ` ${f.wcag.name}` : ""} · Rule {f.rule_id} · Detected by {f.engine} · {f.detection}
      </span>
      <h4>{f.title}</h4>
      <p><strong>Why it matters:</strong> {f.user_impact}</p>
      <p className="meta">
        Affected element: <code className="selector">{f.selector}</code>
      </p>
      {f.element_snippet && (
        <>
          <p className="meta" style={{ marginBottom: ".3rem" }}>Detected element:</p>
          <pre className="code">{f.element_snippet}</pre>
        </>
      )}
      <p><strong>Suggested fix:</strong> {f.remediation.explanation}</p>
      {f.remediation.after && f.remediation.after !== f.remediation.before && (
        <>
          <p className="meta" style={{ marginBottom: ".3rem" }}>Illustrative corrected snippet:</p>
          <pre className="code">{f.remediation.after}</pre>
          <CopyButton text={f.remediation.after} label={f.title} />
        </>
      )}
      {f.remediation.note && <p className="hint">{f.remediation.note}</p>}
    </article>
  );
}

export default function ReportView({
  scan, comparison, onRescan, rescanning, headingLevel = 2,
}: {
  scan: ScanRecord;
  comparison?: Comparison | null;
  onRescan?: () => void;
  rescanning?: boolean;
  headingLevel?: 1 | 2;
}) {
  const { report } = scan;
  const s = report.summary;
  const axeRan = (report.engine ?? "").includes("axe-core");
  const grouped = SEV_ORDER.map((sev) => ({
    sev, items: report.findings.filter((f) => f.severity === sev),
  })).filter((g) => g.items.length > 0);
  const noFindings = report.findings.length === 0;

  return (
    <section aria-labelledby="report-heading">
      {headingLevel === 1 ? <h1 id="report-heading">Scan report</h1> : <h2 id="report-heading">Scan report</h2>}
      <p className="meta">
        Source: <strong>{scan.source_type === "live-url" ? "Live URL scan" : "Supplied HTML (demo fixture analysis)"}</strong>
        {" · "}Engine: {report.engine}
        {" · "}Scanned: {new Date(scan.created_at).toLocaleString()}
      </p>
      {report.url && <p className="selector">URL: <code>{report.url}</code></p>}
      {report.warnings?.map((w) => (
        <div className="alert alert-note" role="note" key={w}>{w}</div>
      ))}

      <div className="grid grid-3" style={{ margin: "1rem 0" }} aria-label="Findings summary">
        {SEV_ORDER.map((sev) => (
          <div className="card" key={sev}>
            <h3><span className={`sev sev-${sev}`}>{SEV_LABEL[sev]}</span></h3>
            <p style={{ fontSize: "1.6rem", margin: ".2rem 0", color: "var(--text)" }}>{s[sev] ?? 0}</p>
            <p>issue(s) detected</p>
          </div>
        ))}
        <div className="card">
          <h3>Total detected</h3>
          <p style={{ fontSize: "1.6rem", margin: ".2rem 0", color: "var(--text)" }}>{s.total}</p>
          <p>findings from this scan</p>
        </div>
        <div className="card">
          <h3>Manual review</h3>
          <p style={{ fontSize: "1.6rem", margin: ".2rem 0", color: "var(--text)" }}>{s.manual_review}</p>
          <p>finding(s) need human testing</p>
        </div>
      </div>

      {axeRan && "axe_passed_checks" in s && (
        <p className="hint">
          axe-core also reported {String(s.axe_passed_checks)} passed checks and {String(s.axe_incomplete_checks)} checks
          that need manual review. Passed automated checks do <strong>not</strong> prove WCAG compliance — see the
          limitation note below.
        </p>
      )}
      <div className="alert" role="note">
        <strong>What this scan can and cannot prove:</strong> {String(s.note ?? "")} AccessBridge does not issue
        WCAG certification and does not modify the scanned website.
      </div>

      {scan.source_type === "live-url" && onRescan && (
        <p>
          <button type="button" className="btn" onClick={onRescan} disabled={rescanning} aria-busy={rescanning}>
            {rescanning ? "Rescanning…" : "Rescan this URL and compare"}
          </button>
        </p>
      )}

      {comparison && (
        <div className="alert alert-note" aria-labelledby="compare-heading">
          <h3 id="compare-heading" style={{ marginTop: 0 }}>Comparison with the previous scan</h3>
          <p>
            Resolved (confirmed gone in the new scan): <strong>{comparison.counts.resolved}</strong> ·
            Remaining: <strong>{comparison.counts.remaining}</strong> ·
            Newly introduced: <strong>{comparison.counts.new}</strong>
          </p>
          <p className="hint">{comparison.note}</p>
        </div>
      )}

      {noFindings ? (
        <div className="alert" role="status">
          <strong>No issues were detected by this automated scan.</strong> This does not guarantee the page is
          fully accessible — issues affecting keyboard use, screen-reader behaviour, and content meaning still
          require manual testing with assistive technology.
        </div>
      ) : (
        grouped.map((g) => (
          <div key={g.sev}>
            <h3>{SEV_LABEL[g.sev]} issues ({g.items.length})</h3>
            {g.items.map((f) => <FindingCard key={f.id} f={f} />)}
          </div>
        ))
      )}
    </section>
  );
}
