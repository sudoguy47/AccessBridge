"""Scanner: Playwright + axe-core primary, static fetch fallback.

Both paths feed the same deterministic custom-rules engine. The engine used
is recorded in every report — a static fallback never pretends to have
rendered JavaScript or computed styles.
"""
from __future__ import annotations

import asyncio
import hashlib
import os
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from .rules import run_custom_rules
from .url_security import URLSecurityError, resolve_and_validate, validate_url_syntax

MAX_HTML_BYTES = 2_000_000
NAV_TIMEOUT_MS = 25_000

AXE_IMPACT_TEXT = {
    "label": "A screen-reader user may hear only the generic control type without knowing what this field asks for.",
    "button-name": "A screen-reader user hears 'button' with no name and cannot know what it does.",
    "link-name": "A screen-reader user cannot tell where this link goes or why it exists.",
    "image-alt": "A blind user misses the information this image was meant to convey.",
    "color-contrast": "People with low vision may be unable to read this text against its background.",
    "heading-order": "Heading navigation (used heavily by screen-reader users) misrepresents the page structure.",
    "html-has-lang": "The screen reader cannot choose the right pronunciation language for this page.",
    "document-title": "Screen-reader users rely on the page title to know where they have landed; it is missing or empty.",
    "meta-viewport": "Mobile users who need to zoom may be prevented from doing so.",
    "region": "Content outside landmarks is harder for screen-reader users to navigate to and understand.",
    "landmark-one-main": "Without a main landmark, screen-reader users lose a fast way to jump to the primary content.",
    "bypass": "Keyboard-only users have no quick way to skip repeated navigation blocks.",
    "focus-order-content": "Keyboard focus moves in an illogical order, which can disorient users.",
    "tabindex": "Positive tabindex values break the natural keyboard order.",
    "aria-required-children": "Assistive technology may not expose this widget's children correctly.",
    "aria-required-parent": "Assistive technology may not expose this widget correctly.",
    "aria-valid-attr": "An invalid ARIA attribute may be ignored or misinterpreted by assistive technology.",
    "aria-valid-attr-value": "An invalid ARIA value may be ignored or misinterpreted by assistive technology.",
    "duplicate-id-aria": "Duplicate IDs can make labels and references point at the wrong element.",
    "target-size": "People with motor impairments may struggle to tap or click this target reliably.",
}

AXE_FIX = {
    "label": "Add a visible `<label>` connected with `for`/`id`, or a meaningful `aria-label`.",
    "button-name": "Add text inside the button or a descriptive `aria-label`.",
    "link-name": "Give the link text (or an `aria-label`) that describes its destination.",
    "image-alt": "Add descriptive `alt` text for informative images, or `alt=\"\"` for purely decorative ones.",
    "color-contrast": "Darken/lighten the text or background until contrast is at least 4.5:1 for normal text (3:1 for large text).",
    "heading-order": "Do not skip heading levels; use CSS for visual size instead of heading choice.",
    "html-has-lang": "Add `lang=\"en\"` (or `lang=\"bn\"`) to the `<html>` element.",
    "document-title": "Add a descriptive `<title>` element in the document head.",
    "meta-viewport": "Remove `maximum-scale`/`user-scalable=no` so users can pinch-zoom.",
}


def _format_wcag_criteria(raw: str | None) -> str | None:
    if not raw or not raw.isdigit():
        return raw
    if len(raw) == 3:
        return f"{raw[0]}.{raw[1]}.{raw[2]}"
    if len(raw) == 4:
        return f"{raw[0]}.{raw[1]}.{raw[2:]}"
    return raw


def _axe_findings(axe_result: dict) -> list[dict]:
    out = []
    for v in axe_result.get("violations", []) or []:
        rule_id = f"axe:{v.get('id', 'unknown')}"
        impact = (v.get("impact") or "moderate").lower()
        severity = impact if impact in ("critical", "serious", "moderate", "minor") else "moderate"
        tags = v.get("tags") or []
        raw_criteria = next((t.replace("wcag", "") for t in tags if t.startswith("wcag") and t[4:].isdigit()), None)
        criteria = _format_wcag_criteria(raw_criteria)
        if any(t in tags for t in ("wcag2aa", "wcag21aa", "wcag22aa")):
            level = "AA"
        elif any(t in tags for t in ("wcag2a", "wcag21a", "wcag22a")):
            level = "A"
        else:
            level = "—"
        for node in v.get("nodes", []) or []:
            target = node.get("target") or []
            selector = ", ".join(str(t) for t in target) if isinstance(target, list) else str(target)
            snippet = (node.get("html") or "")[:300]
            seed = f"{rule_id}|{selector}|{v.get('help','')}"
            out.append({
                "id": "F-" + hashlib.sha256(seed.encode()).hexdigest()[:12],
                "rule_id": rule_id,
                "title": v.get("help") or v.get("id") or "Accessibility issue",
                "severity": severity,
                "wcag": {"version": "2.2", "criteria": criteria, "level": level, "name": ""},
                "detection": "automatic",
                "selector": selector or "(unknown)",
                "element_snippet": snippet,
                "description": v.get("description") or v.get("help") or "",
                "user_impact": AXE_IMPACT_TEXT.get(v.get("id", ""), "This may prevent people using assistive technology from perceiving or operating this content (axe-core rule: %s)." % v.get("id")),
                "remediation": {
                    "explanation": AXE_FIX.get(v.get("id", ""), "Review the element against its WCAG criterion and let assistive-technology users test the correction. " + (v.get("helpUrl") or "")),
                    "before": snippet,
                    "after": snippet,
                    "language": "html",
                    "note": "Source of the detected element from the rendered page. Adapt the fix to your codebase.",
                },
                "engine": "axe-core",
            })
    return out


def analyze_html(html: str, source_url: str|None, engine: str, axe_result: dict|None = None) -> dict:
    if len(html.encode("utf-8", "ignore")) > MAX_HTML_BYTES:
        raise ValueError("Page HTML exceeds the 2 MB scan limit.")
    custom, stats = run_custom_rules(html)
    findings = custom + (_axe_findings(axe_result) if axe_result else [])
    # De-duplicate: same rule family + selector from both engines -> keep axe (richer).
    seen, deduped = set(), []
    for f in sorted(findings, key=lambda x: 0 if x["engine"] == "axe-core" else 1):
        key = (f["rule_id"].split(":")[-1], f["selector"])
        if key in seen:
            continue
        seen.add(key)
        deduped.append(f)
    sev_rank = {"critical": 0, "serious": 1, "moderate": 2, "minor": 3}
    deduped.sort(key=lambda f: sev_rank.get(f["severity"], 9))
    counts = {s: sum(1 for f in deduped if f["severity"] == s) for s in sev_rank}
    passes = len((axe_result or {}).get("passes", []) or [])
    incomplete = len((axe_result or {}).get("incomplete", []) or [])
    return {
        "url": source_url,
        "engine": engine,
        "findings": deduped,
        "summary": {
            **counts,
            "total": len(deduped),
            "axe_passed_checks": passes,
            "axe_incomplete_checks": incomplete,
            "manual_review": sum(1 for f in deduped if f["detection"] == "manual"),
            "note": "Counts describe what this automated scan detected. They do not prove WCAG compliance or non-compliance; many barriers require manual testing with assistive technology.",
        },
        "language_stats": stats,
    }


def _axe_js_path() -> Path | None:
    here = Path(__file__).resolve()
    for cand in (here.parents[1] / "node_modules" / "axe-core" / "axe.min.js",
                 here.parents[2] / "node_modules" / "axe-core" / "axe.min.js"):
        if cand.exists():
            return cand
    return None


async def _scan_with_playwright(url: str) -> tuple[str, str, dict | None, int | None]:
    from playwright.async_api import async_playwright

    axe_path = _axe_js_path()
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True, args=["--no-sandbox"])
        try:
            context = await browser.new_context(
                accept_downloads=False,
                service_workers="block",
            )
            page = await context.new_page()
            page.set_default_timeout(NAV_TIMEOUT_MS)
            context.on("page", lambda p: asyncio.create_task(p.close()))

            validated_origins: dict[str, URLSecurityError | None] = {}
            main_security_error: URLSecurityError | None = None

            async def guard(route):
                nonlocal main_security_error
                req_url = route.request.url
                parts = urlsplit(req_url)
                scheme = parts.scheme.lower()
                if scheme not in ("http", "https"):
                    await route.abort("blockedbyclient")
                    return
                origin_key = f"{scheme}://{(parts.hostname or '').lower()}:{parts.port or (443 if scheme == 'https' else 80)}"
                if origin_key not in validated_origins:
                    try:
                        await asyncio.to_thread(resolve_and_validate, req_url)
                        validated_origins[origin_key] = None
                    except URLSecurityError as exc:
                        validated_origins[origin_key] = exc
                sec_err = validated_origins[origin_key]
                if sec_err is not None:
                    if route.request.is_navigation_request() and route.request.frame == page.main_frame:
                        main_security_error = sec_err
                    await route.abort("blockedbyclient")
                    return
                await route.continue_()

            await context.route("**/*", guard)
            try:
                resp = await page.goto(url, wait_until="domcontentloaded", timeout=NAV_TIMEOUT_MS)
            except Exception:
                if main_security_error is not None:
                    raise main_security_error
                raise
            if main_security_error is not None:
                raise main_security_error
            final_url = page.url
            await asyncio.to_thread(resolve_and_validate, final_url)
            html = await page.content()
            axe_result = None
            if axe_path is not None:
                await page.add_script_tag(path=str(axe_path))
                axe_result = await page.evaluate("async () => await axe.run(document, {resultTypes: ['violations','passes','incomplete']})")
            http_status = resp.status if resp is not None else None
            return html, final_url, axe_result, http_status
        finally:
            await browser.close()


async def _scan_static(url: str) -> tuple[str, str]:
    import httpx

    current = url
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=False,
                                 headers={"User-Agent": "AccessBridge-Scanner/0.1 (accessibility audit)"}) as client:
        for _ in range(6):
            resolve_and_validate(current)
            size = 0
            chunks = []
            async with client.stream("GET", current) as resp:
                if resp.status_code in (301, 302, 303, 307, 308):
                    loc = resp.headers.get("location")
                    if not loc:
                        raise ValueError("Redirect without a Location header.")
                    current = validate_url_syntax(urljoin(current, loc))
                    continue
                if resp.status_code >= 400:
                    raise ValueError(f"Website returned HTTP {resp.status_code}.")
                ctype = resp.headers.get("content-type", "")
                if "html" not in ctype and ctype:
                    raise ValueError(f"Expected an HTML page, got content type '{ctype}'.")
                async for chunk in resp.aiter_bytes():
                    size += len(chunk)
                    if size > MAX_HTML_BYTES:
                        raise ValueError("Page exceeds the 2 MB scan limit.")
                    chunks.append(chunk)
                return b"".join(chunks).decode("utf-8", "ignore"), current
        raise ValueError("Too many redirects.")


async def scan_url(url: str) -> dict:
    url = validate_url_syntax(url)
    resolve_and_validate(url)
    errors: list[str] = []
    try:
        html, final_url, axe_result, http_status = await asyncio.wait_for(_scan_with_playwright(url), timeout=45)
        engine = "playwright+axe-core" if axe_result else "playwright (axe-core unavailable)"
        report = analyze_html(html, final_url, engine, axe_result)
        report["resolved_url"] = final_url
        if http_status is not None and http_status >= 400:
            report["warnings"] = [f"The page returned HTTP {http_status}; findings reflect the rendered error page."]
        return report
    except URLSecurityError:
        raise
    except Exception as exc:  # fall back to static fetch, honestly labelled
        errors.append(f"Browser scan unavailable ({type(exc).__name__}). Static fetch used instead.")
    html, final_url = await _scan_static(url)
    report = analyze_html(html, final_url, "static-fetch (Playwright unavailable — JS-rendered content and computed contrast were not fully checked)")
    report["resolved_url"] = final_url
    report["warnings"] = errors
    return report
