"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import ReportView from "@/components/ReportView";
import { api, type Comparison, type ScanRecord } from "@/lib/api";

type HistoryItem = Omit<ScanRecord, "report">;

const FIXTURES = [
  { label: "Broken page fixture", file: "broken-page.html", note: "Deliberately inaccessible — many issues expected." },
  { label: "Accessible page fixture", file: "accessible-page.html", note: "Accessibly authored — expect few or no findings." },
  { label: "Multilingual fixture", file: "multilingual-page.html", note: "Bangla/English mix — watch the language checks." },
];

export default function Home() {
  const [url, setUrl] = useState("https://example.com");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scan, setScan] = useState<ScanRecord | null>(null);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [backendOk, setBackendOk] = useState<boolean | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const loadHistory = useCallback(async () => {
    try {
      const data = await api.listScans();
      setHistory(data.scans);
    } catch { setHistory([]); }
  }, []);

  useEffect(() => {
    let live = true;
    api.health().then(() => live && setBackendOk(true)).catch(() => live && setBackendOk(false));
    loadHistory();
    return () => { live = false; };
  }, [loadHistory]);

  function present(record: ScanRecord, cmp: Comparison | null) {
    setScan(record);
    setComparison(cmp);
    setError(null);
    loadHistory();
    requestAnimationFrame(() => reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  async function runUrlScan(e: React.FormEvent) {
    e.preventDefault();
    setBusy("url"); setError(null);
    try {
      const res = await api.scanUrl(url.trim());
      present(res.scan, res.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scan failed.");
    } finally { setBusy(null); }
  }

  async function runFixture(file: string, label: string) {
    setBusy(file); setError(null);
    try {
      const res = await fetch(`/fixtures/${file}`);
      const html = await res.text();
      const out = await api.analyzeHtml(html, `demo-fixture://${file}`);
      present(out.scan, out.comparison);
      void label;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fixture analysis failed.");
    } finally { setBusy(null); }
  }

  async function rescan() {
    if (!scan) return;
    setBusy("rescan"); setError(null);
    try {
      const res = await api.rescan(scan.id);
      present(res.scan, res.comparison);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Rescan failed.");
    } finally { setBusy(null); }
  }

  async function openHistory(id: string) {
    setBusy(`open-${id}`); setError(null);
    try {
      const res = await api.getScan(id);
      present(res.scan, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load that scan.");
    } finally { setBusy(null); }
  }

  return (
    <div className="wrap">
      <div className="hero">
        <p className="eyebrow">SDG 10 · Target 10.2 · Digital inclusion</p>
        <h1>Make the Web Accessible to Everyone.</h1>
        <p className="lede">
          Empowering people to browse independently and helping developers remove digital accessibility
          barriers — with honest, deterministic scanning, not inflated compliance claims.
        </p>
        <div className="cta-row">
          <a className="btn btn-primary" href="#scanner">Try Accessibility Scanner</a>
          <Link className="btn" href="/install">Get Browser Extension</Link>
        </div>
      </div>

      <section className="block" aria-labelledby="pathways-heading">
        <h2 id="pathways-heading">Two ways AccessBridge helps</h2>
        <div className="grid grid-2">
          <div className="card">
            <h3>For people who browse</h3>
            <p>
              <strong>AccessBridge Assist</strong> is a Chrome extension with read-aloud, text and
              contrast controls, a simplified reading mode, and keyboard focus assistance.
            </p>
            <p><Link href="/install">Install the extension</Link> — no account, nothing leaves your browser.</p>
          </div>
          <div className="card">
            <h3>For people who build websites</h3>
            <p>
              <strong>AccessBridge Studio</strong> opens your public website in a real browser, runs
              axe-core plus language-aware checks, and explains each issue in terms of human impact.
            </p>
            <p><a href="#scanner">Scan a website</a> or <Link href="/docs">read the documentation</Link>.</p>
          </div>
        </div>
      </section>

      <section className="block" id="scanner" aria-labelledby="scanner-heading">
        <h2 id="scanner-heading">Scan a public website</h2>
        <p className="sub">
          The scanner renders the page with Playwright, runs axe-core and deterministic custom rules
          (missing labels, empty buttons/links, heading order, language declaration, Bangla script and
          font checks), and explains every finding. Private/localhost addresses are blocked for security,
          and automated scanning cannot catch every barrier — manual assistive-technology testing still matters.
        </p>
        {backendOk === false && (
          <div className="alert alert-error" role="alert">
            The Studio backend is not reachable right now. Locally, start it with
            <code> uvicorn app.main:app --port 8000</code> from <code>apps/studio/backend</code> (see <Link href="/docs">Documentation</Link>).
            Scans below will fail until it is running.
          </div>
        )}
        <form className="scan-form" onSubmit={runUrlScan}>
          <div className="grow">
            <label className="field" htmlFor="scan-url">Website URL to scan</label>
            <input id="scan-url" name="url" type="url" required inputMode="url"
                   autoComplete="off" placeholder="https://example.com"
                   value={url} onChange={(e) => setUrl(e.target.value)}
                   aria-describedby="scan-url-hint" />
            <p className="hint" id="scan-url-hint">Public http(s) pages only. Login-walled and local/private addresses are refused.</p>
          </div>
          <button className="btn btn-primary" type="submit" disabled={busy !== null} aria-busy={busy === "url"}>
            {busy === "url" ? "Scanning…" : "Scan website"}
          </button>
        </form>

        <div aria-live="polite" role="status" className="sr-only">
          {busy ? "Scan in progress, please wait." : scan ? "Scan complete. Report is shown below." : ""}
        </div>
        {error && <div className="alert alert-error" role="alert"><strong>Scan failed.</strong> {error}</div>}

        <h3 style={{ marginTop: "2rem" }}>Or analyse a labelled demo fixture</h3>
        <p className="sub">
          These are real analyses of the supplied HTML files — clearly labelled, and never presented as
          live scans of a remote website.
        </p>
        <div className="grid grid-3">
          {FIXTURES.map((f) => (
            <div className="card" key={f.file}>
              <h4>{f.label}</h4>
              <p>{f.note}</p>
              <button type="button" className="btn btn-small" disabled={busy !== null}
                      onClick={() => runFixture(f.file, f.label)} aria-busy={busy === f.file}>
                {busy === f.file ? "Analysing…" : `Analyse ${f.label.replace(" fixture", "")}`}
              </button>
            </div>
          ))}
        </div>
      </section>

      <div ref={reportRef}>
        {scan && <ReportView scan={scan} comparison={comparison} onRescan={rescan} rescanning={busy === "rescan"} />}
      </div>

      <section className="block" aria-labelledby="history-heading">
        <h2 id="history-heading">Recent scans</h2>
        {history.length === 0 ? (
          <p className="sub">No scans yet in this session&apos;s backend. Run a scan above and it will appear here.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <caption className="sr-only">Recent AccessBridge scans stored by the backend</caption>
              <thead><tr><th scope="col">When</th><th scope="col">Source</th><th scope="col">URL / fixture</th><th scope="col">Engine</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td>{new Date(h.created_at).toLocaleString()}</td>
                    <td>{h.source_type === "live-url" ? "Live URL" : "Demo fixture"}</td>
                    <td className="selector"><code>{h.url ?? "—"}</code></td>
                    <td>{h.engine ?? "—"}</td>
                    <td><button type="button" className="btn btn-small" disabled={busy !== null}
                                aria-label={`View report for ${h.url ?? h.id}`}
                                onClick={() => openHistory(h.id)}>View report</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="block" aria-labelledby="how-heading">
        <h2 id="how-heading">How it works</h2>
        <div className="grid grid-3">
          <div className="card"><h3>1. Render</h3><p>Playwright loads your public page in a real Chromium browser, including JavaScript-rendered content.</p></div>
          <div className="card"><h3>2. Detect</h3><p>axe-core plus deterministic rules check names, labels, headings, language, images, contrast, and more.</p></div>
          <div className="card"><h3>3. Explain &amp; fix</h3><p>Each finding is translated into user impact with a concrete, copyable remediation — then rescan to verify.</p></div>
        </div>
      </section>

      <section className="block" aria-labelledby="principles-heading">
        <h2 id="principles-heading">Principles we will not bend</h2>
        <ul>
          <li>No fake scores, testimonials, or fabricated scan results on this page.</li>
          <li>No WCAG certification claims — automation finds some barriers, never all of them.</li>
          <li>Privacy by default: the extension never sends page content anywhere; Studio stores only derived findings.</li>
          <li>AI is optional, disabled by default, and never the source of detection.</li>
        </ul>
      </section>
    </div>
  );
}
