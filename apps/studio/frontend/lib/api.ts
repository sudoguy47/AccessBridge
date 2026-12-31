export type Severity = "critical" | "serious" | "moderate" | "minor";

export interface Finding {
  id: string;
  rule_id: string;
  title: string;
  severity: Severity;
  wcag: { version?: string; criteria: string | null; level?: string; name?: string };
  detection: string;
  selector: string;
  element_snippet: string;
  description: string;
  user_impact: string;
  remediation: { explanation: string; before: string; after: string; note?: string };
  engine: string;
}

export interface ScanReport {
  url: string | null;
  engine: string;
  findings: Finding[];
  summary: Record<string, number | string>;
  language_stats?: Record<string, unknown>;
  warnings?: string[];
}

export interface ScanRecord {
  id: string;
  url: string | null;
  source_type: string;
  engine: string | null;
  created_at: string;
  report: ScanReport;
}

export interface Comparison {
  resolved: Finding[];
  new: Finding[];
  remaining: Finding[];
  counts: { resolved: number; new: number; remaining: number };
  note: string;
}

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    let detail = `Request failed (${res.status}). Is the Studio backend running at ${API_BASE}?`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch { /* keep default */ }
    throw new Error(detail);
  }
  return res.json() as Promise<T>;
}

export const api = {
  scanUrl: (url: string) =>
    request<{ scan: ScanRecord; comparison: Comparison | null }>("/api/scans", {
      method: "POST", body: JSON.stringify({ url }),
    }),
  analyzeHtml: (html: string, url?: string) =>
    request<{ scan: ScanRecord; comparison: Comparison | null }>("/api/analyze-html", {
      method: "POST", body: JSON.stringify({ html, url }),
    }),
  listScans: () => request<{ scans: Array<Omit<ScanRecord, "report">> }>("/api/scans"),
  getScan: (id: string) => request<{ scan: ScanRecord }>(`/api/scans/${encodeURIComponent(id)}`),
  rescan: (id: string) =>
    request<{ scan: ScanRecord; comparison: Comparison }>(`/api/scans/${encodeURIComponent(id)}/rescan`, {
      method: "POST",
    }),
  health: () => request<{ ok: boolean }>("/health"),
};
