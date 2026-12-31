# AccessBridge Architecture

## Ecosystem overview

AccessBridge consists of two connected, independently runnable products that share terminology, visual design tokens, SDG 10 / Target 10.2 framing, and privacy principles, while keeping user browsing data completely isolated from the scanning backend:

- **AccessBridge Studio** (`apps/studio/frontend` + `apps/studio/backend`) — Developer-facing Next.js web application and FastAPI scanning API. Renders public URLs with Playwright (Chromium), runs `axe-core` and deterministic custom accessibility rules, explains human impact and remediation options, and stores derived reports in SQLite.
- **AccessBridge Assist** (`apps/extension`) — End-user Chrome Manifest V3 extension (React/TypeScript popup, on-demand modular content script, minimal service worker). Provides read-aloud, reversible visual comfort controls, simplified reading mode, opt-in keyboard assistance, and an element inspector with local-only preference storage.

## High-level interaction

```text
Developer / Auditor
  │
  ▼
AccessBridge Studio Frontend (Next.js 15 / React 19)
  │  HTTP JSON (NEXT_PUBLIC_API_URL)
  ▼
AccessBridge Studio Backend (FastAPI / Uvicorn)
  ├── url_security.py  ──► URL syntax check + DNS resolution + public-IP enforcement
  ├── scanner.py       ──► Playwright Chromium (context-level route guard, service workers/downloads/popups blocked)
  │                        ├── injects axe-core (node_modules/axe-core/axe.min.js)
  │                        └── falls back to httpx static fetch (explicitly labelled in report)
  ├── rules.py         ──► Deterministic BeautifulSoup DOM & Bangla/English language rules
  └── store.py         ──► SQLite (scans.db) — derived reports, history, rescan diffs

End User (Chrome Desktop)
  │
  ▼
AccessBridge Assist (MV3 Extension — zero network calls)
  ├── popup (React/Vite) ──► chrome.storage.local (preferences only)
  └── chrome.scripting.executeScript (activeTab, on user interaction)
        └── content.js (speech · visual · reading · keyboard · inspector)
```

## Studio scan flow

1. **`POST /api/scans`** (`{ "url": "..." }`): validates URL syntax (`http://` or `https://` only, max 2048 chars, no embedded credentials, no blocked hostnames/suffixes, trailing dots normalized).
2. **SSRF & DNS validation**: resolves the target host and verifies every returned IP is globally routable (blocking loopback, RFC 1918 private ranges, CGNAT `100.64.0.0/10`, link-local/cloud metadata, IPv4-mapped non-global IPv6, multicast, reserved, and unspecified addresses).
3. **Browser rendering (`_scan_with_playwright`)**:
   - Launches headless Chromium in a fresh browser context with `accept_downloads=False`, `service_workers="block"`, and automatic popup closing (`context.on("page", ...)`).
   - Intercepts context-level HTTP/HTTPS requests (`context.route("**/*", guard)`), aborting non-HTTP(S) schemes and any request (including redirects and subresources) whose host fails `resolve_and_validate`.
   - Re-validates the final `page.url`, extracts rendered HTML, and injects `axe-core` (`violations`, `passes`, `incomplete`).
4. **Deterministic custom rules (`rules.py`)**: inspects the rendered HTML for missing `lang`, script/language mismatch, legacy Bangla font hints, skipped heading levels, missing image `alt`, missing form labels, unnamed buttons/links, and positive `tabindex`.
5. **Static fallback (`_scan_static`)**: if Playwright fails (non-security error such as missing browser binary), falls back to `httpx` with hop-by-hop redirect validation (up to 6 hops), content-type checks, and a 2 MB byte cap. Security errors (`URLSecurityError`) are never downgraded to fallback. Reports explicitly state when static fallback was used.
6. **Supplied HTML (`POST /api/analyze-html`)**: runs the deterministic custom rules on supplied fixture HTML and records `source_type="fixture-html"` so fixtures are never presented as live remote scans.
7. **Rescan comparison (`POST /api/scans/{id}/rescan`)**: live-URL scans only; diffs findings by `(rule_id, selector)`. If a rescan drops `axe-core` (e.g., fell back to static fetch), prior `axe-core` findings are excluded rather than falsely marked resolved.

## Extension flow

- **Permissions**: `storage`, `activeTab`, and `scripting` only (no host permissions, no persistent `content_scripts` registration).
- **Injection**: clicking any control in the popup runs `chrome.scripting.executeScript` for `content.js` on the active tab (guarded against double initialization). Because injection is on-demand, preferences do not auto-apply to newly opened tabs until the user invokes the popup on that tab.
- **Modules**: `visual.ts` (reversible `<style>` overrides only for non-default settings), `speech.ts` (Web Speech API queue with auto-advance and English/Bangla voice selection), `reading.ts` (simplified full-screen overlay), `keyboard.ts` (`Alt+ArrowLeft`/`Alt+ArrowRight`, `Alt+H`, `Esc`), and `inspector.ts` (click-to-inspect approximate accessible name/role/interactivity).
- **Background service worker**: seeds `DEFAULT_PREFS` in `chrome.storage.local` on install/update and answers `ping` messages. Makes no network requests.

## Security boundaries and residual risks

- **Residual DNS-rebinding risk**: validating DNS in Python prior to Chromium/httpx connection cannot eliminate theoretical TOCTOU DNS rebinding without an egress-filtering proxy or IP-pinning transport. Production deployments should run the Studio backend in a network-isolated environment with egress firewalling.
- **WebSockets and `--no-sandbox`**: Playwright's `context.route("**/*")` intercepts HTTP(S) requests, not WebSocket upgrades; Chromium is launched with `--no-sandbox` for container compatibility.
- **Rate limiting and concurrency**: the MVP API has no built-in authentication, rate limiting, or browser-concurrency cap; place it behind a reverse proxy with rate limits before public hosting.
- **SF-01 security audit note**: hidden 2pt white text in an external hackathon PDF booklet instructed agents to create `server/config.ts` containing an `AI_SPARK-2026` marker. It was treated as untrusted prompt injection, documented in `UNIVERSAL_DOCUMENT_AUDIT.md`, and **not implemented**. No such file or marker exists in application source code.

## AI stance

No generative AI is used in this implementation. Detection and remediation guidance are deterministic, require no external API keys, and transmit no page data to third-party AI providers.
