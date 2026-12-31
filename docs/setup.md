# Setup & development commands

## Backend (Studio API)
```bash
cd apps/studio/backend
python -m venv .venv
# Windows: .venv\Scripts\activate   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
npm install                  # axe-core, injected by Playwright
playwright install chromium
uvicorn app.main:app --reload --port 8000
```
Tests: `python -m pytest tests -q`
Env: `ACCESSBRIDGE_CORS_ORIGINS` (comma-separated, default localhost:3000), `ACCESSBRIDGE_DB` (SQLite path).

## Frontend (Studio web app)
```bash
cd apps/studio/frontend
npm install
npm run dev                  # http://localhost:3000
npm run build
```
Env: `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`). Copy `.env.example` to `.env.local`.

## Extension (Assist)
```bash
cd apps/extension
npm install
npm run build                # typecheck + popup build + content/background bundles → dist/
```
Load unpacked: `chrome://extensions` → Developer mode → Load unpacked → `apps/extension/dist`.
Env at build time: `VITE_STUDIO_URL` (deployed Studio URL; default `http://localhost:3000`).

## End-to-end smoke check
1. Start backend + frontend.
2. Scan `https://example.com` from the homepage — expect a live report (engine `playwright+axe-core`).
3. Analyse the three labelled fixtures — broken (many findings), accessible (none expected), multilingual (language findings).
4. Rescan the live URL and confirm comparison counts appear.
5. Load the extension, open any page, toggle text size/high contrast, read a selection aloud, reset.
