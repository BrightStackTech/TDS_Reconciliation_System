import type { ImportHistoryEntry } from '@/types';
import { fmtDateTime } from '@/lib/format';
import { StatusBadge, Td, Th } from '@/components/ui';
import { FadeUp } from '@/components/Motion';

export function ImportHistoryPage({ importHistory }: { importHistory: ImportHistoryEntry[] }) {
  return (
    <FadeUp className="bg-surface rounded-xl border border-line overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Source</Th>
              <Th>FY</Th>
              <Th align="right">Records</Th>
              <Th align="right">Successful</Th>
              <Th align="right">Failed</Th>
              <Th>Status</Th>
              <Th>Imported By</Th>
            </tr>
          </thead>
          <tbody>
            {importHistory.map((h) => (
              <tr key={h.id} className="hover:bg-hover">
                <Td className="whitespace-nowrap">{fmtDateTime(h.date)}</Td>
                <Td>{h.source}</Td>
                <Td>{h.fy}</Td>
                <Td align="right" className="tabular-nums">{h.records.toLocaleString('en-IN')}</Td>
                <Td align="right" className="tabular-nums">{h.successful.toLocaleString('en-IN')}</Td>
                <Td align="right" className="tabular-nums">{h.failed.toLocaleString('en-IN')}</Td>
                <Td><StatusBadge status="MATCH" size="sm" /></Td>
                <Td>{h.importedBy}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </FadeUp>
  );
}
