"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";

type LogRow = {
  id: string;
  action: string;
  userEmail?: string;
  ipAddress?: string;
  success: boolean;
  createdAt: string;
};

type AuditLogsPanelProps = {
  active: boolean;
};

export function AuditLogsPanel({ active }: AuditLogsPanelProps) {
  const [logs, setLogs] = useState<LogRow[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/audit-logs");
    if (res.ok) setLogs((await res.json()) as LogRow[]);
  }, []);

  useEffect(() => {
    if (active) void load();
  }, [active, load]);

  if (!active) return null;

  return (
    <div className="card" style={{ marginTop: "1rem" }}>
      <span className="card-title">Journal d&apos;audit</span>
      <div className="table-wrap" style={{ marginTop: "0.75rem" }}>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Action</th>
              <th>Utilisateur</th>
              <th>IP</th>
              <th>OK</th>
            </tr>
          </thead>
              <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5}>Aucune entrée d&apos;audit</td>
                </tr>
              ) : null}
              {logs.map((l) => (
              <tr key={l.id}>
                <td>{formatDate(l.createdAt)}</td>
                <td>
                  <code>{l.action}</code>
                </td>
                <td>{l.userEmail ?? "—"}</td>
                <td>{l.ipAddress ?? "—"}</td>
                <td>{l.success ? "✓" : "✗"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
