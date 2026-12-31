"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import ReportView from "@/components/ReportView";
import { api, type Comparison, type ScanRecord } from "@/lib/api";

export default function ResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [scan, setScan] = useState<ScanRecord | null>(null);
  const [comparison, setComparison] = useState<Comparison | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.getScan(id).then((r) => setScan(r.scan)).catch((e) =>
      setError(e instanceof Error ? e.message : "Could not load this scan."));
  }, [id]);

  async function rescan() {
    setBusy(true); setError(null);
    try {
      const res = await api.rescan(scan?.id ?? id);
      setScan(res.scan); setComparison(res.comparison);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Rescan failed.");
    } finally { setBusy(false); }
  }

  return (
    <div className="wrap" style={{ paddingTop: "1.5rem" }}>
      <p><Link href="/#scanner">← Back to scanner</Link></p>
      {!scan && <h1>Scan report</h1>}
      {error && <div className="alert alert-error" role="alert">{error}</div>}
      {!scan && !error && <p role="status">Loading scan report…</p>}
      {scan && <ReportView scan={scan} comparison={comparison} onRescan={rescan} rescanning={busy} headingLevel={1} />}
    </div>
  );
}
