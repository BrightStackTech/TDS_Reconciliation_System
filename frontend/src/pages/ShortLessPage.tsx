import { useMemo, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import type { Company } from '@/types';
import { filterByFY, isOpenDiscrepancy } from '@/lib/engine';
import { cn, fmtINR, priorityOf } from '@/lib/format';
import { DiffCell, Pagination, PriorityBadge, StatusBadge, Td, Th } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

export function ShortLessPage({
  companies,
  globalFY,
  onOpen,
  onQuickFollowup,
}: {
  companies: Company[];
  globalFY: string;
  onOpen: (id: string) => void;
  onQuickFollowup: (id: string) => void;
}) {
  const [sortDesc, setSortDesc] = useState(true);
  const filterKey = `${globalFY}|${sortDesc}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });
  const PAGE = 15;

  const rows = useMemo(() => {
    const list = filterByFY(companies, globalFY).filter(isOpenDiscrepancy);
    return [...list].sort((a, b) => {
      const da = Math.abs(a.tally - a.form26as);
      const db = Math.abs(b.tally - b.form26as);
      return sortDesc ? db - da : da - db;
    });
  }, [companies, globalFY, sortDesc]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE));
  const pageRows = rows.slice((page - 1) * PAGE, page * PAGE);

  return (
    <PageReveal className="space-y-4">
      <RevealItem className="bg-surface rounded-xl border border-line p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold font-display text-fg">
            TDS Short / Less — Requires Investigation
          </div>
          <div className="text-xs text-fg-2">
            {rows.length} open discrepancies · a difference is not automatically &ldquo;client paid less&rdquo; — investigate the reason.
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSortDesc((s) => !s)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-line text-fg hover:bg-hover transition self-start sm:self-auto shrink-0"
        >
          <ArrowUp size={13} className={cn('transition-transform', !sortDesc && 'rotate-180')} />
          {sortDesc ? 'Highest first' : 'Lowest first'}
        </button>
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Company</Th>
                <Th>FY</Th>
                <Th align="right">Tally</Th>
                <Th align="right">26AS</Th>
                <Th align="right">Difference</Th>
                <Th>Status</Th>
                <Th>Priority</Th>
                <Th>Contact</Th>
                <Th>Follow-up</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((c) => {
                const diff = Math.abs(c.tally - c.form26as);
                const latest = c.followups[c.followups.length - 1];
                return (
                  <tr key={c.id} className="hover:bg-hover transition-colors">
                    <td
                      className="px-3 py-2.5 cursor-pointer border-b border-line"
                      onClick={() => onOpen(c.id)}
                    >
                      <div className="font-medium text-sm text-fg truncate max-w-[220px]">{c.name}</div>
                      <div className="text-xs font-mono text-fg-3">{c.tan}</div>
                    </td>
                    <Td className="whitespace-nowrap">{c.fy}</Td>
                    <Td align="right" className="tabular-nums">{c.present.t ? fmtINR(c.tally) : '—'}</Td>
                    <Td align="right" className="tabular-nums">{c.present.a ? fmtINR(c.form26as) : '—'}</Td>
                    <Td align="right"><DiffCell diff={c.tally - c.form26as} /></Td>
                    <Td><StatusBadge status={c.finStatus} size="sm" /></Td>
                    <Td><PriorityBadge priority={priorityOf(diff)} /></Td>
                    <Td>
                      {c.contact ? (
                        <>
                          <div className="text-xs text-fg">{c.contact}</div>
                          <div className="text-xs text-fg-3">{c.email}</div>
                        </>
                      ) : (
                        <span className="text-xs text-fg-3">No Saarthi contact</span>
                      )}
                    </Td>
                    <Td>
                      {latest ? (
                        <StatusBadge status={latest.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" />
                      ) : (
                        <span className="text-xs text-fg-3">Not contacted</span>
                      )}
                    </Td>
                    <Td>
                      <button
                        type="button"
                        onClick={() => onQuickFollowup(c.id)}
                        className="text-xs font-semibold text-gold hover:underline whitespace-nowrap"
                      >
                        Add Follow-up →
                      </button>
                    </Td>
                  </tr>
                );
              })}
              {pageRows.length === 0 && (
                <tr>
                  <Td colSpan={10} align="center" className="py-8 text-fg-3">
                    No open discrepancies for this filter — nice work.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-end px-4 py-3 border-t border-line">
          <Pagination page={page} pageCount={pageCount} total={rows.length} onPage={setPage} />
        </div>
      </RevealItem>
    </PageReveal>
  );
}
