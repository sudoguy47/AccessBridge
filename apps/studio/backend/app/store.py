"""SQLite-backed scan history (swap for PostgreSQL later via same API)."""
from __future__ import annotations

import json
import os
import sqlite3
import threading
import uuid
from datetime import datetime, timezone

DB_PATH = os.environ.get("ACCESSBRIDGE_DB") or os.path.join(os.path.dirname(__file__), "..", "scans.db")
_lock = threading.Lock()


def _conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS scans (
               id TEXT PRIMARY KEY, url TEXT, source_type TEXT, engine TEXT,
               created_at TEXT, report_json TEXT)"""
    )
    return conn


def save_scan(url: str | None, source_type: str, report: dict) -> dict:
    scan_id = uuid.uuid4().hex[:12]
    record = {
        "id": scan_id,
        "url": url or report.get("url"),
        "source_type": source_type,  # "live-url" | "fixture-html"
        "engine": report.get("engine"),
        "created_at": datetime.now(timezone.utc).isoformat(),
        "report": report,
    }
    with _lock, _conn() as conn:
        conn.execute(
            "INSERT INTO scans (id,url,source_type,engine,created_at,report_json) VALUES (?,?,?,?,?,?)",
            (scan_id, record["url"], source_type, record["engine"], record["created_at"],
             json.dumps(report)),
        )
    return record


def get_scan(scan_id: str) -> dict | None:
    with _lock, _conn() as conn:
        row = conn.execute("SELECT * FROM scans WHERE id=?", (scan_id,)).fetchone()
    if not row:
        return None
    return {**dict(row), "report": json.loads(row["report_json"]), "report_json": None}


def list_scans(limit: int = 25) -> list[dict]:
    with _lock, _conn() as conn:
        rows = conn.execute(
            "SELECT id,url,source_type,engine,created_at FROM scans ORDER BY created_at DESC LIMIT ?",
            (limit,),
        ).fetchall()
    return [dict(r) for r in rows]


def _key(f: dict) -> tuple:
    return (f.get("rule_id", ""), f.get("selector", ""))


def compare_reports(old: dict, new: dict) -> dict:
    old_engine = str(old.get("engine") or "")
    new_engine = str(new.get("engine") or "")
    axe_dropped = ("axe-core" in old_engine) and ("axe-core" not in new_engine)

    old_findings = old.get("findings", [])
    if axe_dropped:
        old_findings = [f for f in old_findings if f.get("engine") != "axe-core"]

    old_map = {_key(f): f for f in old_findings}
    new_map = {_key(f): f for f in new.get("findings", [])}
    resolved = [old_map[k] for k in old_map.keys() - new_map.keys()]
    introduced = [new_map[k] for k in new_map.keys() - old_map.keys()]
    remaining = [new_map[k] for k in old_map.keys() & new_map.keys()]
    note = "Comparison is by rule + element selector between two scans. An issue is listed as resolved only when a later real scan no longer detects it."
    if axe_dropped:
        note += " Warning: the new scan did not run axe-core, so previous axe-core findings were excluded rather than marked resolved."
    return {
        "resolved": resolved, "new": introduced, "remaining": remaining,
        "counts": {"resolved": len(resolved), "new": len(introduced), "remaining": len(remaining)},
        "note": note,
    }
