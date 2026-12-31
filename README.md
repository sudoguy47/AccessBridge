# AccessBridge

**Practical accessibility diagnostics for developers and privacy-first browsing assistance for users.**

AccessBridge is an open-source accessibility ecosystem with two connected products:

- **[AccessBridge Studio](#accessbridge-studio)** — scans websites and identifies actionable accessibility barriers.
- **[AccessBridge Assist](#accessbridge-assist)** — applies local, reversible reading and visual comfort controls in Chrome.

Built around a shared design language and a clear privacy posture, AccessBridge supports progress toward **United Nations Sustainable Development Goal 10: Reduced Inequalities** and Target 10.2.

> AccessBridge provides diagnostic guidance, not WCAG certification or a complete accessibility audit. Assistive-technology and manual testing remain essential.

## Table of Contents

- [Why AccessBridge](#why-accessbridge)
- [Products](#products)
- [How It Works](#how-it-works)
- [Technology](#technology)
- [Getting Started](#getting-started)
- [Using AccessBridge Assist](#using-accessbridge-assist)
- [Testing](#testing)
- [API](#api)
- [Security and Privacy](#security-and-privacy)
- [Repository Structure](#repository-structure)
- [Limitations](#limitations)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [License](#license)

## Why AccessBridge

Many websites still have barriers that affect people who use screen readers, keyboards, high-contrast displays, or simplified reading interfaces.

Common examples include missing form labels, unnamed buttons and links, skipped heading levels, missing image alternatives, mismatched language metadata, and positive `tabindex` values that disrupt natural focus order.

AccessBridge addresses two parts of the problem:

1. **Developers** can identify detectable barriers and verify fixes through AccessBridge Studio.
2. **Users** can adapt existing webpages immediately with AccessBridge Assist while site owners work toward permanent source-code fixes.

## Products

### AccessBridge Studio

**Location:** [`apps/studio`](apps/studio)

AccessBridge Studio is a full-stack Next.js and FastAPI application for auditing public webpages and supplied HTML fixtures.

- Renders JavaScript pages with Playwright and Chromium.
- Combines `axe-core` with deterministic DOM and Bangla/English language rules.
- Reports severity, WCAG references, affected selectors, element snippets, human impact, and remediation guidance.
- Stores reports in SQLite and compares subsequent scans to identify resolved, remaining, and new findings.
- Provides dedicated result pages and clearly labelled HTML fixture analyses.

### AccessBridge Assist

**Location:** [`apps/extension`](apps/extension)

AccessBridge Assist is a Chrome Manifest V3 extension for immediate, reversible browsing assistance.

- Read aloud with English/Bangla/automatic script detection.
- Adjust text size, line height, letter spacing, contrast, and color filters.
- Simplify the reading view and navigate with opt-in keyboard controls.
- Inspect approximate element roles and accessible names.
- Store preferences locally with no browsing-data transmission.

Assist does not modify a website's source code and is not a replacement for native assistive technologies such as NVDA, JAWS, VoiceOver, or TalkBack.

## How It Works

```text
AccessBridge Studio

Developer / Auditor
        │
        ▼
Next.js frontend
        │
        ▼
FastAPI backend
        ├── URL validation and DNS/IP SSRF protection
        ├── Playwright / Chromium rendering
        ├── axe-core and deterministic custom rules
        └── SQLite reports and rescan comparison

AccessBridge Assist

Chrome user
        │
        ▼
Manifest V3 popup
        │  On-demand injection
        ▼
Local content scripts
        ├── Speech
        ├── Visual controls
        ├── Reading mode
        ├── Keyboard navigation
        └── Element inspector
```

For implementation details, see [`docs/architecture.md`](docs/architecture.md).

## Technology

| Area | Technology |
|---|---|
| Studio frontend | Next.js 15, React 19, TypeScript 5 |
| Studio backend | Python 3.12+, FastAPI, Uvicorn, Pydantic |
| Browser rendering | Playwright for Python and headless Chromium |
| Accessibility checks | `axe-core` and deterministic BeautifulSoup rules |
| Report storage | SQLite |
| Browser extension | Chrome Manifest V3, React, TypeScript, Vite |
| Extension bundling | esbuild |

## Getting Started

### Prerequisites

- Python 3.12+
- Node.js 22+ and npm
- Playwright Chromium
- Google Chrome for extension testing

No API keys or generative-AI services are required.

### Clone the repository

```bash
git clone https://github.com/sudoguy47/AccessBridge.git
cd AccessBridge
```

### Start the Studio backend

```bash
cd apps/studio/backend
python3 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
pip install pytest
npm install
playwright install chromium

uvicorn app.main:app --reload --port 8000
```

Verify the API:

```bash
curl http://localhost:8000/health
```

### Start the Studio frontend

In a second terminal:

```bash
cd apps/studio/frontend
cp .env.example .env.local
npm install
npm run dev
```

Open `http://localhost:3000`.

### Build AccessBridge Assist

In a third terminal:

```bash
cd apps/extension
cp .env.example .env.local
npm install
npm run build
```

Then open `chrome://extensions`, enable **Developer mode**, and choose **Load unpacked** with `apps/extension/dist` as the target.

For complete setup instructions, environment variables, production builds, and troubleshooting, see [`docs/setup.md`](docs/setup.md).

## Using AccessBridge Assist

1. Open a standard `http://` or `https://` page.
2. Click the AccessBridge Assist toolbar icon.
3. Apply a visual, speech, reading, keyboard, or inspection feature.
4. Use **Reset all settings** to remove the active adaptations.

Current controls include:

- Text-to-speech and pause, resume, stop, and paragraph navigation.
- Text size, line height, letter spacing, high contrast, grayscale, and inversion.
- Link and interactive-element highlighting.
- Simplified reading mode.
- Opt-in keyboard focus and heading navigation.
- Approximate element role and accessible-name inspection.

## Testing

Run the backend tests:

```bash
cd apps/studio/backend
.venv/bin/python -m pytest tests -v
```

Run the Studio frontend checks:

```bash
cd apps/studio/frontend
npx tsc --noEmit
npm run build
```

Run the extension checks:

```bash
cd apps/extension
npm run typecheck
npm run build
```

The backend test suite currently includes 23 tests. The smoke-test script and manual verification checklist are documented in [`docs/testing.md`](docs/testing.md).

## API

The local API is available at `http://localhost:8000`. Interactive API documentation is provided by FastAPI at `/docs` and `/redoc`.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | Service health check |
| `POST` | `/api/scans` | Scan a public URL |
| `POST` | `/api/analyze-html` | Analyze supplied HTML |
| `GET` | `/api/scans` | List recent scan summaries |
| `GET` | `/api/scans/{scan_id}` | Retrieve a stored report |
| `POST` | `/api/scans/{scan_id}/rescan` | Rescan a live URL and compare findings |

The API requires no API key for local use. Production deployments should add authentication, rate limiting, and concurrency controls at the network edge.

## Security and Privacy

### Studio

- Validates URL syntax and rejects embedded credentials and blocked hostnames.
- Resolves hostnames and requires every returned IP to be globally routable.
- Applies Playwright request guards to navigation and subresources.
- Explicitly labels static-fallback reports when Chromium cannot be used.
- Stores derived scan reports locally in SQLite.

DNS rebinding and WebSocket coverage are residual risks. Public deployments should use network isolation, egress filtering, TLS, and a reverse proxy.

### Assist

- Uses only `storage`, `activeTab`, and `scripting` permissions.
- Injects content scripts only after user interaction.
- Stores preferences in `chrome.storage.local`.
- Does not collect browsing history or form values.
- Does not transmit page URLs or page content to the Studio backend.

See [`docs/privacy.md`](docs/privacy.md) for the complete policy.

## Repository Structure

```text
apps/
├── extension/             Chrome Manifest V3 browser extension
└── studio/
    ├── backend/           FastAPI, Playwright, rules, and SQLite storage
    └── frontend/          Next.js application and report interface
docs/
├── architecture.md        System architecture
├── privacy.md             Privacy and security policy
├── setup.md               Development and production setup
└── testing.md             Verification procedures
fixtures/                  Canonical broken, accessible, and multilingual HTML
packages/                  Shared conventions and documentation
CONTRIBUTING.md            Contribution guidelines
UNIVERSAL_DOCUMENT_AUDIT.md
                           External prompt-injection audit record
```

## Limitations

- Automated checks cover only a subset of WCAG 2.2.
- Manual assistive-technology testing is required for meaningful-alt-text quality, reading order, keyboard traps, cognitive clarity, and real screen-reader behavior.
- Language and legacy-font rules marked as manual review may produce heuristic false positives or negatives.
- Rescan matching uses `(rule_id, CSS selector)` and can be affected by significant DOM restructuring.
- The extension supports Chrome desktop; Firefox and Chrome for Android are not targeted.
- Bangla speech quality depends on voices installed in the operating system or browser.
- The API is an MVP with no built-in authentication or rate limiting.
- No production deployment configuration or CI workflow is included.

## Documentation

- [`docs/setup.md`](docs/setup.md) — local setup and environment variables
- [`docs/architecture.md`](docs/architecture.md) — system and scanning architecture
- [`docs/privacy.md`](docs/privacy.md) — privacy and security policy
- [`docs/testing.md`](docs/testing.md) — test commands and manual QA checklist
- [`CONTRIBUTING.md`](CONTRIBUTING.md) — contribution workflow

## Contributing

Contributions are welcome. Before opening a pull request:

1. Read [`CONTRIBUTING.md`](CONTRIBUTING.md).
2. Create a focused feature branch.
3. Run the relevant backend, frontend, and extension checks.
4. Preserve honest scope and avoid claiming WCAG certification or complete compliance.
5. Keep Privacy and SSRF protections intact.

## License

No `LICENSE` file is currently included. Until a license is added by the repository maintainers, standard copyright applies and reuse terms are unspecified.

## Acknowledgements

AccessBridge builds on:

- [axe-core](https://github.com/dequelabs/axe-core)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [Playwright](https://playwright.dev/)
- [FastAPI](https://fastapi.tiangolo.com/)
- [Next.js](https://nextjs.org/)
- [React](https://react.dev/)
- [Vite](https://vite.dev/)
- [Web Speech API](https://developer.mozilla.org/docs/Web/API/Web_Speech_API)
- Chrome Extensions Manifest V3 APIs
