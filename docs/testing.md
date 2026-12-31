# Testing and Verification

## Automated tests and builds

### 1. Studio Backend (`apps/studio/backend`)

- **Unit & deterministic rule suite** (`tests/test_accessbridge.py`, 23 tests):
  - SSRF guards: blocked IP classes (loopback, RFC 1918 private, link-local/metadata, IPv6 loopback/link-local, unspecified), disallowed schemes, embedded credentials, DNS private-IP rejection, public DNS acceptance.
  - Deterministic rules on labelled HTML fixtures (`fixtures/broken-page.html`, `fixtures/accessible-page.html`, `fixtures/multilingual-page.html`).
  - Finding schema integrity (human impact, remediation explanation, WCAG criteria) and rescan diffing (`compare_reports`).
  - Command: `cd apps/studio/backend && .venv/bin/python -m pytest tests -v`
- **Live API & Playwright smoke test** (`smoke_test.py`):
  - Exercises `GET /health`, SSRF rejection (`400`), all three fixture analyses via `POST /api/analyze-html`, a live `playwright+axe-core` scan of `https://example.com`, and `GET /api/scans`.
  - Command: `cd apps/studio/backend && ACCESSBRIDGE_DB=/tmp/ab_smoke.db .venv/bin/python smoke_test.py`

### 2. Studio Frontend (`apps/studio/frontend`)

- **TypeScript typecheck**: `npx tsc --noEmit`
- **Production build**: `npm run build`
  - Produces 5 user-facing routes (`/`, `/docs`, `/install`, `/privacy`, `/results/[id]`) plus Next.js's built-in `/_not-found` route (6 entries in the route table; Next.js reports `Generating static pages (7/7)` including internal error shells).
- **ESLint (`npm run lint`)**: not yet configured (no ESLint config or `eslint` dependency is installed; `next lint` prompts interactively).
- **Automated accessibility check (Playwright + axe-core)**: run against the built frontend (`/`, `/docs`, `/install`, `/privacy`) and rendered extension popup (`apps/extension/dist/popup.html`) after contrast and accessible-name fixes.

### 3. AccessBridge Assist Extension (`apps/extension`)

- **TypeScript typecheck**: `npm run typecheck`
- **Production build**: `npm run build` (`tsc --noEmit && vite build && node scripts/build-scripts.mjs`)
  - Outputs `dist/popup.html`, `dist/assets/*`, `dist/content.js`, `dist/background.js`, `dist/manifest.json`, and icons.
- **Automated unit tests**: none currently implemented for the extension runtime.

## Manual checks still required (not verified in headless CI)

The following require a real desktop Chrome browser, operating system speech voices, or native assistive technologies and remain **unverified** by automated tooling:

- Loading `apps/extension/dist` unpacked in desktop Chrome (`chrome://extensions`) and verifying toolbar popup behavior on real websites (including SPAs, cross-origin iframes, and shadow DOM components).
- Live Web Speech API playback (English and Bangla voices, pause/resume/stop, paragraph auto-advance, and fallback message when no Bangla OS voice is installed).
- Visual comfort sliders, high contrast/grayscale/invert filters, reading mode, keyboard assistant (`Alt+Left`/`Alt+Right`, `Alt+H`, `Esc`), and element inspector on complex production websites.
- Manual keyboard-only navigation pass and 200% zoom/reflow testing across Studio routes and Assist popup.
- Screen-reader testing with NVDA, JAWS, VoiceOver, and TalkBack.
- Live multi-origin deployment verification (CORS, HTTPS, reverse-proxy rate limiting, and network-isolated egress firewalling).

## Verification honesty policy

Never report a check as passing unless it was executed in the current environment and its output observed. Automated checks cannot prove WCAG compliance and never replace manual assistive-technology testing.
