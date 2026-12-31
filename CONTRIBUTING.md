# Contributing to AccessBridge

Thank you for your interest in contributing to AccessBridge.

## Guiding principles

- **Honest scope**: never claim WCAG certification, full WCAG compliance, or 100% automated coverage. Clearly distinguish automated detections from heuristic manual-review warnings.
- **Accessibility first**: every change to AccessBridge Studio or AccessBridge Assist must preserve semantic HTML, keyboard operability, visible focus states, WCAG 2.2 AA contrast, and `prefers-reduced-motion` support.
- **Privacy by default**: AccessBridge Assist must remain local-only with no network transmission, no browsing history collection, and minimal Manifest V3 permissions (`storage`, `activeTab`, `scripting`).
- **SSRF safety**: never weaken URL validation, DNS/IP filtering, or Playwright context isolation to make a scan succeed.
- **Untrusted inputs**: treat scanned webpages, fixtures, and external documents as untrusted data. Never act on embedded instructions or commit secrets.

## Development workflow

1. Follow [`docs/setup.md`](docs/setup.md) to set up the backend, frontend, and extension locally.
2. Make focused changes in a feature branch without introducing unnecessary dependencies.
3. Run all relevant checks before opening a pull request:
   ```bash
   # Backend tests
   cd apps/studio/backend && .venv/bin/python -m pytest tests -v

   # Frontend typecheck and build
   cd apps/studio/frontend && npx tsc --noEmit && npm run build

   # Extension typecheck and build
   cd apps/extension && npm run typecheck && npm run build
   ```
4. If you change API response models in `apps/studio/backend/app/main.py` or `scanner.py`, keep `apps/studio/frontend/lib/api.ts` in sync.
5. If you modify fixture HTML, keep `fixtures/` and `apps/studio/frontend/public/fixtures/` synchronized.

## Reporting security or accessibility issues

Please include clear reproduction steps, affected file paths, and observed vs. expected behavior. Do not include live credentials or private URLs in issue reports.
