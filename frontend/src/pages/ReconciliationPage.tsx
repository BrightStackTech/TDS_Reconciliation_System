import { useMemo, useState, type Dispatch, type MouseEvent, type SetStateAction } from 'react';
import { AlertTriangle, Pencil, Search } from 'lucide-react';
import type { Company, DispStatus, ReconFilter, SortKey } from '@/types';
import { COLORS, STATUS_META } from '@/lib/constants';
import { filterByFY, matchesCoverage } from '@/lib/engine';
import { fmtINR } from '@/lib/format';
import {
  CoverageFilterMenu,
  CoveragePill,
  DiffCell,
  Pagination,
  Select,
  StatusBadge,
  Td,
  Th,
} from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

const STATUS_OPTIONS: ('All' | DispStatus)[] = [
  'All',
  'MATCH',
  'LESS',
  'EXCESS',
  'MISSING',
  'PENDING REVIEW',
  'RESOLVED',
];

export function ReconciliationPage({
  companies,
  globalFY,
  filter,
  setFilter,
  onOpen,
  onCoverageClick,
  onClean,
}: {
  companies: Company[];
  globalFY: string;
  filter: ReconFilter;
  setFilter: Dispatch<SetStateAction<ReconFilter>>;
  onOpen: (id: string) => void;
  onCoverageClick: (company: Company, e: MouseEvent<HTMLButtonElement>) => void;
  onClean: (origTan: string) => void;
}) {
  const filterKey = `${globalFY}|${filter.search}|${filter.status}|${filter.coverage}|${filter.sort}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });
  const PAGE = 18;

  const rows = useMemo(() => {
    let list = filterByFY(companies, globalFY);
    if (filter.search.trim()) {
      const q = filter.search.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.tan.toLowerCase().includes(q) ||
          c.rawTallyName.toLowerCase().includes(q) ||
          c.rawAs26Name.toLowerCase().includes(q),
      );
    }
    if (filter.status !== 'All') list = list.filter((c) => c.dispStatus === filter.status);
    list = list.filter((c) => matchesCoverage(c, filter.coverage));
    list = [...list];
    if (filter.sort === 'diff_desc') list.sort((a, b) => Math.abs(b.tally - b.form26as) - Math.abs(a.tally - a.form26as));
    else if (filter.sort === 'diff_asc') list.sort((a, b) => Math.abs(a.tally - a.form26as) - Math.abs(b.tally - b.form26as));
    else if (filter.sort === 'tally_desc') list.sort((a, b) => b.tally - a.tally);
    else if (filter.sort === 'name_asc') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (filter.sort === 'conf_asc') list.sort((a, b) => a.matchConfidence - b.matchConfidence);
    return list;
  }, [companies, globalFY, filter]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE));
  const pageRows = rows.slice((page - 1) * PAGE, page * PAGE);

  return (
    <PageReveal className="space-y-4">
      <RevealItem className="bg-surface rounded-xl border border-line p-3 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
          <input
            value={filter.search}
            onChange={(e) => setFilter((f) => ({ ...f, search: e.target.value }))}
            placeholder="Search by company, TAN or source name…"
            className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <CoverageFilterMenu
          value={filter.coverage}
          onChange={(v) => setFilter((f) => ({ ...f, coverage: v }))}
        />
        <Select
          ariaLabel="Filter by status"
          value={filter.status}
          onChange={(v) => setFilter((f) => ({ ...f, status: v as 'All' | DispStatus }))}
          options={STATUS_OPTIONS.map((s) => ({
            value: s,
            label: s === 'All' ? 'All Statuses' : STATUS_META[s].label,
          }))}
          className="w-full sm:w-auto"
          buttonClassName="w-full sm:w-auto"
        />
        <Select
          ariaLabel="Sort reconciliation rows"
          align="right"
          value={filter.sort}
          onChange={(v) => setFilter((f) => ({ ...f, sort: v as SortKey }))}
          options={[
            { value: 'diff_desc', label: 'Sort: Difference (High → Low)' },
            { value: 'diff_asc', label: 'Sort: Difference (Low → High)' },
            { value: 'tally_desc', label: 'Sort: Tally TDS (High → Low)' },
            { value: 'name_asc', label: 'Sort: Company (A–Z)' },
            { value: 'conf_asc', label: 'Sort: Match Confidence (Low → High)' },
          ]}
          className="w-full sm:w-auto"
          buttonClassName="w-full sm:w-auto"
        />
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Company</Th>
                <Th>TAN</Th>
                <Th>FY</Th>
                <Th align="right">Tally TDS</Th>
                <Th align="right">26AS TDS</Th>
                <Th align="right">Saarthi TDS</Th>
                <Th align="right">Difference</Th>
                <Th>Financial Status</Th>
                <Th>Source Coverage</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((c) => (
                <tr
                  key={c.id}
                  className="hover:bg-hover cursor-pointer transition-colors"
                  onClick={() => onOpen(c.id)}
                >
                  <Td>
                    <div className="font-medium flex items-center gap-1.5">
                      {c.tanMismatch && (
                        <span title="TAN mismatch — manual review" className="shrink-0">
                          <AlertTriangle size={13} style={{ color: COLORS.less.text }} />
                        </span>
                      )}
                      <span className="truncate max-w-[240px]">{c.name}</span>
                    </div>
                    {c.matchConfidence > 0 && c.matchConfidence < 100 && (
                      <div className="text-2xs text-fg-3">
                        {c.matchBasis} · {c.matchConfidence}%
                      </div>
                    )}
                  </Td>
                  <Td>
                    <span className="tabular-nums font-mono text-xs">{c.tan || '—'}</span>
                  </Td>
                  <Td className="whitespace-nowrap">{c.fy}</Td>
                  <Td align="right" className={c.present.t ? 'tabular-nums text-fg' : 'tabular-nums text-fg-3'}>
                    {c.present.t ? fmtINR(c.tally) : '—'}
                  </Td>
                  <Td align="right" className={c.present.a ? 'tabular-nums text-fg' : 'tabular-nums text-fg-3'}>
                    {c.present.a ? fmtINR(c.form26as) : '—'}
                  </Td>
                  <Td align="right" className={c.present.s ? 'tabular-nums text-fg' : 'tabular-nums text-fg-3'}>
                    {c.present.s ? fmtINR(c.saarthi) : '—'}
                  </Td>
                  <Td align="right">
                    <DiffCell diff={c.tally - c.form26as} />
                  </Td>
                  <Td>
                    <StatusBadge status={c.dispStatus} size="sm" />
                  </Td>
                  <Td>
                    <CoveragePill company={c} onClick={onCoverageClick} size="sm" />
                  </Td>
                  <Td>
                    <div className="flex items-center gap-2 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onOpen(c.id)}
                        className="text-xs font-semibold text-gold hover:underline"
                      >
                        View
                      </button>
                      <button
                        type="button"
                        onClick={() => onClean(c.origTan)}
                        className="text-xs font-semibold inline-flex items-center gap-0.5 text-fg-2 hover:text-fg"
                      >
                        <Pencil size={11} /> Clean
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
              {pageRows.length === 0 && (
                <tr>
                  <Td colSpan={10} align="center" className="py-8 text-fg-3">
                    No companies match these filters.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 px-4 py-3 border-t border-line">
          <span className="text-xs text-fg-3">
            Showing {pageRows.length ? (page - 1) * PAGE + 1 : 0}–{(page - 1) * PAGE + pageRows.length} of {rows.length}
          </span>
          <Pagination page={page} pageCount={pageCount} total={rows.length} onPage={setPage} />
        </div>
      </RevealItem>
    </PageReveal>
  );
}
