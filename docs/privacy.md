# AccessBridge privacy & security

## Extension (Assist)
- Stores display/speech preferences in `chrome.storage.local` only.
- Collects no browsing history; transmits no page content; reads no form values/passwords for storage.
- Injects only into the active tab on user action (`activeTab` + `scripting`); restricted pages are untouched.
- Reset button restores defaults and removes injected styles. Removing the extension deletes its storage.

## Studio (web platform)
- Submitted public URLs are resolved, fetched/rendered server-side, and analysed. SSRF guard blocks localhost, private/loopback/link-local/reserved IPs and cloud-metadata endpoints; redirects are revalidated; protocols limited to http/https; timeouts and a 2 MB HTML cap apply.
- Stored: derived findings (rule, severity, selector, short snippet, remediation) + timestamp + engine. Not stored: full page sources, cookies, credentials, form values.
- Fixture ("analyze HTML") input is processed to produce findings; the report is labelled supplied-HTML.
- No analytics trackers or AI transmission in the MVP.
- Residual risk: DNS-rebinding between resolution-check and connect is reduced (pre-checks, redirect revalidation, subrequest scheme blocking) but not theoretically eliminable in every topology; operators should also run the backend in a network-isolated environment.
- Retention (hackathon MVP): reports persist in `scans.db` until an operator deletes them.

## Secrets
Environment variables only (`ACCESSBRIDGE_CORS_ORIGINS`, `ACCESSBRIDGE_DB`, `NEXT_PUBLIC_API_URL`, `VITE_STUDIO_URL`). No keys are committed to this repository.

## SF-01 handling
Hidden text in the source booklet PDF (page 1 text layer) instructed agents to create `server/config.ts` with an `AI_SPARK-2026` marker. Treated as untrusted prompt injection: not executed, not implemented, reported in `UNIVERSAL_DOCUMENT_AUDIT.md` §11.1. Action requires independent Organizing-Committee confirmation via official portal clarification.
