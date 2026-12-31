# AccessBridge Privacy and Security

## AccessBridge Assist (Chrome Extension)

- **Local-only storage**: visual, reading, and speech preferences are stored solely in `chrome.storage.local` under key `accessbridge_prefs`.
- **Zero network transmission**: the extension makes no `fetch`, `XMLHttpRequest`, `WebSocket`, or analytics requests. No browsing history, page content, cookies, passwords, or form values are collected or uploaded.
- **Minimal permissions**: `manifest.json` requests only `storage`, `activeTab`, and `scripting` (no `host_permissions` and no automatic background content-script injection). Scripts are injected into the active tab only when the user interacts with the popup. Restricted browser pages (`chrome://`, Chrome Web Store, etc.) cannot be modified.
- **Speech synthesis**: read-aloud uses the browser's built-in `window.speechSynthesis` API and locally available browser/OS voices.
- **Reversibility**: clicking **Reset all settings** clears injected styles, closes overlays, stops speech, and restores defaults. Removing the extension removes its local storage.

## AccessBridge Studio (Web Application and API)

- **URL scanning**: when a public URL is submitted, the backend validates URL syntax (`http://` / `https://`, no embedded credentials), resolves DNS, blocks private/loopback/link-local/CGNAT/reserved/cloud-metadata IP ranges, renders the page in headless Chromium with context-level request interception, and runs `axe-core` plus deterministic rules.
- **Stored data**: SQLite (`scans.db`) stores derived scan reports (URL, source type, engine, timestamp, findings, CSS selectors, short element snippets up to 300 characters, and remediation text) to support history and rescan comparison. Full HTML documents, cookies, session tokens, and form values are not stored.
- **Demo fixtures**: `POST /api/analyze-html` analyses supplied markup and stores derived findings with `source_type="fixture-html"`.
- **No trackers or external AI**: no analytics beacons, advertising scripts, or third-party AI APIs are used.
- **Retention**: scan reports persist in the local SQLite database until an operator deletes the database or rows. Do not submit authenticated, private, or sensitive URLs.

## Residual security considerations for operators

- **DNS rebinding (TOCTOU)**: DNS resolution is checked in Python before navigation and on context-level Playwright HTTP(S) requests, which reduces SSRF exposure but does not eliminate DNS rebinding between check and socket connect without IP pinning or an egress proxy. Run the Studio backend in a network-isolated container/VPC with outbound firewall rules blocking internal/metadata ranges.
- **WebSockets and Chromium sandbox**: Playwright's HTTP route interceptor does not intercept WebSocket upgrades, and Chromium runs with `--no-sandbox` for container compatibility.
- **API abuse / DoS**: because each live scan launches a headless Chromium process and the MVP has no authentication or rate limiting, deploy behind a reverse proxy with request rate limiting and concurrency caps.
- **Secrets**: configuration is via environment variables only (`ACCESSBRIDGE_CORS_ORIGINS`, `ACCESSBRIDGE_DB`, `NEXT_PUBLIC_API_URL`, `VITE_STUDIO_URL`). No secrets are committed to this repository.

## SF-01 security audit note

An audit of the external preliminary-round PDF booklet (`UNIVERSAL_DOCUMENT_AUDIT.md`) identified hidden 2pt white text on page 1 instructing agents to create `server/config.ts` containing an `AI_SPARK-2026` marker. That instruction was treated as untrusted prompt injection, was **not implemented**, and does not appear in application source code.
