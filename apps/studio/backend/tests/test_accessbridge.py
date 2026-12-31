"""Backend tests: SSRF guards, deterministic rules on fixtures, store comparison."""
import socket
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.rules import run_custom_rules
from app.scanner import analyze_html
from app.store import compare_reports
from app.url_security import URLSecurityError, is_blocked_ip, resolve_and_validate, validate_url_syntax

ROOT = Path(__file__).resolve().parents[4]


def fixture(name):
    return (ROOT / "fixtures" / name).read_text(encoding="utf-8")


# ---------- URL security ----------
@pytest.mark.parametrize("ip", ["127.0.0.1", "10.0.0.5", "192.168.1.1", "172.16.0.1",
                                "169.254.169.254", "::1", "fe80::1", "0.0.0.0"])
def test_blocked_ips(ip):
    assert is_blocked_ip(ip)


@pytest.mark.parametrize("url", [
    "ftp://example.com/", "file:///etc/passwd", "http://localhost/x",
    "http://127.0.0.1/admin", "http://169.254.169.254/latest/meta-data/",
    "https://user:pass@example.com/", "http://[::1]/",
])
def test_unsafe_urls_rejected(url):
    with pytest.raises(URLSecurityError):
        validate_url_syntax(url)


def test_public_url_syntax_ok():
    assert validate_url_syntax("https://example.com/page") == "https://example.com/page"


def test_dns_rebinding_answer_blocked():
    def fake_resolver(host, port, proto=0):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("10.1.2.3", port))]
    with pytest.raises(URLSecurityError):
        resolve_and_validate("https://rebind.example.com/", resolver=fake_resolver)


def test_dns_public_answer_ok():
    def fake_resolver(host, port, proto=0):
        return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]
    assert resolve_and_validate("https://example.com/", resolver=fake_resolver) == ["93.184.216.34"]


# ---------- Deterministic rules on fixtures ----------
def rules_for(name):
    findings, _ = run_custom_rules(fixture(name))
    return {f["rule_id"] for f in findings}


def test_broken_fixture_detected():
    ids = rules_for("broken-page.html")
    assert {"DOC-LANG-001", "HEADING-ORDER-001", "IMG-ALT-001",
            "FORM-LABEL-001", "BUTTON-NAME-001", "LINK-NAME-001", "TABINDEX-001"} <= ids


def test_accessible_fixture_clean():
    findings, _ = run_custom_rules(fixture("accessible-page.html"))
    assert findings == [], findings


def test_multilingual_fixture_flags():
    ids = rules_for("multilingual-page.html")
    assert "LANG-MISMATCH-001" in ids
    assert "LEGACY-FONT-001" in ids


def test_findings_have_impact_and_remediation():
    report = analyze_html(fixture("broken-page.html"), "fixture://broken", "test")
    assert report["summary"]["total"] >= 7
    for f in report["findings"]:
        assert f["user_impact"].strip()
        assert f["remediation"]["explanation"].strip()
        assert f["wcag"]["criteria"]


def test_compare_reports():
    old = analyze_html(fixture("broken-page.html"), "u", "t")
    new = analyze_html(fixture("accessible-page.html"), "u", "t")
    cmp = compare_reports(old, new)
    assert cmp["counts"]["resolved"] == old["summary"]["total"]
    assert cmp["counts"]["new"] == 0
    assert cmp["counts"]["remaining"] == 0
