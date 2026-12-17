import type { ChangeEvent } from 'react';
import { CheckCircle2, CircleCheck, RotateCcw, UploadCloud } from 'lucide-react';
import type { GoTo, ImportHistoryEntry, ImportResult, LoadedSources, SourceKey } from '@/types';
import type { DatasetCounts } from '@/data/dataset';
import { alpha, COLORS } from '@/lib/constants';
import { cn, fmtDate } from '@/lib/format';
import { StatusBadge, Td, Th } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

export function ImportPage({
  loaded,
  onLoadSource,
  onUnloadAll,
  onFileUpload,
  importResult,
  importHistory,
  canAct,
  goTo,
  counts,
}: {
  loaded: LoadedSources;
  onLoadSource: (key: SourceKey, label: string, records: number) => void;
  onUnloadAll: () => void;
  onFileUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  importResult: ImportResult | null;
  importHistory: ImportHistoryEntry[];
  canAct: boolean;
  goTo: GoTo;
  counts: DatasetCounts;
}) {
  const datasets: { key: SourceKey; name: string; label: string; records: number; color: string; desc: string }[] = [
    {
      key: 'tally',
      name: 'Tally_Import',
      label: 'Tally',
      records: counts.tallyTxns,
      color: COLORS.tally,
      desc: 'Books of accounts — TDS deducted & recorded by the company',
    },
    {
      key: 'as26',
      name: '26AS_Import',
      label: 'Form 26AS',
      records: counts.as26Txns,
      color: COLORS.as26,
      desc: 'Government statement — TDS reported to the department',
    },
  ];

  return (
    <PageReveal className="space-y-5">
      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="text-sm font-semibold font-display text-fg">Primary Datasets</div>
          <button
            type="button"
            onClick={onUnloadAll}
            disabled={!canAct}
            className="text-xs font-semibold text-fg-3 hover:text-fg disabled:opacity-40 transition"
          >
            Reset (unload all)
          </button>
        </div>
        <div className="text-xs mb-4 text-fg-2">
          Load the real Tally and Form 26AS exports. Reconciliation, dashboard and reports recalculate from whatever is loaded.
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {datasets.map((ds) => {
            const isLoaded = loaded[ds.key];
            return (
              <div
                key={ds.key}
                className="rounded-xl border p-4 transition"
                style={{
                  borderColor: isLoaded ? COLORS.match.border : COLORS.border,
                  backgroundColor: isLoaded ? alpha(COLORS.match.bg, 45) : COLORS.surface,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ds.color }} />
                      <span className="font-semibold text-sm text-fg">{ds.name}</span>
                    </div>
                    <div className="text-xs mt-1 text-fg-2">{ds.desc}</div>
                    <div className="text-xs mt-2 tabular-nums text-fg-3">
                      {ds.records.toLocaleString('en-IN')} transaction records
                    </div>
                  </div>
                  {isLoaded && (
                    <span
                      className="inline-flex items-center gap-1 text-2xs font-semibold px-2 py-0.5 rounded-full border shrink-0"
                      style={{
                        color: COLORS.match.text,
                        backgroundColor: COLORS.match.bg,
                        borderColor: COLORS.match.border,
                      }}
                    >
                      <CheckCircle2 size={12} /> Loaded
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onLoadSource(ds.key, ds.label, ds.records)}
                  disabled={!canAct}
                  className={cn(
                    'mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition',
                    !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90',
                  )}
                  style={{
                    backgroundColor: isLoaded ? COLORS.surface : ds.color,
                    color: isLoaded ? ds.color : '#ffffff',
                    border: isLoaded ? `1px solid ${ds.color}` : '1px solid transparent',
                  }}
                >
                  {isLoaded ? (
                    <>
                      <RotateCcw size={15} /> Reload {ds.label}
                    </>
                  ) : (
                    <>
                      <UploadCloud size={15} /> Load {ds.label}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="text-sm font-semibold mb-1 font-display text-fg">Add More Records (CSV)</div>
        <div className="text-xs mb-4 text-fg-2">
          Upload an additional Tally/26AS extract. Records that cannot be matched to a known TAN are sent to Data Cleaning &amp; Matching for review.
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <label
            className={cn(
              'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold border border-line text-fg hover:bg-hover transition cursor-pointer',
              !canAct && 'opacity-50 pointer-events-none',
            )}
          >
            <UploadCloud size={16} /> Upload File (CSV)
            <input type="file" accept=".csv" className="hidden" onChange={onFileUpload} disabled={!canAct} />
          </label>
          <span className="text-xs text-fg-3">Expected columns: Company Name, TAN, FY, TDS Amount</span>
        </div>
      </RevealItem>

      {importResult && (
        <RevealItem>
          <div className="bg-surface rounded-xl border p-4 sm:p-5" style={{ borderColor: COLORS.match.border }}>
          <div className="flex items-center gap-2 mb-3">
            <CircleCheck size={18} style={{ color: COLORS.match.text }} />
            <span className="text-sm font-semibold font-display text-fg">Import Completed</span>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg p-3 bg-surface-2">
              <div className="text-xs text-fg-2">Records Processed</div>
              <div className="text-xl font-bold tabular-nums text-fg">
                {importResult.processed.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.match.bg }}>
              <div className="text-xs" style={{ color: COLORS.match.text }}>Matched</div>
              <div className="text-xl font-bold tabular-nums" style={{ color: COLORS.match.text }}>
                {importResult.matched.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.missing.bg }}>
              <div className="text-xs text-fg-2">Duplicates</div>
              <div className="text-xl font-bold tabular-nums text-fg">{importResult.duplicates}</div>
            </div>
            <div className="rounded-lg p-3" style={{ backgroundColor: COLORS.pending.bg }}>
              <div className="text-xs" style={{ color: COLORS.pending.text }}>Require Review</div>
              <div className="text-xl font-bold tabular-nums" style={{ color: COLORS.pending.text }}>
                {importResult.review}
              </div>
            </div>
          </div>
          {importResult.review > 0 && (
            <button
              type="button"
              onClick={() => goTo('matching')}
              className="mt-3 text-xs font-semibold underline text-gold"
            >
              Review flagged records on Data Cleaning &amp; Matching →
            </button>
          )}
          </div>
        </RevealItem>
      )}

      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-sm font-semibold font-display text-fg">Recent Imports</span>
          <button
            type="button"
            onClick={() => goTo('importhistory')}
            className="text-xs font-semibold text-gold hover:underline"
          >
            View Full Import History →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Date</Th>
                <Th>Source</Th>
                <Th>FY</Th>
                <Th align="right">Records</Th>
                <Th>Status</Th>
                <Th>Imported By</Th>
              </tr>
            </thead>
            <tbody>
              {importHistory.slice(0, 5).map((h) => (
                <tr key={h.id} className="hover:bg-hover">
                  <Td className="whitespace-nowrap">{fmtDate(h.date)}</Td>
                  <Td>{h.source}</Td>
                  <Td>{h.fy}</Td>
                  <Td align="right" className="tabular-nums">{h.records.toLocaleString('en-IN')}</Td>
                  <Td><StatusBadge status="MATCH" size="sm" /></Td>
                  <Td>{h.importedBy}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </RevealItem>
    </PageReveal>
  );
}
