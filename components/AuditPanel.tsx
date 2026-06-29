"use client";

import { useState } from "react";
import type { AnalyzeOperationResponse } from "@/lib/types";

interface AuditPanelProps {
  response: AnalyzeOperationResponse | null;
}

export function AuditPanel({ response }: AuditPanelProps) {
  const [copied, setCopied] = useState(false);
  const auditJson = response ? JSON.stringify(response.audit, null, 2) : "";

  async function copyAudit() {
    if (!auditJson) {
      return;
    }
    await navigator.clipboard.writeText(auditJson);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <section className="panel audit-panel">
      <div className="panel-header">
        <div className="status-line">
          <div>
            <h2 className="panel-title">Audit Output</h2>
            <p className="panel-subtitle">Traceable JSON record for the synthetic demo</p>
          </div>
          <button className="button" type="button" disabled={!auditJson} onClick={copyAudit}>
            {copied ? "Copied" : "Copy JSON"}
          </button>
        </div>
      </div>
      <div className="panel-body">
        {response ? (
          <>
            <section className="compliance-summary">
              <h4 className="section-title">Compliance Summary</h4>
              <p className="panel-subtitle">
                Audit-ready JSON with status, timings, guardrails, and sanitized input.
              </p>
            </section>
            <pre className="audit-pre">{auditJson}</pre>
          </>
        ) : (
          <p className="summary">No audit record yet.</p>
        )}
      </div>
    </section>
  );
}
