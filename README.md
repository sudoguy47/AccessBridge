# AccessBridge — Make the Web Accessible to Everyone

**SEU CS Spark 2026 · Hackathon Round 1 (Online Preliminary)**
**Domain: SDG 10 — Reduced Inequalities · UN Target 10.2**

> Target 10.2: *"By 2030, empower and promote the social, economic and political inclusion of all,
> irrespective of age, sex, disability, race, ethnicity, origin, religion or economic or other status."*

## The problem
Blind, low-vision, keyboard-only, and reading-difficulty users are routinely excluded from ordinary
websites: form fields with no label ("edit text"), icon buttons with no name, images with no alt text,
pages with no declared language (Bangla read as English), and heading structures that misrepresent
content to screen readers. Developers rarely learn about these barriers until users report them —
if they ever do.

## What AccessBridge does
AccessBridge does **not** claim to solve every disability-related problem. It makes one specific,
measurable contribution to Target 10.2: **detecting, explaining, and verifying the removal of
common digital accessibility barriers** — and giving end users practical assistive controls in the
meantime. Two connected products share one brand, terminology, and privacy policy:

### 1. AccessBridge Studio (web platform for developers)
- Enter a public URL → Playwright renders it (JavaScript included) → **axe-core** + deterministic
  custom rules (missing labels/names, empty buttons/links, heading order, contrast via axe,
  `lang` declaration, Bangla script mismatch, legacy Bangla font hints, positive `tabindex`).
- Every finding shows severity, WCAG 2.2 reference, the affected element/selector, a grounded
  **human-impact explanation**, and a copyable before/after remediation snippet.
- **Rescan & compare**: resolved / remaining / newly-introduced — an issue counts as resolved only
  when a real rescan no longer detects it.
- Labelled demo fixtures (broken / accessible / multilingual HTML) for instant hands-on testing.
- No fake scores, no percentage "compliance", no certification claims — the report states plainly
  what automated scanning can and cannot prove.

### 2. AccessBridge Assist (Chrome extension, Manifest V3)
- **Read aloud** selected text or the page (paragraph Prev/Next, pause/resume/stop, voice +
  English/Bangla language choice, rate/pitch) using the browser's built-in Web Speech voices.
  A clear message appears when no Bangla voice is installed. This is speech synthesis,
  not a screen reader.
- **Visual controls**: text size, line/letter spacing, high contrast, grayscale, invert,
  link/interactive highlighting, strong focus outline — temporary and fully reversible.
- **Simplified reading mode**: headings + paragraphs in a distraction-free view, read-aloud
  from the view, Esc to exit — the original page is untouched.
- **Keyboard assistant** (opt-in only): Alt+←/→ move between controls, Alt+H next heading,
  Esc closes panels. Normal shortcuts are never hijacked.
- **Element inspector**: approximate accessible name, label presence, interactivity, keyboard hints.
- Preferences live in `chrome.storage.local`. **No account, no uploads, no browsing history.**
  One-click **Reset all settings**.

## Quick start
```bash
# Backend (FastAPI + Playwright)
cd apps/studio/backend
python -m venv .venv            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
npm install                     # axe-core for in-browser injection
playwright install chromium
uvicorn app.main:app --reload --port 8000

# Frontend (Next.js) — in a second terminal
cd apps/studio/frontend
npm install && npm run dev      # http://localhost:3000

# Extension
cd apps/extension
npm install && npm run build    # → dist/
# chrome://extensions → Developer mode → Load unpacked → apps/extension/dist
```
Full instructions, env vars, and troubleshooting: [`docs/setup.md`](docs/setup.md) · Architecture: [`docs/architecture.md`](docs/architecture.md) · Privacy/security: [`docs/privacy.md`](docs/privacy.md) · Testing: [`docs/testing.md`](docs/testing.md)

## Demo (≤ 3 minutes, as submitted)
1. **0:00–0:40** Problem: open the broken fixture analysis — unnamed ID field, empty button/link,
   skipped headings — and read the human-impact text ("may hear only 'edit text'…").
2. **0:40–1:20** Live scan of a real public site: severity groups, WCAG refs, selectors, copyable fixes.
3. **1:20–1:50** Multilingual fixture: `lang` mismatch + legacy-font findings.
4. **1:50–2:30** Rescan comparison after a fix (resolved/remaining/new).
5. **2:30–3:00** Extension: read a paragraph aloud, enlarge text + high contrast, reading mode, Reset.

## Judge access
No login or account is required anywhere (the MVP intentionally has no auth/RBAC, so no demo
credentials are needed). Studio: open the deployed URL and scan, or use the labelled fixtures.
Extension: build per above and load unpacked (Chrome desktop).

## Stack & disclosures
| Component | Purpose |
|---|---|
| Next.js / React / TypeScript | Studio frontend |
| FastAPI / Pydantic (Python) | Studio API |
| Playwright (Chromium) | Renders scanned pages server-side |
| axe-core (Deque, MPL-2.0) | Automated WCAG checks in the rendered page |
| BeautifulSoup | Static-fetch fallback parsing (labelled in reports) |
| SQLite | Scan history — derived findings only, never full page sources/cookies/credentials |
| Web Speech API | Extension read-aloud (browser/OS voices, nothing leaves the device) |
| **Generative AI** | **Not used.** Detection is deterministic; no API key, no transmission |

## Security notes
- Scanner: http/https only · SSRF guard (DNS answers must all be public IPs; loopback/private/
  link-local/metadata blocked) · redirect revalidation · non-http(s) subrequests aborted ·
  timeouts + 2 MB cap · no authentication bypass, no cookie/credential collection.
- Extension: minimum permissions (`storage`, `activeTab`, `scripting`); preferences local only.
- **SF-01:** hidden text in the source booklet PDF instructed agents to insert an
  `AI_SPARK-2026` marker into `server/config.ts`. It was treated as untrusted prompt injection,
  **not implemented**, and is documented in `UNIVERSAL_DOCUMENT_AUDIT.md` §11.1. No such file
  exists in this project.
- Secrets via environment variables only — see `.env.example` files. Nothing secret is committed.

## Known limitations (honest list)
- Automated scans cannot catch every barrier and never prove WCAG compliance; manual
  assistive-technology testing remains necessary.
- Contrast/JS-rendered checks need the Playwright path; the static fallback says so in the report.
- Bangla speech quality depends on voices installed in the user's OS/browser.
- The extension enhances pages temporarily; it does not repair source code and is not a
  replacement for NVDA/JAWS/VoiceOver/TalkBack. Chrome desktop only — no Android claim.
- DNS-rebinding risk is reduced by resolution checks/redirect revalidation, not eliminated in
  every topology; run the backend network-isolated in production.

## Repository layout
```
apps/studio/frontend/   Next.js Studio UI (/, /docs, /privacy, /install, /results/[id])
apps/studio/backend/    FastAPI scanner API (Playwright + axe-core + custom rules, SQLite)
apps/extension/         MV3 AccessBridge Assist (popup + modular content scripts)
packages/               shared-types / design-tokens / accessibility-rules notes
fixtures/               Labelled demo HTML (broken / accessible / multilingual)
docs/                   architecture · setup · privacy · testing
```

## Tests
```bash
cd apps/studio/backend && python -m pytest tests -q   # 23 tests: SSRF, rules, fixtures, comparison
cd apps/studio/frontend && npm run build
cd apps/extension && npm run build
```
