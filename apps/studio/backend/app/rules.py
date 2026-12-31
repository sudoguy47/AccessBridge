"""Deterministic accessibility rules + human-impact and remediation templates.

Detection is deterministic (DOM inspection). Nothing here claims full WCAG
certification; each rule declares whether it is automatically detectable,
partially detectable, or requires manual testing.
"""
from __future__ import annotations

import hashlib
import re

from bs4 import BeautifulSoup, NavigableString

BENGALI_RE = re.compile(r"[\u0980-\u09FF]")
LATIN_RE = re.compile(r"[A-Za-z]")
# Fonts historically associated with non-Unicode (Bijoy-style) Bangla text.
# presence is a *suspicion* signal for manual review, never a hard error.
LEGACY_BANGLA_FONTS = (
    "sutonnymj", "sutonnyomj", "bijoy", "bangla", "ekushey",
    "solaimanlipi", "siyamrupali", "shurjo", "nipa", "bharoti",
)

RULE_META = {
    "DOC-LANG-001": dict(title="Document has no language declaration", severity="serious",
                         wcag=("3.1.1", "A", "Language of Page"), detection="automatic"),
    "LANG-MISMATCH-001": dict(title="Declared language may not match page script", severity="minor",
                              wcag=("3.1.1", "A", "Language of Page"), detection="manual"),
    "LEGACY-FONT-001": dict(title="Possible legacy/non-Unicode Bangla font", severity="minor",
                            wcag=("1.3.1", "A", "Info and Relationships"), detection="manual"),
    "HEADING-ORDER-001": dict(title="Heading level is skipped", severity="moderate",
                              wcag=("1.3.1", "A", "Info and Relationships"), detection="automatic"),
    "IMG-ALT-001": dict(title="Image has no alternative text", severity="serious",
                        wcag=("1.1.1", "A", "Non-text Content"), detection="automatic"),
    "FORM-LABEL-001": dict(title="Form control has no accessible name", severity="serious",
                           wcag=("1.3.1", "A", "Info and Relationships"), detection="automatic"),
    "BUTTON-NAME-001": dict(title="Button has no accessible name", severity="critical",
                            wcag=("4.1.2", "A", "Name, Role, Value"), detection="automatic"),
    "LINK-NAME-001": dict(title="Link has no discernible text", severity="serious",
                          wcag=("2.4.4", "A", "Link Purpose (In Context)"), detection="automatic"),
    "TABINDEX-001": dict(title="Positive tabindex disrupts natural tab order", severity="moderate",
                         wcag=("2.4.3", "A", "Focus Order"), detection="automatic"),
}

IMPACT = {
    "DOC-LANG-001": "A screen reader cannot know whether to pronounce this page in English or Bangla, so words may be read with the wrong pronunciation and become unintelligible.",
    "LANG-MISMATCH-001": "If the declared language does not match the actual script, a screen reader may pronounce Bangla text as English (or vice versa), making the content hard to understand.",
    "LEGACY-FONT-001": "Text rendered with a legacy non-Unicode Bangla font may be copied, searched, or spoken by assistive technology as meaningless characters, even if it looks correct on screen.",
    "HEADING-ORDER-001": "Screen-reader users navigate by headings. Skipped levels break the outline, so the structure of the page is misrepresented.",
    "IMG-ALT-001": "A blind user hears only 'image' (or a filename) and misses whatever information the image was meant to convey.",
    "FORM-LABEL-001": "A screen-reader user may hear only 'edit text' without knowing whether the field asks for an email address, a phone number, or an ID number.",
    "BUTTON-NAME-001": "A screen-reader user hears 'button' with no name and cannot know what the control does or whether to activate it.",
    "LINK-NAME-001": "A screen-reader user hears 'link' with no purpose and cannot decide whether to follow it.",
    "TABINDEX-001": "Keyboard users are moved through the page in an unexpected order, which can make forms and menus confusing or unusable.",
}

FIX_EXPLANATION = {
    "DOC-LANG-001": "Declare the primary language of the page on the root element, e.g. `<html lang=\"en\">` or `<html lang=\"bn\">`. Mark language changes inside the page with `lang` attributes on those elements.",
    "LANG-MISMATCH-001": "Check the actual language of the text and set `lang` to match (e.g. `bn` for Bangla, `en` for English). Use `lang` attributes around passages in another language. Verify with a screen reader.",
    "LEGACY-FONT-001": "Replace legacy non-Unicode Bangla fonts with a Unicode font (e.g. Noto Sans Bengali) and ensure the underlying text is real Unicode, so it can be copied, searched, translated, and spoken correctly.",
    "HEADING-ORDER-001": "Fix the heading outline so levels never skip (h1 → h2 → h3). Choose headings for structure, not visual size, and style with CSS instead.",
    "IMG-ALT-001": "If the image conveys information, add descriptive alt text (`alt=\"…\"`). If it is purely decorative, use `alt=\"\"` so assistive technology can skip it.",
    "FORM-LABEL-001": "Give the control a real `<label>` (preferred) or a meaningful `aria-label`. Placeholder text alone is not a label.",
    "BUTTON-NAME-001": "Add visible text inside the button, or an `aria-label` that describes its purpose (e.g. `aria-label=\"Close dialog\"`). Icon-only buttons need a text alternative.",
    "LINK-NAME-001": "Give the link descriptive text or an `aria-label` that says where it goes. Avoid 'click here' and empty icon links.",
    "TABINDEX-001": "Remove positive tabindex values. Use `tabindex=\"0\"` only for elements that truly need to be focusable, and rely on natural DOM order.",
}


def humanize_hint(*candidates: str) -> str:
    for c in candidates:
        c = re.sub(r"[-_]+", " ", (c or "")).strip()
        c = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", c)
        if c:
            return c[0].upper() + c[1:]
    return "this control"


def selector_of(el) -> str:
    parts = []
    node = el
    while node is not None and getattr(node, "name", None) and node.name != "[document]":
        parent = node.parent
        same = [s for s in (parent.find_all(node.name, recursive=False) if parent else [])]
        seg = node.name
        if node.get("id"):
            seg += f"#{node['id']}"
            parts.append(seg)
            break
        if len(same) > 1:
            seg += f":nth-of-type({same.index(node) + 1})"
        parts.append(seg)
        node = parent
    return " > ".join(reversed(parts)) or el.name or "element"


def _finding(rule_id, el, extra_impact="", after=None) -> dict:
    meta = RULE_META[rule_id]
    snippet = str(el)[:300] if el is not None else ""
    seed = f"{rule_id}|{selector_of(el) if el is not None else ''}|{snippet[:120]}"
    return {
        "id": "F-" + hashlib.sha256(seed.encode()).hexdigest()[:12],
        "rule_id": rule_id,
        "title": meta["title"],
        "severity": meta["severity"],
        "wcag": {"version": "2.2", "criteria": meta["wcag"][0], "level": meta["wcag"][1],
                 "name": meta["wcag"][2]},
        "detection": meta["detection"],
        "selector": selector_of(el) if el is not None else "document",
        "element_snippet": snippet,
        "description": meta["title"] + ".",
        "user_impact": (extra_impact or IMPACT[rule_id]),
        "remediation": {
            "explanation": FIX_EXPLANATION[rule_id],
            "before": snippet,
            "after": after or snippet,
            "language": "html",
            "note": "Illustrative snippet generated from the detected element — adapt the text to your content; this does not modify the scanned website.",
        },
        "engine": "custom",
    }


def accessible_name(el, soup) -> str:
    for attr in ("aria-label", "title", "alt", "value"):
        v = (el.get(attr) or "").strip()
        if v:
            return v
    labelledby = el.get("aria-labelledby")
    if labelledby:
        texts = []
        for ref in labelledby.split():
            node = soup.find(id=ref)
            if node:
                texts.append(node.get_text(" ", strip=True))
        if " ".join(texts).strip():
            return " ".join(texts).strip()
    if el.name in ("input", "select", "textarea"):
        el_id = el.get("id")
        if el_id:
            lab = soup.find("label", attrs={"for": el_id})
            if lab and lab.get_text(strip=True):
                return lab.get_text(" ", strip=True)
        wrapping = el.find_parent("label")
        if wrapping and wrapping.get_text(strip=True):
            return wrapping.get_text(" ", strip=True)
    text = el.get_text(" ", strip=True)
    if text:
        return text
    img = el.find("img", alt=True) if hasattr(el, "find") else None
    if img and (img.get("alt") or "").strip():
        return img["alt"].strip()
    return ""


def run_custom_rules(html: str) -> tuple[list[dict], dict]:
    soup = BeautifulSoup(html, "html.parser")
    findings: list[dict] = []

    html_el = soup.find("html")
    lang = ((html_el.get("lang") or "").strip().lower() if html_el else "")
    if html_el is not None and not lang:
        findings.append(_finding("DOC-LANG-001", html_el,
                                 after='<html lang="en">  <!-- or lang="bn" for Bangla pages -->'))

    visible_parts = [
        str(t) for t in soup.find_all(string=True)
        if type(t) is NavigableString
        and getattr(t.parent, "name", None) not in ("script", "style", "noscript", "template")
    ]
    visible = " ".join(visible_parts)
    bn = len(BENGALI_RE.findall(visible))
    en = len(LATIN_RE.findall(visible))
    total_letters = bn + en
    if html_el is not None and total_letters > 50:
        declared_bn = lang.startswith("bn")
        if declared_bn and bn == 0 and en > 50:
            findings.append(_finding("LANG-MISMATCH-001", html_el))
        elif not declared_bn and bn / total_letters > 0.5:
            findings.append(_finding("LANG-MISMATCH-001", html_el))

    fonts_blob = " ".join(s.get_text() for s in soup.find_all("style")).lower()
    fonts_blob += " " + " ".join(
        (el.get("style") or "") for el in soup.find_all(True)).lower()
    hit = next((f for f in LEGACY_BANGLA_FONTS if f in fonts_blob), None)
    if hit:
        findings.append(_finding(
            "LEGACY-FONT-001", soup.find("style") or html_el,
            extra_impact=IMPACT["LEGACY-FONT-001"] + f" (matched font hint: '{hit}')",
            after="font-family: 'Noto Sans Bengali', sans-serif; /* Unicode font */"))

    prev_level = 0
    for h in soup.find_all(re.compile(r"^h[1-6]$")):
        level = int(h.name[1])
        if prev_level and level > prev_level + 1:
            findings.append(_finding("HEADING-ORDER-001", h,
                                     after=f"<h{prev_level + 1}>{h.get_text(' ', strip=True) or 'Heading text'}</h{prev_level + 1}>"))
        prev_level = level

    for img in soup.find_all("img"):
        if img.has_attr("alt"):
            continue
        if (img.get("role") or "") in ("presentation", "none") or (img.get("aria-hidden") or "") == "true":
            continue
        hint = humanize_hint(img.get("src", "").split("/")[-1].rsplit(".", 1)[0])
        findings.append(_finding("IMG-ALT-001", img,
                                 after=f'<img src="…" alt="{hint}">  <!-- replace with a real description -->'))

    for el in soup.find_all(["input", "select", "textarea"]):
        if (el.get("type") or "").lower() in ("hidden", "submit", "button", "reset", "image"):
            if (el.get("type") or "").lower() == "image" and accessible_name(el, soup):
                continue
            if (el.get("type") or "").lower() != "image":
                continue
        if accessible_name(el, soup):
            continue
        hint = humanize_hint(el.get("name") or el.get("id") or el.get("placeholder") or "field")
        eid = el.get("id") or "field-id"
        findings.append(_finding(
            "FORM-LABEL-001", el,
            after=f'<label for="{eid}">{hint}</label>\n' + str(el)[:200]))

    for btn in soup.find_all("button"):
        if not accessible_name(btn, soup):
            hint = humanize_hint(btn.get("id") or btn.get("name") or "button")
            findings.append(_finding("BUTTON-NAME-001", btn,
                                     after=f'<button aria-label="{hint}">…</button>  <!-- or visible text inside the button -->'))
    for a in soup.find_all("a", href=True):
        if not accessible_name(a, soup):
            hint = humanize_hint(a.get("href", "").strip("/").split("/")[-1] or "link")
            findings.append(_finding("LINK-NAME-001", a,
                                     after=f'<a href="{a.get("href")}">{hint}</a>'))

    for el in soup.find_all(attrs={"tabindex": True}):
        try:
            if int(el.get("tabindex")) > 0:
                findings.append(_finding("TABINDEX-001", el))
        except (TypeError, ValueError):
            continue

    stats = {"bengali_chars": bn, "latin_chars": en, "declared_lang": lang or None}
    return findings, stats
