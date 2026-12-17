import { useMemo, useState } from 'react';
import { AlertTriangle, Check, Link2, Pencil, RotateCcw, Search, X } from 'lucide-react';
import type { Company, MatchEntity, PendingMatch, SaarthiRecord } from '@/types';
import { alpha, COLORS } from '@/lib/constants';
import { cn, fmtINR } from '@/lib/format';
import { ConfidenceBar, inputCls, Pagination, Td, Th } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

function MatchCompare({ e }: { e: MatchEntity }) {
  const row = (label: string, t: string, a: string, s: string) => (
    <tr>
      <Td className="whitespace-nowrap text-fg-2">{label}</Td>
      <Td><span className="text-xs">{t || '—'}</span></Td>
      <Td><span className="text-xs">{a || '—'}</span></Td>
      <Td><span className="text-xs">{s || '—'}</span></Td>
    </tr>
  );
  return (
    <div className="overflow-x-auto mt-2">
      <table className="w-full">
        <thead>
          <tr>
            <Th>Field</Th>
            <Th>Tally</Th>
            <Th>Form 26AS</Th>
            <Th>Saarthi 360</Th>
          </tr>
        </thead>
        <tbody>
          {row('Company', e.rawTallyName, e.rawAs26Name, e.saarthiName)}
          {row('TAN', e.tan, e.tan, e.saarthiTan)}
        </tbody>
      </table>
    </div>
  );
}

function ManualMapPicker({
  saarthiList,
  onPick,
  onCancel,
}: {
  saarthiList: SaarthiRecord[];
  onPick: (saarthiId: string) => void;
  onCancel: () => void;
}) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return saarthiList.slice(0, 8);
    return saarthiList
      .filter((r) => r.name.toLowerCase().includes(s) || (r.tan || '').toLowerCase().includes(s))
      .slice(0, 12);
  }, [q, saarthiList]);

  return (
    <div
      className="mt-3 rounded-lg border border-gold p-3"
      style={{ backgroundColor: alpha(COLORS.goldSoft, 25) }}
    >
      <div className="text-xs font-semibold mb-2 text-fg">Manually map to a Saarthi 360 company</div>
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search Saarthi master by name or TAN…"
        className={cn(inputCls, 'mb-2')}
      />
      <div className="max-h-48 overflow-y-auto space-y-1">
        {results.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => onPick(r.id)}
            className="w-full text-left rounded-md px-3 py-1.5 bg-surface/60 hover:bg-surface border border-line transition"
          >
            <div className="text-sm font-medium text-fg">{r.name}</div>
            <div className="text-2xs text-fg-3">
              {r.id} · TAN {r.tan || '—'}
            </div>
          </button>
        ))}
        {results.length === 0 && (
          <div className="text-xs py-3 text-center text-fg-3">No Saarthi records found.</div>
        )}
      </div>
      <div className="flex justify-end mt-2">
        <button type="button" onClick={onCancel} className="text-xs font-semibold text-fg-3 hover:text-fg">
          Cancel
        </button>
      </div>
    </div>
  );
}

export function MatchingPage({
  companies,
  saarthiList,
  pendingMatches,
  onConfirm,
  onReject,
  onManualMap,
  onClean,
  onConfirmPending,
  onRejectPending,
  canAct,
}: {
  companies: Company[];
  saarthiList: SaarthiRecord[];
  pendingMatches: PendingMatch[];
  onConfirm: (origTan: string) => void;
  onReject: (origTan: string) => void;
  onManualMap: (origTan: string, saarthiId: string) => void;
  onClean: (origTan: string) => void;
  onConfirmPending: (id: string) => void;
  onRejectPending: (id: string) => void;
  canAct: boolean;
}) {
  const [mapFor, setMapFor] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [paging, setPaging] = useState({ key: '', page: 1 });
  const page = paging.key === q ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: q, page: p });
  const PAGE = 12;

  const entities = useMemo(() => {
    const map = new Map<string, MatchEntity>();
    companies.forEach((c) => {
      let e = map.get(c.origTan);
      if (!e) {
        e = {
          origTan: c.origTan,
          tan: c.tan,
          name: c.name,
          rawTallyName: c.rawTallyName,
          rawAs26Name: c.rawAs26Name,
          stdTallyName: c.stdTallyName,
          stdAs26Name: c.stdAs26Name,
          saarthiName: c.saarthiName,
          saarthiId: c.saarthiId,
          saarthiTan: c.saarthiTan,
          pan: c.pan,
          gstin: c.gstin,
          matchConfidence: c.matchConfidence,
          matchBasis: c.matchBasis,
          matchStatus: c.matchStatus,
          tanMismatch: c.tanMismatch,
          matched: c.matched,
          cleaned: c.cleaned,
          tally: 0,
          as26: 0,
          saarthi: 0,
          fyCount: 0,
        };
        map.set(c.origTan, e);
      }
      e.tally += c.tally;
      e.as26 += c.form26as;
      e.saarthi += c.saarthi;
      e.fyCount++;
    });
    return [...map.values()];
  }, [companies]);

  const attention = entities.filter((e) => e.matchStatus === 'review' || e.matchStatus === 'rejected');

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    let list = entities;
    if (s) {
      list = list.filter(
        (e) =>
          e.name.toLowerCase().includes(s) ||
          (e.tan || '').toLowerCase().includes(s) ||
          e.rawTallyName.toLowerCase().includes(s) ||
          e.rawAs26Name.toLowerCase().includes(s),
      );
    }
    return [...list].sort((a, b) => a.matchConfidence - b.matchConfidence || a.name.localeCompare(b.name));
  }, [entities, q]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE));
  const pageRows = filtered.slice((page - 1) * PAGE, page * PAGE);

  return (
    <PageReveal className="space-y-5">
      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle size={16} style={{ color: COLORS.pending.text }} />
          <span className="text-sm font-semibold font-display text-fg">
            Requires Attention ({attention.length})
          </span>
        </div>
        <div className="text-xs mb-4 text-fg-2">
          Similar names with conflicting TANs, low-confidence name matches, and rejected matches. A fuzzy name match never overrides a conflicting TAN — resolve manually.
        </div>

        {attention.length === 0 ? (
          <div className="text-sm py-6 text-center text-fg-3">
            Nothing needs review — all companies are confidently matched.
          </div>
        ) : (
          <div className="space-y-3">
            {attention.map((e) => (
              <div
                key={e.origTan}
                className="rounded-lg border p-3.5 sm:p-4"
                style={{
                  borderColor: e.tanMismatch ? COLORS.less.border : COLORS.pending.border,
                  backgroundColor: alpha(e.tanMismatch ? COLORS.less.bg : COLORS.pending.bg, 35),
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {e.tanMismatch ? (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full border"
                        style={{ color: COLORS.less.text, backgroundColor: COLORS.less.bg, borderColor: COLORS.less.border }}
                      >
                        <AlertTriangle size={12} /> TAN Mismatch — Manual Review Required
                      </span>
                    ) : e.matchStatus === 'rejected' ? (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full border"
                        style={{ color: COLORS.missing.text, backgroundColor: COLORS.missing.bg, borderColor: COLORS.missing.border }}
                      >
                        <X size={12} /> Match Rejected
                      </span>
                    ) : (
                      <span
                        className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full border"
                        style={{ color: COLORS.pending.text, backgroundColor: COLORS.pending.bg, borderColor: COLORS.pending.border }}
                      >
                        Low Confidence — {e.matchConfidence}%
                      </span>
                    )}
                  </div>
                  <div className="text-sm mt-2 text-fg">
                    <span className="text-fg-2">Tally/26AS entity: </span>
                    <span className="font-semibold">{e.rawTallyName || e.rawAs26Name}</span>{' '}
                    <span className="text-fg-3">(TAN {e.tan})</span>
                  </div>
                  <div className="text-sm mt-0.5 text-fg">
                    <span className="text-fg-2">Saarthi suggestion: </span>
                    <span className="font-semibold">{e.saarthiName || 'None'}</span>
                    {e.saarthiTan && <span className="text-fg-3"> (TAN {e.saarthiTan})</span>}
                  </div>
                  {e.tanMismatch && (
                    <div className="text-xs mt-1" style={{ color: COLORS.less.text }}>
                      Names look alike but TANs differ ({e.tan} vs {e.saarthiTan}). Correct a TAN via Edit, or reject the suggestion.
                    </div>
                  )}
                  <MatchCompare e={e} />
                  {mapFor === e.origTan && (
                    <ManualMapPicker
                      saarthiList={saarthiList}
                      onPick={(sid) => {
                        onManualMap(e.origTan, sid);
                        setMapFor(null);
                      }}
                      onCancel={() => setMapFor(null)}
                    />
                  )}
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {e.matchStatus !== 'rejected' && (
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => onConfirm(e.origTan)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition',
                        !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90',
                      )}
                      style={{ backgroundColor: COLORS.match.solid }}
                    >
                      <Check size={14} /> Confirm Match
                    </button>
                  )}
                  {e.matchStatus !== 'rejected' ? (
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => onReject(e.origTan)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition',
                        !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-surface',
                      )}
                      style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}
                    >
                      <X size={14} /> Reject Match
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => onConfirm(e.origTan)}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition',
                        !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-surface',
                      )}
                      style={{ borderColor: COLORS.match.border, color: COLORS.match.text }}
                    >
                      <RotateCcw size={14} /> Restore Match
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => setMapFor(mapFor === e.origTan ? null : e.origTan)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-line text-fg transition',
                      !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-surface',
                    )}
                  >
                    <Link2 size={14} /> Manually Map
                  </button>
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onClean(e.origTan)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-line text-fg transition',
                      !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-surface',
                    )}
                  >
                    <Pencil size={14} /> Edit / Clean Data
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </RevealItem>

      {pendingMatches.length > 0 && (
        <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
          <div className="text-sm font-semibold mb-1 font-display text-fg">
            New Records From CSV Upload ({pendingMatches.length})
          </div>
          <div className="text-xs mb-4 text-fg-2">
            Records from your uploaded file that could not be confidently matched to a known TAN.
          </div>
          <div className="space-y-3">
            {pendingMatches.map((pm) => (
              <div
                key={pm.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-line p-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-fg">
                    <span className="text-fg-2">Record from {pm.source} ({pm.fy}): </span>
                    <span className="font-semibold">"{pm.rawName}"</span>
                    {pm.rawTAN && <span className="text-fg-3"> · TAN {pm.rawTAN}</span>} ·{' '}
                    <span className="tabular-nums">{fmtINR(pm.tdsAmount)}</span>
                  </div>
                  <div className="text-sm mt-0.5 text-fg">
                    <span className="text-fg-2">Suggested match: </span>
                    <span className="font-semibold">{pm.suggestedName || 'No confident suggestion'}</span>
                  </div>
                  <div className="mt-2">
                    <ConfidenceBar value={pm.confidence} />
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onConfirmPending(pm.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition',
                      !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90',
                    )}
                    style={{ backgroundColor: COLORS.match.solid }}
                  >
                    <Check size={14} /> Confirm
                  </button>
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => onRejectPending(pm.id)}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition',
                      !canAct ? 'opacity-50 cursor-not-allowed' : 'hover:bg-hover',
                    )}
                    style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}
                  >
                    <X size={14} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </RevealItem>
      )}

      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="text-sm font-semibold font-display text-fg mb-1">All Companies — Data Cleaning</div>
        <div className="text-xs mb-3 text-fg-2">
          Every entity, showing the raw imported name versus the standardized name the cleaning engine produced. Edit any identity field manually.
        </div>
        <div className="relative max-w-md mb-3">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-fg-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search companies to clean…"
            className="w-full rounded-lg border border-line bg-surface pl-9 pr-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <Th>Imported (raw)</Th>
                <Th>Standardized</Th>
                <Th>Canonical (Saarthi)</Th>
                <Th>TAN</Th>
                <Th>Match</Th>
                <Th align="center">FYs</Th>
                <Th>Action</Th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((e) => (
                <tr key={e.origTan} className="hover:bg-hover">
                  <Td>
                    <div className="text-xs">{e.rawTallyName || e.rawAs26Name || '—'}</div>
                    {e.rawAs26Name && e.rawTallyName && e.rawAs26Name !== e.rawTallyName && (
                      <div className="text-2xs text-fg-3">26AS: {e.rawAs26Name}</div>
                    )}
                  </Td>
                  <Td>
                    <span className="text-xs text-fg-2">{e.stdTallyName || e.stdAs26Name || '—'}</span>
                  </Td>
                  <Td>
                    <span className="text-xs font-medium">
                      {e.saarthiName || <span className="text-fg-3">Not in Saarthi</span>}
                    </span>
                  </Td>
                  <Td>
                    <span className="tabular-nums font-mono text-xs">{e.tan || '—'}</span>
                    {e.tanMismatch && (
                      <AlertTriangle size={11} className="inline ml-1" style={{ color: COLORS.less.text }} />
                    )}
                  </Td>
                  <Td>
                    <div className="min-w-[110px]">
                      <ConfidenceBar value={e.matchConfidence} mismatch={e.tanMismatch} />
                    </div>
                  </Td>
                  <Td align="center">
                    <span className="tabular-nums text-xs">{e.fyCount}</span>
                  </Td>
                  <Td>
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={() => onClean(e.origTan)}
                      className="text-xs font-semibold inline-flex items-center gap-1 text-gold hover:underline disabled:opacity-50 whitespace-nowrap"
                    >
                      <Pencil size={12} /> Edit / Clean
                    </button>
                  </Td>
                </tr>
              ))}
              {pageRows.length === 0 && (
                <tr>
                  <Td colSpan={7} align="center" className="py-8 text-fg-3">
                    No companies found.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-3 mt-1 border-t border-line">
          <span className="text-xs text-fg-3">
            Showing {pageRows.length ? (page - 1) * PAGE + 1 : 0}–{(page - 1) * PAGE + pageRows.length} of {filtered.length} companies
          </span>
          <Pagination page={page} pageCount={pageCount} total={filtered.length} onPage={setPage} />
        </div>
      </RevealItem>
    </PageReveal>
  );
}
