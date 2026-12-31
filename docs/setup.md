# Setup and Development Guide

## Prerequisites

- **Python** 3.12+ (tested on Python 3.12.16)
- **Node.js** 22+ and **npm** (tested on Node.js v22.23.5 / npm 12.2.2)
- **Chromium** (installed via Playwright for the Studio backend)
- **Google Chrome** desktop (to load and manually test AccessBridge Assist)

## 1. Studio Backend (FastAPI + Playwright + axe-core)

```bash
cd apps/studio/backend
python3 -m venv .venv
# Linux / macOS:
source .venv/bin/activate
# Windows PowerShell:
# .venv\Scripts\Activate.ps1

pip install -r requirements.txt
# Optional — required only to run the pytest suite:
pip install pytest

# Install axe-core (injected into Playwright pages)
npm install

# Install Chromium for Playwright
playwright install chromium

# Start development server (http://localhost:8000)
uvicorn app.main:app --reload --port 8000
```

### Backend environment variables (`apps/studio/backend/.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `ACCESSBRIDGE_CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed frontend origins |
| `ACCESSBRIDGE_DB` | `apps/studio/backend/scans.db` | SQLite database file path (empty falls back to default) |

## 2. Studio Frontend (Next.js 15 + React 19)

```bash
cd apps/studio/frontend
cp .env.example .env.local    # optional; defaults to http://localhost:8000
npm install
npm run dev                   # http://localhost:3000
```

Production build and start:

```bash
cd apps/studio/frontend
npx tsc --noEmit
npm run build
npm run start
```

### Frontend environment variables (`apps/studio/frontend/.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | Base URL of the FastAPI Studio backend |

## 3. AccessBridge Assist (Chrome MV3 Extension)

```bash
cd apps/extension
cp .env.example .env.local    # optional; defaults VITE_STUDIO_URL to http://localhost:3000
npm install
npm run typecheck
npm run build                 # typechecks, builds popup via Vite, bundles content/background via esbuild -> dist/
```

Load unpacked in Chrome desktop:

1. Open `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `apps/extension/dist`.
4. Open any standard `http://` or `https://` page and click the AccessBridge Assist toolbar icon.

### Extension environment variables (`apps/extension/.env.example`)

| Variable | Default | Purpose |
|---|---|---|
| `VITE_STUDIO_URL` | `http://localhost:3000` | Build-time link target for "Open AccessBridge Studio" in the popup footer |

## 4. Running tests and smoke checks

```bash
# Backend unit and rule tests (23 tests)
cd apps/studio/backend
.venv/bin/python -m pytest tests -v

# Backend API & live Playwright+axe-core smoke test
cd apps/studio/backend
ACCESSBRIDGE_DB=/tmp/accessbridge-smoke.db .venv/bin/python smoke_test.py
rm -f /tmp/accessbridge-smoke.db
```

See [`docs/testing.md`](testing.md) for full verification details and remaining manual QA checks.
