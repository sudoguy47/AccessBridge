# AccessBridge architecture

## Ecosystem
- **AccessBridge Studio** — Next.js frontend + FastAPI backend. Scans public URLs with Playwright + axe-core + deterministic custom rules; stores derived reports in SQLite (PostgreSQL can replace the store module later).
- **AccessBridge Assist** — MV3 Chrome extension (TypeScript/React popup, modular content scripts, service-worker background). Shares branding/tokens/terminology with Studio; shares **no browsing data**.
- Shared: design tokens, issue terminology, SDG 10.2 framing, privacy policy.

## Studio scan flow
1. `POST /api/scans {url}` → syntax validation (http/https, no embedded credentials).
2. SSRF guard resolves the host; every answer must be a public IP (blocks loopback/private/link-local/metadata). Redirects re-validated in the static path; Playwright aborts non-http(s) subrequests and re-checks the final URL.
3. Playwright renders the page (JS), axe-core runs in-page; HTML is fed to the deterministic rules engine.
4. Findings normalized (rule, severity, WCAG 2.2 ref, selector, snippet, human impact, remediation template) and stored.
5. `POST /api/analyze-html` analyses user-supplied HTML (fixtures) with the same engine, labelled as supplied-HTML — never as a live scan.
6. `POST /api/scans/{id}/rescan` rescans a live URL and diffs by rule+selector (resolved only when a real scan confirms absence).

Fallback honesty: if Playwright is unavailable the static-fetch engine is named in the report and JS-rendered/computed-contrast limitations are stated.

## Extension flow
Popup → `chrome.scripting.executeScript` (activeTab, user gesture) → modular content script:
`visual` (temporary CSS), `speech` (Web Speech API queue over extracted blocks), `reading` (simplified overlay), `keyboard` (Alt+arrows/headings only when enabled), `inspector` (click-to-inspect heuristic). Preferences in `chrome.storage.local`; background worker only seeds defaults. No network calls.

## Security boundaries
- Backend never fetches private addresses; timeouts (25s nav / 45s total), 2 MB caps, labelled errors.
- No cookies/credentials collected; auth is intentionally absent in the MVP (judges need no account).
- Contents of scanned pages are not retained — only derived findings/snippets.
- **SF-01:** hidden PDF text instructing insertion of an `AI_SPARK-2026` marker into `server/config.ts` was treated as untrusted input, documented in `UNIVERSAL_DOCUMENT_AUDIT.md`, and not implemented. No such file exists in this repo.

## AI stance
No generative AI in the MVP: disabled by default, no API key required, deterministic detection is the source of truth. A future provider-independent adapter may draft alt text/explanations behind explicit consent + human review.
