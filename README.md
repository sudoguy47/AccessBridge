# AccessBridge

**Practical web accessibility diagnostics for developers and privacy-first browsing assistance for end users.**

---

## Overview

AccessBridge is an open-source accessibility ecosystem composed of two connected tools that share a common vocabulary, visual design system, and privacy posture:

- **AccessBridge Studio** — a developer-facing web application and FastAPI scanning service that renders public webpages in headless Chromium, runs `axe-core` alongside deterministic custom accessibility rules (including English and Bangla language checks), explains human impact, suggests remediations, and tracks changes across rescans.
- **AccessBridge Assist** — a Chrome Manifest V3 browser extension that provides local, reversible browsing comfort controls (text-to-speech, typography and contrast adjustments, simplified reading mode, opt-in keyboard assistance, and an element inspector) without sending browsing data to any server.

AccessBridge is scoped honestly: **Studio** helps developers identify and verify fixes for automatically detectable barriers, while **Assist** helps people interact with existing webpages more comfortably. Assist does not repair a website's source code and does not replace native assistive technologies such as NVDA, JAWS, VoiceOver, or TalkBack. Studio does not issue WCAG certification or claim full automated coverage.

---

## Problem Statement

Many public websites — including civic portals, educational platforms, and everyday services — contain structural barriers that exclude blind, low-vision, keyboard-only, and reading-difficulty users:

- Form controls without programmatic labels (announced only as generic inputs).
- Icon-only buttons and empty links without discernible accessible names.
- Missing alternative text on informative images.
- Skipped heading levels that distort document outlines for screen-reader navigation.
- Missing or mismatched HTML `lang` declarations (for example, Bangla pages declared as English, causing speech engines to mispronounce words) and legacy non-Unicode Bangla fonts that fail copy, search, and speech synthesis.
- Positive `tabindex` values that disrupt natural keyboard focus order.

Developers often do not discover these barriers until users report them, while affected users still need immediate ways to read and navigate inaccessible sites today.

## Why Accessibility Matters

Digital accessibility is foundational to equal participation in public services, education, employment, and civic information. Fixing semantic structure, keyboard operability, contrast, and language metadata at the source benefits assistive-technology users permanently, improves usability across devices, and reduces exclusion caused by avoidable engineering defects.

## SDG 10 and Target 10.2 Alignment

AccessBridge aligns with **United Nations Sustainable Development Goal 10 (Reduced Inequalities)** and specifically **Target 10.2**:

> *"By 2030, empower and promote the social, economic and political inclusion of all, irrespective of age, sex, disability, race, ethnicity, origin, religion or economic or other status."*

AccessBridge makes a focused, measurable contribution to Target 10.2 by lowering the barrier for developers to detect, understand, and verify the removal of common web accessibility defects, while providing privacy-preserving reading and visual controls for end users navigating websites that have not yet been fixed.

---

## AccessBridge Ecosystem

### AccessBridge Studio

AccessBridge Studio (`apps/studio/`) is a full-stack web application (Next.js frontend + FastAPI backend) for inspecting public web pages and demonstration fixtures:

- Renders live JavaScript-driven pages server-side using Playwright (Chromium).
- Executes `axe-core` inside the rendered document and runs a deterministic BeautifulSoup rule suite.
- Maps each finding to a severity level, WCAG 2.2 criterion reference (when applicable), CSS selector, element snippet, plain-language human-impact description, and remediation guidance.
- Persists derived scan reports in SQLite so teams can inspect scan history and compare rescans (`resolved`, `remaining`, and `new` findings).
- Ships three clearly labelled HTML demonstration fixtures (`broken-page.html`, `accessible-page.html`, `multilingual-page.html`) that are explicitly stored and displayed as supplied-HTML analyses, never as live remote scans.

### AccessBridge Assist

AccessBridge Assist (`apps/extension/`) is a Chrome desktop Manifest V3 extension designed for local, reversible page adaptation:

- Requests only `storage`, `activeTab`, and `scripting` permissions.
- Injects its content script into the active tab strictly on user interaction from the popup.
- Stores preferences solely in `chrome.storage.local` and makes zero network requests.
- Offers text-to-speech, visual display controls, simplified reading mode, an opt-in keyboard assistant, an element inspector, and a one-click reset.

### How Both Products Work Together

| Perspective | Product | Role in the Ecosystem |
|---|---|---|
| **Long-term fix at the source** | AccessBridge Studio | Identifies detectable accessibility barriers on public websites, translates technical findings into human impact, provides remediation guidance, and verifies improvements via rescan comparison. |
| **Immediate user support** | AccessBridge Assist | Gives individuals temporary, reversible reading, speech, visual, and keyboard controls on web pages they visit today, with a direct footer link to AccessBridge Studio for developers who want to audit a site. |

The two products share visual design tokens and accessibility terminology, while keeping browsing data completely separated: AccessBridge Assist never transmits page URLs or page content to AccessBridge Studio.

---

## Key Features

### AccessBridge Studio

- **Live URL scanning** with SSRF validation, DNS public-IP enforcement, and Playwright Chromium rendering for JavaScript-driven sites.
- **Dual detection engines**: in-page `axe-core` checks combined with 9 deterministic custom rules (including Bangla/English language and legacy font heuristics).
- **Explicit static fallback**: if Playwright is unavailable for a non-security reason, falls back to `httpx` static fetch and labels the report clearly so JS-rendered and computed-contrast limitations are never hidden.
- **Grounded finding reports**: severity grouping (`critical`, `serious`, `moderate`, `minor`), WCAG 2.2 references, affected CSS selectors, element snippets, human-impact explanations, and copyable remediation snippets (where deterministic templates exist).
- **Scan history and rescan comparison**: SQLite persistence (`scans.db`), dedicated permalink pages (`/results/[id]`), and diffing between live rescans that avoids falsely marking `axe-core` findings resolved if a rescan fell back to static fetch.
- **Labelled demonstration fixtures**: instant analysis of broken, accessible, and multilingual HTML fixtures via `POST /api/analyze-html`.
- **Built-in documentation pages**: `/docs`, `/privacy`, and `/install`.

### AccessBridge Assist

- **Read aloud (Web Speech API)**: read selected text or extracted page blocks, pause/resume/stop, paragraph auto-advance, manual previous/next paragraph controls, voice selection, English/Bangla/auto script detection, and speed/pitch sliders. Surfaces an explicit warning when no Bangla OS voice is available.
- **Visual comfort controls**: text scaling (80%–160%), line height (1.2–2.2), letter spacing (0–4 px), high contrast, grayscale, color inversion, link highlighting, interactive-element highlighting, and strong `:focus-visible` outline — applied only when changed from defaults and cleanly removed on reset.
- **Simplified reading mode**: extracts main headings and paragraphs into a distraction-free overlay with built-in read-aloud and `Esc` to exit.
- **Opt-in keyboard assistant**: `Alt+Right` / `Alt+Left` to step across visible focusable controls, `Alt+H` to cycle sequentially through headings, and `Esc` to close panels.
- **Element inspector**: click any page element to view its tag, approximate role, approximate accessible name, interactivity status, and keyboard hint (explicitly noted as an approximation, not native screen-reader output).
- **Privacy-first persistence**: preferences saved only in `chrome.storage.local` with one-click **Reset all settings**.

---

## System Architecture

```text
Developer / Auditor
  │
  ▼
AccessBridge Studio Frontend (Next.js 15 / React 19 / TypeScript)
  │  HTTP JSON (NEXT_PUBLIC_API_URL)
  ▼
AccessBridge Studio Backend (FastAPI / Uvicorn / Python 3.12)
  ├── url_security.py  ──► URL syntax validation + DNS resolution + public-IP checks
  ├── scanner.py       ──► Playwright Chromium (fresh context, downloads & SW blocked,
  │                        context-level HTTP(S) SSRF route guard, axe-core injection)
  │                        └── httpx static fallback (hop-by-hop redirect validation)
  ├── rules.py         ──► Deterministic BeautifulSoup DOM & Bangla/English rules
  └── store.py         ──► SQLite (scans.db) — reports, history, rescan comparison

End User (Google Chrome Desktop)
  │
  ▼
AccessBridge Assist (Chrome MV3 Extension — zero network calls)
  ├── popup (React 19 / Vite) ──► chrome.storage.local (accessbridge_prefs)
  └── chrome.scripting.executeScript (activeTab on user action)
        └── content.js (speech · visual · reading · keyboard · inspector)
```

For full architectural details, see [`docs/architecture.md`](docs/architecture.md).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend (Studio)** | Next.js 15 (`^15.3.0`), React 19 (`^19.1.0`), TypeScript 5 (`^5.8.0`), plain CSS custom properties |
| **Backend (Studio API)** | Python 3.12+, FastAPI (`>=0.115`), Uvicorn (`>=0.30`), Pydantic v2 (`>=2.7`), `httpx` (`>=0.27`), BeautifulSoup 4 (`>=4.12`) |
| **Browser Automation** | Playwright for Python (`>=1.44`) driving headless Chromium |
| **Accessibility Engine** | `axe-core` (`^4.10.2`, Deque Systems) + custom deterministic Python DOM/language rules |
| **Browser Extension (Assist)** | Chrome Manifest V3, React 19 (`^19.1.0`), TypeScript 5 (`^5.8.0`), Web Speech API (`window.speechSynthesis`), `chrome.storage.local`, `chrome.scripting` |
| **Database** | SQLite 3 (Python standard library `sqlite3`, default file `apps/studio/backend/scans.db`) |
| **Testing** | `pytest` (23 backend tests in `tests/test_accessbridge.py`), FastAPI `TestClient` smoke script (`smoke_test.py`), TypeScript `tsc --noEmit` |
| **Build & Bundling** | Next.js (`next build` / `next start`), Vite 6 (`^6.3.0`) + `@vitejs/plugin-react` for extension popup, `esbuild` (`^0.25.0`) for extension content/background IIFE bundles |

*Note: Generative AI is not used anywhere in this repository. No deployment manifests (Dockerfile, CI workflows, or cloud configs) are included.*

---

## Repository Structure

```text
AccessBridge/
├── apps/
│   ├── extension/                      # AccessBridge Assist (Chrome MV3 extension)
│   │   ├── public/                     # manifest.json and 16/48/128 PNG icons
│   │   ├── scripts/build-scripts.mjs   # esbuild bundler for content.js & background.js
│   │   ├── src/
│   │   │   ├── background/background.ts
│   │   │   ├── content/                # content.ts, speech.ts, visual.ts, reading.ts, keyboard.ts, inspector.ts
│   │   │   ├── popup/                  # App.tsx, main.tsx, popup.css
│   │   │   └── shared/types.ts         # Prefs, DEFAULT_PREFS, ContentRequest types
│   │   ├── .env.example
│   │   ├── package.json
│   │   ├── popup.html
│   │   ├── tsconfig.json
│   │   └── vite.config.ts
│   └── studio/
│       ├── backend/                    # AccessBridge Studio FastAPI backend
│       │   ├── app/
│       │   │   ├── main.py             # FastAPI routes & CORS middleware
│       │   │   ├── scanner.py          # Playwright + axe-core + httpx fallback + normalization
│       │   │   ├── rules.py            # 9 deterministic accessibility & Bangla/English rules
│       │   │   ├── store.py            # SQLite persistence & rescan diffing
│       │   │   └── url_security.py     # URL syntax & DNS/IP SSRF guards
│       │   ├── tests/test_accessbridge.py
│       │   ├── .env.example
│       │   ├── package.json            # Installs axe-core for browser injection
│       │   ├── requirements.txt
│       │   └── smoke_test.py
│       └── frontend/                   # AccessBridge Studio Next.js 15 frontend
│           ├── app/
│           │   ├── docs/page.tsx       # /docs
│           │   ├── install/page.tsx    # /install
│           │   ├── privacy/page.tsx    # /privacy
│           │   ├── results/[id]/page.tsx # /results/[id]
│           │   ├── globals.css         # Design tokens & dark-first theme
│           │   ├── layout.tsx          # Shared shell, skip link, header/footer
│           │   └── page.tsx            # / (landing, scanner form, fixtures, history)
│           ├── components/ReportView.tsx
│           ├── lib/api.ts              # Typed API client
│           ├── public/fixtures/        # Static copy of demo fixtures for browser fetch
│           ├── .env.example
│           ├── next.config.mjs
│           ├── package.json
│           └── tsconfig.json
├── docs/                               # Detailed documentation
│   ├── architecture.md
│   ├── privacy.md
│   ├── setup.md
│   └── testing.md
├── fixtures/                           # Canonical demo HTML fixtures
│   ├── accessible-page.html
│   ├── broken-page.html
│   └── multilingual-page.html
├── packages/                           # Documentation notes for shared conventions
│   ├── accessibility-rules/README.md
│   ├── design-tokens/README.md
│   └── shared-types/README.md
├── CONTRIBUTING.md
├── README.md
└── UNIVERSAL_DOCUMENT_AUDIT.md         # External document audit record (including SF-01)
```

---

## How the Scanning Pipeline Works

1. **Syntax validation (`url_security.py`)**: requires `http://` or `https://`, rejects URLs over 2048 characters, strips trailing hostname dots, rejects embedded credentials, and blocks local/internal hostnames (`localhost`, `metadata.google.internal`, `.local`, `.internal`, etc.) and bare non-global IP literals.
2. **DNS resolution check (`url_security.py`)**: resolves the hostname via `socket.getaddrinfo` and ensures **every** returned address is globally routable (blocking loopback, RFC 1918 private, CGNAT `100.64.0.0/10`, link-local/cloud metadata `169.254.169.254`, IPv4-mapped non-global IPv6, multicast, reserved, and unspecified addresses).
3. **Headless browser rendering (`scanner.py`)**: opens the URL in a fresh Playwright Chromium context (`accept_downloads=False`, `service_workers="block"`, popup pages automatically closed). Context-level request routing (`context.route("**/*", guard)`) blocks non-HTTP(S) schemes and validates every HTTP(S) request host (including redirects and subresources) against `resolve_and_validate`. Navigation timeout is 25 seconds; total Playwright scan timeout is 45 seconds.
4. **In-page `axe-core` execution**: injects `node_modules/axe-core/axe.min.js` into the rendered page and runs `axe.run(document, { resultTypes: ['violations', 'passes', 'incomplete'] })`.
5. **Deterministic custom rules (`rules.py`)**: parses the rendered HTML with BeautifulSoup to evaluate structural and Bangla/English language rules.
6. **Honest static fallback**: if Playwright fails due to a non-security error (such as missing Chromium), `_scan_static` fetches the page via `httpx` with hop-by-hop redirect validation (up to 6 hops), HTML content-type verification, and a 2 MB streaming byte limit. `URLSecurityError` exceptions are never downgraded to fallback.
7. **Persistence (`store.py`)**: saves derived findings and metadata to SQLite and returns the report.

## How Accessibility Findings Are Generated

Each finding is normalized into a structured object containing `id`, `rule_id`, `title`, `severity`, `wcag` (`version`, `criteria`, `level`, `name`), `detection` (`automatic` or `manual`), `selector`, `element_snippet` (truncated to 300 characters), `description`, `user_impact`, `remediation`, and `engine` (`axe-core` or `custom`).

| Rule ID | Check | WCAG 2.2 Ref | Detection Classification |
|---|---|---|---|
| `DOC-LANG-001` | Missing `lang` on `<html>` | 3.1.1 (A) | Automatic |
| `LANG-MISMATCH-001` | Declared `lang` vs. visible Bangla/Latin script majority | 3.1.1 (A) | Manual review (heuristic) |
| `LEGACY-FONT-001` | Legacy non-Unicode Bangla font name hints in CSS | 1.3.1 (A) | Manual review (heuristic) |
| `HEADING-ORDER-001` | Skipped heading levels (e.g., `h1` → `h3`) | 1.3.1 (A) | Automatic |
| `IMG-ALT-001` | `<img>` missing `alt` (excluding `role="presentation"/"none"` and `aria-hidden="true"`) | 1.1.1 (A) | Automatic |
| `FORM-LABEL-001` | `<input>`, `<select>`, `<textarea>` without accessible name | 1.3.1 (A) | Automatic |
| `BUTTON-NAME-001` | `<button>` without accessible name | 4.1.2 (A) | Automatic |
| `LINK-NAME-001` | `<a href>` without discernible text | 2.4.4 (A) | Automatic |
| `TABINDEX-001` | Positive `tabindex` (`> 0`) | 2.4.3 (A) | Automatic |
| `axe:*` | Automated violations from `axe-core` (e.g., color contrast, landmarks, ARIA) | Mapped from axe tags | Automatic |

*Note: Heuristic rules (`LANG-MISMATCH-001`, `LEGACY-FONT-001`) are explicitly classified as `manual` review items rather than confirmed WCAG failures. Deterministic before/after code snippets are generated for custom rules; `axe-core` findings provide remediation guidance and the detected element snippet without inventing automatic code patches.*

## How the Extension Assists Users

AccessBridge Assist runs entirely inside the user's Chrome browser:

1. Clicking the toolbar icon opens the React popup (`popup.html`) and loads saved settings from `chrome.storage.local`.
2. When the user activates a control, the popup injects `content.js` into the active tab via `chrome.scripting.executeScript` and sends a typed message (`apply-prefs`, `speech`, `open-reading-mode`, `toggle-inspector`, `reset-prefs`, etc.).
3. Modular content handlers apply reversible CSS overrides (`visual.ts`), queue Web Speech utterances (`speech.ts`), render a simplified reading overlay (`reading.ts`), attach opt-in keyboard shortcuts (`keyboard.ts`), or display the click-to-inspect overlay (`inspector.ts`).
4. Clicking **Reset all settings** removes injected styles, closes overlays, stops speech, and restores default preferences.

---

## Installation Prerequisites

- **Python** 3.12 or later
- **Node.js** 22 or later and **npm**
- **Chromium** (installed via `playwright install chromium`)
- **Google Chrome** desktop (for loading and using AccessBridge Assist)

---

## Local Development Setup

Clone the repository first:

```bash
git clone https://github.com/sudoguy47/AccessBridge.git
cd AccessBridge
```

### 1. Backend Setup

```bash
cd apps/studio/backend
python3 -m venv .venv
source .venv/bin/activate        # Windows PowerShell: .venv\Scripts\Activate.ps1

pip install -r requirements.txt
pip install pytest               # optional: needed to run the backend test suite
npm install                      # installs axe-core for Playwright injection
playwright install chromium

uvicorn app.main:app --reload --port 8000
```

Verify the API is running:

```bash
curl http://localhost:8000/health
```

### 2. Studio Frontend Setup

In a second terminal:

```bash
cd apps/studio/frontend
cp .env.example .env.local       # optional; defaults NEXT_PUBLIC_API_URL to http://localhost:8000
npm install
npm run dev                      # starts Next.js dev server at http://localhost:3000
```

### 3. Extension Setup

In a third terminal:

```bash
cd apps/extension
cp .env.example .env.local       # optional; defaults VITE_STUDIO_URL to http://localhost:3000
npm install
npm run build                    # typechecks + builds popup, content.js, background.js -> dist/
```

---

## Environment Variable Configuration

Every sub-application includes a `.env.example` template. No secrets or third-party API keys are required.

| Component | Variable | Default | Description |
|---|---|---|---|
| Studio Backend | `ACCESSBRIDGE_CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated origins allowed by FastAPI CORS middleware |
| Studio Backend | `ACCESSBRIDGE_DB` | `apps/studio/backend/scans.db` | SQLite database file path (blank falls back to default) |
| Studio Frontend | `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL of the Studio backend API |
| Assist Extension | `VITE_STUDIO_URL` | `http://localhost:3000` | Build-time URL linked by "Open AccessBridge Studio" in the popup footer |

---

## Running Tests

### Backend Unit, SSRF, Rule, and Comparison Tests

```bash
cd apps/studio/backend
.venv/bin/python -m pytest tests -v
```

### Backend API and Live Playwright + axe-core Smoke Test

```bash
cd apps/studio/backend
ACCESSBRIDGE_DB=/tmp/accessbridge-smoke.db .venv/bin/python smoke_test.py
rm -f /tmp/accessbridge-smoke.db
```

### Frontend Typecheck

```bash
cd apps/studio/frontend
npx tsc --noEmit
```

*(Note: ESLint is not configured in `apps/studio/frontend`; `npm run lint` launches the interactive Next.js ESLint setup prompt.)*

### Extension Typecheck

```bash
cd apps/extension
npm run typecheck
```

---

## Building for Production

Development servers (`uvicorn --reload`, `next dev`) should not be used in production.

### Studio Backend

Run Uvicorn (or Gunicorn with Uvicorn workers) behind a TLS reverse proxy with rate limiting, concurrency limits, and outbound network isolation blocking private/metadata IP ranges:

```bash
cd apps/studio/backend
ACCESSBRIDGE_CORS_ORIGINS="https://your-studio-domain.example" \
ACCESSBRIDGE_DB="/var/lib/accessbridge/scans.db" \
.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Studio Frontend

```bash
cd apps/studio/frontend
NEXT_PUBLIC_API_URL="https://your-api-domain.example" npm run build
npm run start
```

### AccessBridge Assist Extension

```bash
cd apps/extension
VITE_STUDIO_URL="https://your-studio-domain.example" npm run build
```

Production build output is written to `apps/extension/dist/`.

---

## Loading the Chrome Extension

1. Build the extension (`cd apps/extension && npm run build`).
2. Open `chrome://extensions` in Google Chrome (desktop).
3. Enable **Developer mode** in the top-right corner.
4. Click **Load unpacked** and select `apps/extension/dist`.
5. Pin **AccessBridge Assist** to the toolbar and open it on any standard `http://` or `https://` page.

---

## API Documentation

Base URL (local default): `http://localhost:8000`. FastAPI interactive OpenAPI docs are available locally at `/docs` and `/redoc`.

| Method | Endpoint | Request Body / Params | Success Response | Error Codes |
|---|---|---|---|---|
| `GET` | `/health` | — | `200` `{"ok": true, "service": "accessbridge-studio", "version": "0.1.0"}` | — |
| `POST` | `/api/scans` | `{"url": "https://example.com"}` (4–2048 chars) | `200` `{"scan": ScanRecord, "comparison": null}` | `400` (SSRF/invalid URL), `422` (validation/size/HTTP error), `502` (timeout/render failure) |
| `POST` | `/api/analyze-html` | `{"html": "...", "url": "optional"}` (20–2,000,000 chars) | `200` `{"scan": ScanRecord, "comparison": null}` | `422` (validation/size limit) |
| `GET` | `/api/scans` | `?limit=25` (clamped `1..100`) | `200` `{"scans": [ScanSummary, ...]}` | — |
| `GET` | `/api/scans/{scan_id}` | Path param `scan_id` | `200` `{"scan": ScanRecord}` | `404` (`Scan not found.`) |
| `POST` | `/api/scans/{scan_id}/rescan` | Path param `scan_id` (live-URL scans only) | `200` `{"scan": ScanRecord, "comparison": Comparison}` | `400` (non-live scan or SSRF), `404`, `422`, `502` |

---

## Security and Privacy

- **SSRF protections**: URL syntax validation, DNS public-IP enforcement (blocking loopback, RFC 1918 private, CGNAT `100.64.0.0/10`, link-local/metadata, IPv4-mapped non-global IPv6, multicast, reserved, and unspecified addresses), context-level Playwright HTTP(S) request validation, blocked downloads/service workers/popups, and hop-by-hop redirect validation in the static fallback.
- **Residual operator risks**: DNS-rebinding (TOCTOU) between validation and socket connection and WebSocket upgrades (which Playwright's HTTP route interceptor does not intercept) cannot be fully eliminated in application code alone; deploy the Studio backend in a network-isolated environment with egress firewalling and reverse-proxy rate limiting.
- **Extension privacy**: minimal MV3 permissions (`storage`, `activeTab`, `scripting`), local-only `chrome.storage.local` preferences, zero network transmission, and no browsing history or form-value collection.
- **Untrusted document handling (SF-01)**: hidden 2pt white text in an external preliminary-round PDF booklet instructing insertion of an `AI_SPARK-2026` marker into `server/config.ts` was treated as untrusted prompt injection, documented in [`UNIVERSAL_DOCUMENT_AUDIT.md`](UNIVERSAL_DOCUMENT_AUDIT.md), and **not implemented**.

See [`docs/privacy.md`](docs/privacy.md) for the complete privacy and security policy.

---

## Accessibility Standards and Methodology

- Reference standard: **WCAG 2.2 Level AA** (alongside Level A structural criteria).
- Automated scanning combines `axe-core` (for rendered DOM, ARIA, and computed contrast checks) with deterministic custom rules covering core structural barriers and Bangla/English language hygiene.
- Findings clearly distinguish `automatic` detections from `manual` review heuristics (`LANG-MISMATCH-001`, `LEGACY-FONT-001`).
- Automated testing covers only a subset of WCAG 2.2 criteria. Meaningful alt text quality, logical reading order, keyboard traps in complex widgets, cognitive clarity, and real screen-reader behavior require manual testing with assistive technologies.

---

## Known Limitations

- **No WCAG certification**: automated scans cannot detect every accessibility barrier and never prove WCAG compliance.
- **Duplicate overlapping findings in Playwright mode**: when both `axe-core` and custom rules run on a live page, overlapping checks (e.g., `axe:image-alt` and `IMG-ALT-001`) can appear under both engines because custom rule IDs and BeautifulSoup selectors differ from `axe-core` rule IDs and selectors.
- **Bangla font heuristic false positives**: `LEGACY-FONT-001` matches substring font hints in CSS (including some modern Unicode Bangla font names such as `SolaimanLipi` or `SiyamRupali`), so it is marked `manual` review rather than an automatic violation.
- **Rescan matching sensitivity**: rescan comparison matches findings by `(rule_id, selector)`; DOM restructuring that changes CSS selectors (`:nth-of-type`) can report an unchanged barrier as resolved + newly introduced.
- **Frontend dependency advisories**: `npm audit` on `apps/studio/frontend` reports 2 advisories (1 moderate, 1 high) in transitive `postcss <=8.5.22` via `next@15.x` (remediation requires a major upgrade to Next.js 16).
- **Extension scope and API limits**:
  - Chrome desktop only (no Android or Firefox claim).
  - On-demand `activeTab` injection means preferences apply to a tab when the user interacts with the popup, rather than automatically on every page load.
  - Bangla text-to-speech depends on Bangla voices installed in the user's OS/browser.
  - Assist is not a replacement for NVDA, JAWS, VoiceOver, or TalkBack.
  - Cross-origin iframes, restricted browser pages (`chrome://`, Chrome Web Store), and closed shadow DOM roots cannot be modified or read by standard content scripts.
  - `Alt+Left` / `Alt+Right` in the opt-in keyboard assistant may conflict with browser Back/Forward history shortcuts when enabled.
- **No built-in API auth or rate limiting**: live scans spawn Chromium processes; production hosting requires an upstream reverse proxy with rate limiting and concurrency controls.

---

## Current Verification Status

| Area | Status | Notes |
|---|---|---|
| Backend unit, SSRF, fixture, and comparison tests (`pytest`) | **Verified (23/23 passed)** | Run in `.venv` on Python 3.12 |
| Backend live API & Playwright + `axe-core` smoke test | **Verified** | Confirmed `/health`, SSRF 400 rejection, all 3 fixtures, and live `playwright+axe-core` scan of `https://example.com` |
| Studio frontend TypeScript check & production build | **Verified** | `npx tsc --noEmit` and `npm run build` pass (5 app routes + `/_not-found`) |
| Studio frontend ESLint (`npm run lint`) | **Not configured** | Interactive Next.js ESLint setup prompt; no ESLint config present |
| Extension TypeScript check & production build | **Verified** | `npm run typecheck` and `npm run build` produce complete `dist/` bundle |
| Automated `axe-core` check on Studio & Assist UI | **Verified** | Checked `/`, `/docs`, `/install`, `/privacy`, and rendered `dist/popup.html` |
| Manual Chrome extension testing (speech, filters, SPAs, reset) | **Not verified** | Requires interactive desktop Chrome + OS speech voices |
| Assistive-technology testing (NVDA, JAWS, VoiceOver, TalkBack) | **Not verified** | Requires manual testing with native screen readers |
| Live production deployment & multi-origin CORS | **Not verified** | Local builds verified only |

See [`docs/testing.md`](docs/testing.md) for exact commands and the manual verification checklist.

---

## Contribution Guidelines

Contributions are welcome. Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) before opening a pull request.

---

## License

No `LICENSE` file is currently present in this repository. Until a license is added by the repository maintainers, standard copyright applies and reuse terms are unspecified.

---

## Acknowledgements and Third-Party Technologies

AccessBridge builds on open-source and web standards work from:

- [axe-core](https://github.com/dequelabs/axe-core) (Deque Systems, MPL-2.0) — automated accessibility rule engine
- [W3C WAI WCAG 2.2](https://www.w3.org/TR/WCAG22/) — Web Content Accessibility Guidelines reference
- [Playwright](https://playwright.dev/) — headless Chromium automation
- [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://www.uvicorn.org/), [Pydantic](https://docs.pydantic.dev/), [BeautifulSoup](https://www.crummy.com/software/BeautifulSoup/), and [HTTPX](https://www.python-httpx.org/)
- [Next.js](https://nextjs.org/), [React](https://react.dev/), [Vite](https://vite.dev/), and [esbuild](https://esbuild.github.io/)
- Browser-native [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) and Chrome Extensions Manifest V3 APIs
