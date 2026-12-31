"""Live smoke test — run after builds. Exercises real API paths end-to-end."""
import asyncio, json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from fastapi.testclient import TestClient
from app.main import app
from app.scanner import scan_url

client = TestClient(app)

print("HEALTH", client.get("/health").json())

# 1) SSRF: localhost must be rejected with 400
r = client.post("/api/scans", json={"url": "http://localhost/admin"})
print("SSRF localhost ->", r.status_code, r.json().get("detail", "")[:80])

# 2) Fixture analyses (labelled supplied HTML)
root = Path(__file__).resolve().parents[3]
for name in ["broken-page.html", "accessible-page.html", "multilingual-page.html"]:
    html = (root / "fixtures" / name).read_text(encoding="utf-8")
    r = client.post("/api/analyze-html", json={"html": html, "url": f"demo-fixture://{name}"})
    body = r.json()
    scan = body.get("scan", {})
    rep = scan.get("report", {})
    print(f"FIXTURE {name} -> http {r.status_code} findings={rep.get('summary',{}).get('total')} engine={rep.get('engine','')[:50]} source={scan.get('source_type')}")

# 3) Live URL scan (Playwright + axe-core path)
async def live():
    try:
        rep = await scan_url("https://example.com")
        print("LIVE example.com engine:", rep["engine"])
        print("LIVE summary:", json.dumps(rep["summary"])[:300])
        print("LIVE findings:", len(rep["findings"]))
        for f in rep["findings"][:5]:
            print(" -", f["severity"], f["rule_id"], f["title"][:60])
    except Exception as e:
        print("LIVE scan failed:", type(e).__name__, str(e)[:200])

asyncio.run(live())

# 4) History listing
r = client.get("/api/scans")
print("HISTORY count:", len(r.json().get("scans", [])))
