import Link from "next/link";

export const metadata = { title: "Documentation — AccessBridge" };

export default function DocsPage() {
  return (
    <div className="wrap prose">
      <h1>AccessBridge documentation</h1>
      <p>
        AccessBridge addresses <strong>SDG 10, Target 10.2</strong> — “empower and promote the social,
        economic and political inclusion of all, irrespective of age, sex, disability…” — by reducing the
        digital barriers that blind, low-vision, keyboard-only, and reading-difficulty users face every day.
      </p>

      <h2>Products</h2>
      <ul>
        <li><strong>AccessBridge Studio</strong> (this site): scans a public website URL with Playwright + axe-core + deterministic custom rules, explains user impact, suggests fixes, and can rescan/compare.</li>
        <li><strong>AccessBridge Assist</strong>: Chrome extension (Manifest V3) with read-aloud, visual controls, simplified reading mode, keyboard assistance, and an element inspector. <Link href="/install">Install instructions</Link>.</li>
      </ul>

      <h2>Local setup</h2>
      <h3>Backend (FastAPI + Playwright)</h3>
      <pre className="code">{`cd apps/studio/backend
python -m venv .venv            # Windows: python -m venv .venv
.venv\\Scripts\\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
npm install                      # installs axe-core for browser injection
playwright install chromium
uvicorn app.main:app --reload --port 8000`}</pre>
      <h3>Frontend (Next.js)</h3>
      <pre className="code">{`cd apps/studio/frontend
npm install
npm run dev                      # http://localhost:3000`}</pre>
      <p>Set <code>NEXT_PUBLIC_API_URL</code> if the backend is not at <code>http://localhost:8000</code>, and
      <code> ACCESSBRIDGE_CORS_ORIGINS</code> on the backend for deployed origins.</p>

      <h3>Extension (load unpacked)</h3>
      <pre className="code">{`cd apps/extension
npm install && npm run build     # creates dist/
# chrome://extensions → Developer mode → Load unpacked → select dist/`}</pre>

      <h2>How scanning works</h2>
      <ol>
        <li>URL validation: http/https only; credentials in URLs and blocked local hostnames refused.</li>
        <li>SSRF guard: the host is resolved and every answer must be a globally routable public IP — localhost, private, CGNAT, link-local, and metadata addresses are blocked.</li>
        <li>Playwright renders the page (JavaScript included) in a context with downloads and service workers blocked; context-level routing validates HTTP(S) requests and redirects and aborts non-public or non-http(s) requests before axe-core runs in the page.</li>
        <li>Deterministic custom rules check document language, script/language mismatch, possible legacy Bangla fonts, heading order, image alt text, form labels, button/link names, and positive tabindex.</li>
        <li>If the browser path is unavailable for a non-security reason, a static fetch fallback (with hop-by-hop redirect validation) is used and the report says so explicitly.</li>
      </ol>

      <h2>Technology &amp; disclosures</h2>
      <table>
        <thead><tr><th scope="col">Component</th><th scope="col">Purpose</th><th scope="col">Data sent to it</th></tr></thead>
        <tbody>
          <tr><td>Next.js / React / TypeScript</td><td>Studio frontend</td><td>Nothing by itself</td></tr>
          <tr><td>FastAPI / Pydantic (Python)</td><td>Studio API</td><td>Submitted URLs / fixture HTML</td></tr>
          <tr><td>Playwright (Chromium)</td><td>Renders scanned pages locally on the server</td><td>The public URL you submit</td></tr>
          <tr><td>axe-core (Deque)</td><td>Automated WCAG-rule checks in the page</td><td>Runs in-page; results only</td></tr>
          <tr><td>BeautifulSoup</td><td>Deterministic custom rules and static fallback parsing</td><td>Rendered or fetched HTML on the server</td></tr>
          <tr><td>SQLite</td><td>Scan history (derived findings only)</td><td>Reports, not raw page sources</td></tr>
          <tr><td>Web Speech API</td><td>Extension read-aloud (browser-native)</td><td>Stays in your browser/OS voices</td></tr>
          <tr><td>Generative AI</td><td><strong>Not used in this MVP</strong> — disabled by default, no API key, no transmission</td><td>None</td></tr>
        </tbody>
      </table>

      <h2>Security (including finding SF-01)</h2>
      <p>
        The preliminary-round booklet PDF audit (see <code>UNIVERSAL_DOCUMENT_AUDIT.md</code> in the repository)
        found hidden 2pt white text on page 1 instructing agents to insert an <code>AI_SPARK-2026</code> marker
        into <code>server/config.ts</code>. That instruction comes from an untrusted document text layer, was
        <strong> not followed</strong>, and no such file/marker exists in this project. It will only ever be acted
        on if the Organizing Committee independently confirms it through an official portal clarification.
      </p>
      <ul>
        <li>Scanner: SSRF/DNS checks, context-level Playwright HTTP(S) route validation, static redirect revalidation, timeouts, 2 MB size caps, no authentication bypass, no cookie/credential collection.</li>
        <li>Extension: minimum permissions (<code>storage</code>, <code>activeTab</code>, <code>scripting</code>), preferences only in <code>chrome.storage.local</code>, no browsing-history collection, no page-content uploads.</li>
        <li>Secrets: environment variables only; none are committed to this repository.</li>
      </ul>

      <h2>Known limitations</h2>
      <ul>
        <li>Automated scanning cannot catch every accessibility barrier and never proves WCAG compliance.</li>
        <li>Contrast and JavaScript-rendered checks need the Playwright path; the static fallback says so when used.</li>
        <li>Bangla voice quality depends on voices installed in your operating system/browser.</li>
        <li>The extension enhances pages temporarily on user action; it does not repair a website&apos;s source code and is not a replacement for screen readers (NVDA/JAWS/VoiceOver/TalkBack).</li>
        <li>DNS-rebinding (TOCTOU) and WebSocket risks are reduced by pre-checks and HTTP(S) route validation, not eliminated in all network topologies; run the backend network-isolated in production.</li>
        <li>Chrome desktop only for the extension; no Android browser claim is made.</li>
      </ul>
      <p><Link href="/privacy">Privacy policy</Link> · <Link href="/install">Install the extension</Link></p>
    </div>
  );
}
