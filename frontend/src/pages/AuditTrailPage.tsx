import { useState } from 'react';
import { Search } from 'lucide-react';
import type { AuditEntry } from '@/types';
import { fmtDateTime } from '@/lib/format';
import { Td, Th } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

export function AuditTrailPage({ auditLog }: { auditLog: AuditEntry[] }) {
  const [q, setQ] = useState('');
  const rows = auditLog.filter(
    (a) => !q.trim() || (a.action + a.record + a.user).toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <PageReveal className="space-y-4">
      <RevealItem className="bg-surface rounded-xl border border-line p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search audit trail…"
            className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
      </RevealItem>
      <RevealItem className="bg-surface rounded-xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Date / Time</Th>
                <Th>User</Th>
                <Th>Action</Th>
                <Th>Record</Th>
                <Th>Previous</Th>
                <Th>New</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="hover:bg-hover">
                  <Td className="whitespace-nowrap">{fmtDateTime(a.datetime)}</Td>
                  <Td>{a.user}</Td>
                  <Td>{a.action}</Td>
                  <Td>{a.record}</Td>
                  <Td className="text-fg-3">{a.oldValue}</Td>
                  <Td>{a.newValue}</Td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <Td colSpan={6} align="center" className="py-8 text-fg-3">
                    No matching audit entries.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </RevealItem>
    </PageReveal>
  );
}
