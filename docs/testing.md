# Testing & QA

## Automated (implemented)
Backend (`apps/studio/backend/tests/test_accessbridge.py`, 23 tests):
- SSRF: blocked IP classes (loopback/private/link-local/metadata/IPv6), unsafe schemes, credential-bearing URLs, DNS answers containing private IPs, public answers allowed.
- Deterministic rules against labelled fixtures: broken fixture triggers DOC-LANG/HEADING-ORDER/IMG-ALT/FORM-LABEL/BUTTON-NAME/LINK-NAME/TABINDEX; accessible fixture is clean; multilingual fixture triggers LANG-MISMATCH + LEGACY-FONT.
- Every finding carries user impact + remediation + WCAG ref; store comparison marks resolved only after a clean rescan.

Run: `cd apps/studio/backend && python -m pytest tests -q`
Builds: frontend `npm run build`; extension `npm run build` (typecheck + Vite + esbuild bundles).

## Manual checks still required before claiming completion
- Load extension in Chrome; exercise popup by keyboard only; read selection/page aloud in English; test Bangla with/without a Bangla system voice; reset restores page styles.
- Scan a JS-rendered public site and a known-broken public page; confirm axe + custom findings agree with the rendered DOM.
- Studio UI keyboard pass (Tab order, focus visibility), zoom/reflow at 200%, reduced-motion, screen-reader pass (NVDA where available) — the extension popup and Studio pages were built semantically for this, but results must be recorded honestly after testing, not assumed.
- Permission audit: extension builds with `storage`, `activeTab`, `scripting` only.

## Honesty rule
Never report a test as passed unless it was run in this environment and its output seen. Fixture analyses are labelled demo/supplied-HTML, never live scans.
