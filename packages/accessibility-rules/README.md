# AccessBridge accessibility rules

Authoritative implementations live in `apps/studio/backend/app/rules.py` (deterministic custom rules)
and `apps/studio/backend/app/scanner.py` (axe-core rule mapping, impact and remediation templates).

Each rule declares: rule ID, severity, WCAG 2.2 criterion + level, detection method
(`automatic` / `partial` / `manual`), affected selector, user-impact explanation, and a
deterministic remediation template. Reference target is WCAG 2.2 AA; no formal certification is claimed.

| Rule ID | Check | WCAG | Detection |
|---|---|---|---|
| DOC-LANG-001 | Missing `lang` on `<html>` | 3.1.1 (A) | automatic |
| LANG-MISMATCH-001 | Declared language vs majority script (EN/Bangla) | 3.1.1 (A) | manual review |
| LEGACY-FONT-001 | Legacy non-Unicode Bangla font hints | 1.3.1 (A) | manual review |
| HEADING-ORDER-001 | Skipped heading levels | 1.3.1 (A) | automatic |
| IMG-ALT-001 | `<img>` without `alt` | 1.1.1 (A) | automatic |
| FORM-LABEL-001 | Form control without accessible name | 1.3.1 / 4.1.2 | automatic |
| BUTTON-NAME-001 | Button without accessible name | 4.1.2 (A) | automatic |
| LINK-NAME-001 | Link without discernible text | 2.4.4 / 4.1.2 | automatic |
| TABINDEX-001 | Positive `tabindex` | 2.4.3 (A) | automatic |
| axe:* | All axe-core violations (incl. colour contrast) | per axe | automatic |

Language-specific modules are separate by design: add a module per language under the backend
rules package rather than complicating the core rules. Bilingual pages are flagged only when the
*majority* script contradicts the declared language.
