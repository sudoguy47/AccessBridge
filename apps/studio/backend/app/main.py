"""AccessBridge Studio API (FastAPI).

Endpoints:
  GET  /health
  POST /api/scans            {url}            -> live URL scan (SSRF-validated)
  POST /api/analyze-html     {html, url?}     -> analyse supplied HTML (fixtures/demo)
  GET  /api/scans            -> recent scan history (metadata only)
  GET  /api/scans/{id}       -> full stored report
  POST /api/scans/{id}/rescan -> rescans the same URL and compares
No authentication/accounts in the MVP (judge-friendly per hackathon rules).
Scanned page content is stored only as the derived report (findings), and
only when a scan is run through this API; fixture HTML is not retained beyond
the derived findings.
"""
from __future__ import annotations

import os

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .scanner import analyze_html, scan_url
from .store import compare_reports, get_scan, list_scans, save_scan
from .url_security import URLSecurityError

app = FastAPI(title="AccessBridge Studio API", version="0.1.0")

_origins = [o.strip() for o in os.environ.get(
    "ACCESSBRIDGE_CORS_ORIGINS",
    "http://localhost:3000,http://127.0.0.1:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware, allow_origins=_origins, allow_methods=["GET", "POST"],
    allow_headers=["*"], allow_credentials=False,
)


class ScanRequest(BaseModel):
    url: str = Field(..., min_length=4, max_length=2048)


class AnalyzeHtmlRequest(BaseModel):
    html: str = Field(..., min_length=20, max_length=2_000_000)
    url: str | None = Field(default=None, max_length=2048)


@app.get("/health")
def health():
    return {"ok": True, "service": "accessbridge-studio", "version": "0.1.0"}


@app.post("/api/scans")
async def create_scan(req: ScanRequest):
    try:
        report = await scan_url(req.url)
    except URLSecurityError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:  # timeout / network
        raise HTTPException(
            status_code=502,
            detail="Scan failed due to a network, timeout, or browser rendering error.",
        ) from exc
    record = save_scan(report.get("url") or req.url, "live-url", report)
    return {"scan": record, "comparison": None}


@app.post("/api/analyze-html")
def analyze_supplied_html(req: AnalyzeHtmlRequest):
    """Analyse HTML the user supplied (e.g. a labelled demo fixture).

    This is a genuine analysis of the supplied markup — results are never
    presented as a live scan of a remote website.
    """
    try:
        report = analyze_html(
            req.html, req.url,
            "supplied-html analysis (fixture/demo input — not a live website scan)")
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    record = save_scan(req.url, "fixture-html", report)
    return {"scan": record, "comparison": None}


@app.get("/api/scans")
def scans(limit: int = 25):
    return {"scans": list_scans(max(1, min(limit, 100)))}


@app.get("/api/scans/{scan_id}")
def scan_detail(scan_id: str):
    record = get_scan(scan_id)
    if not record:
        raise HTTPException(status_code=404, detail="Scan not found.")
    return {"scan": record}


@app.post("/api/scans/{scan_id}/rescan")
async def rescan(scan_id: str):
    previous = get_scan(scan_id)
    if not previous:
        raise HTTPException(status_code=404, detail="Scan not found.")
    url = previous.get("url")
    if previous.get("source_type") != "live-url" or not url:
        raise HTTPException(
            status_code=400,
            detail="Only live-URL scans can be rescanned. Analyse the updated fixture HTML again to compare fixture changes.")
    try:
        report = await scan_url(url)
    except URLSecurityError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Rescan failed due to a network, timeout, or browser rendering error.",
        ) from exc
    record = save_scan(url, "live-url", report)
    return {"scan": record, "comparison": compare_reports(previous["report"], report)}
