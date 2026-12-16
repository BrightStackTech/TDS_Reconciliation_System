import { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  History,
  Info,
  Mail,
  Pencil,
  Phone as PhoneIcon,
  PhoneCall,
  Plus,
  Users,
  X,
} from 'lucide-react';
import type { Company, Tone } from '@/types';
import { COLORS } from '@/lib/constants';
import { cn, fmtDate, fmtDateTime, fmtINR } from '@/lib/format';
import { normStd } from '@/lib/generators';
import { ConfidenceBar, CoveragePill, DiffCell, Modal, StatusBadge, Td, Th } from './ui';

interface MatchNote {
  ok: boolean | null;
  note: string;
}

function SourceComparisonTable({ c }: { c: Company }) {
  const nameMatch: MatchNote = (() => {
    const names: string[] = [];
    if (c.present.t) names.push(normStd(c.rawTallyName));
    if (c.present.a) names.push(normStd(c.rawAs26Name));
    if (c.matched && c.saarthiName) names.push(normStd(c.saarthiName));
    if (names.length < 2) return { ok: null, note: 'Single source' };
    return names.every((n) => n === names[0])
      ? { ok: true, note: 'Consistent' }
      : { ok: false, note: 'Varies' };
  })();

  const tanMatch: MatchNote = (() => {
    const tans: string[] = [];
    if (c.present.t) tans.push(c.tan);
    if (c.present.a) tans.push(c.tan);
    if (c.matched && c.saarthiTan) tans.push(c.saarthiTan);
    const uniq = [...new Set(tans.filter(Boolean))];
    if (uniq.length < 2) return { ok: null, note: uniq.length ? 'Single source' : '—' };
    if (c.tanMismatch) return { ok: false, note: 'TAN mismatch' };
    return uniq.length === 1 ? { ok: true, note: 'Consistent' } : { ok: false, note: 'Differs' };
  })();

  const rows: { field: string; t: string; a: string; s: string; m: MatchNote }[] = [
    { field: 'Company Name', t: c.rawTallyName, a: c.rawAs26Name, s: c.saarthiName || '', m: nameMatch },
    { field: 'TAN', t: c.present.t ? c.tan : '', a: c.present.a ? c.tan : '', s: c.saarthiTan || '', m: tanMatch },
    { field: 'PAN', t: '', a: '', s: c.pan || '', m: { ok: null, note: 'Saarthi only' } },
    { field: 'GSTIN', t: '', a: '', s: c.gstin || '', m: { ok: null, note: 'Saarthi only' } },
  ];

  const MatchCell = ({ m }: { m: MatchNote }) => {
    if (m.ok === true) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: COLORS.match.text }}>
          <Check size={13} />
          {m.note}
        </span>
      );
    }
    if (m.ok === false) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: COLORS.less.text }}>
          <AlertTriangle size={13} />
          {m.note}
        </span>
      );
    }
    return <span className="text-xs text-fg-3">{m.note}</span>;
  };

  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full">
        <thead>
          <tr className="bg-surface-2">
            <Th>Field</Th>
            <Th>Tally</Th>
            <Th>Form 26AS</Th>
            <Th>Saarthi 360</Th>
            <Th>Cross-source</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.field}>
              <Td className="whitespace-nowrap">
                <span className="font-medium text-xs text-fg-2">{r.field}</span>
              </Td>
              <Td>
                <span className={cn('text-xs', r.t ? 'text-fg' : 'text-fg-3')}>{r.t || '—'}</span>
              </Td>
              <Td>
                <span className={cn('text-xs', r.a ? 'text-fg' : 'text-fg-3')}>{r.a || '—'}</span>
              </Td>
              <Td>
                <span className={cn('text-xs', r.s ? 'text-fg' : 'text-fg-3')}>{r.s || '—'}</span>
              </Td>
              <Td>
                <MatchCell m={r.m} />
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReconExplanation({ c }: { c: Company }) {
  const diff = c.tally - c.form26as;
  const abs = Math.abs(diff);
  let title: string;
  let body: string;
  let tone: Tone;

  if (c.tanMismatch) {
    tone = COLORS.pending;
    title = 'Identity conflict — manual review required';
    body =
      'A Saarthi 360 record has a similar company name but a different TAN. The system did not merge them automatically. Verify which TAN is correct before reconciling the amounts.';
  } else if (c.matchStatus === 'review') {
    tone = COLORS.pending;
    title = 'Low-confidence match — confirm identity first';
    body =
      'This company was matched to Saarthi 360 only by a fuzzy name similarity. Confirm or reject the match on the Data Cleaning & Matching screen before acting on the numbers.';
  } else if (!c.present.a && c.present.t) {
    tone = COLORS.missing;
    title = 'Present in Tally, absent in Form 26AS';
    body =
      'TDS is recorded in the books but does not appear in Form 26AS for this period. Common causes: the deductor has not filed or has filed against a different TAN/PAN, or a timing difference across quarters. Confirm with the client before treating it as short-deducted.';
  } else if (!c.present.t && c.present.a) {
    tone = COLORS.missing;
    title = 'Present in Form 26AS, absent in Tally';
    body =
      'Form 26AS shows a credit that is not booked in Tally. Likely an unrecorded entry or a booking under a different ledger. Reconcile the books rather than assuming an excess.';
  } else if (abs <= 0.5) {
    tone = COLORS.match;
    title = 'Reconciled — no action needed';
    body = 'Tally and Form 26AS agree for this period within the configured tolerance.';
  } else if (diff > 0) {
    tone = COLORS.excess;
    title = 'Books exceed Form 26AS';
    body =
      'Tally records more TDS than Form 26AS reflects. This is a difference to investigate, not a confirmed excess. Check for entries booked but not yet reflected, TAN errors, or a timing gap across quarters.';
  } else {
    tone = COLORS.less;
    title = 'Form 26AS exceeds books';
    body =
      'Form 26AS reflects more TDS than is booked in Tally. Investigate before concluding anything: it may be an unbooked credit, a duplicate in 26AS, or a mapping error. A difference is not automatically "the client paid less".';
  }

  return (
    <div
      className="rounded-lg p-3.5 text-xs border"
      style={{ backgroundColor: tone.bg, color: tone.text, borderColor: tone.border }}
    >
      <div className="font-semibold mb-1 flex items-center gap-1.5">
        <Info size={14} />
        {title}
      </div>
      <div className="leading-relaxed">{body}</div>
    </div>
  );
}

export function CompanyDrilldown({
  company: c,
  onClose,
  onAddFollowup,
  onResolve,
  onClean,
  onConfirm,
  onReject,
  canAct,
  canResolve,
}: {
  company: Company;
  onClose: () => void;
  onAddFollowup: (c: Company) => void;
  onResolve: (c: Company) => void;
  onClean: (c: Company) => void;
  onConfirm: (c: Company) => void;
  onReject: (c: Company) => void;
  canAct: boolean;
  canResolve: boolean;
}) {
  const [tab, setTab] = useState<'overview' | 'transactions' | 'followups'>('overview');
  const diff = c.tally - c.form26as;
  const isReview = c.matchStatus === 'review' || c.tanMismatch;
  const tallyTotal = c.transactions.tally.reduce((s, t) => s + t.amount, 0);
  const as26Total = c.transactions.as26.reduce((s, t) => s + t.amount, 0);
  const sortedTally = [...c.transactions.tally].sort((a, b) => (a.date < b.date ? 1 : -1));

  const tabs: { key: 'overview' | 'transactions' | 'followups'; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'transactions', label: `Transactions (${c.transactions.tally.length + c.transactions.as26.length})` },
    { key: 'followups', label: `Follow-ups (${c.followups.length})` },
  ];

  const sourceCards: { lbl: string; val: number; on: boolean; col: string }[] = [
    { lbl: 'Tally', val: c.tally, on: c.present.t, col: COLORS.tally },
    { lbl: 'Form 26AS', val: c.form26as, on: c.present.a, col: COLORS.as26 },
    { lbl: 'Saarthi 360', val: c.saarthi, on: c.present.s, col: COLORS.saarthi },
  ];

  return (
    <Modal onClose={onClose} width={860}>
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-line sticky top-0 bg-surface z-10">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Building2 size={18} className="text-gold shrink-0" />
              <h2 className="text-base sm:text-lg font-bold font-display truncate text-fg">{c.name}</h2>
              {c.cleaned && (
                <span
                  className="inline-flex items-center gap-1 text-2xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ color: COLORS.match.text, backgroundColor: COLORS.match.bg }}
                >
                  <CheckCircle2 size={11} />
                  Reviewed
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-surface-2 text-fg-2">
                TAN {c.tan}
              </span>
              <span className="text-xs text-fg-3">FY {c.fy}</span>
              <StatusBadge status={c.dispStatus} size="sm" />
              <CoveragePill company={c} size="sm" />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-hover shrink-0 text-fg-3 hover:text-fg"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        {/* Action bar */}
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {isReview && canAct && (
            <>
              <button
                type="button"
                onClick={() => onConfirm(c)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition"
                style={{ backgroundColor: COLORS.match.solid }}
              >
                <Check size={13} />
                Confirm Match
              </button>
              <button
                type="button"
                onClick={() => onReject(c)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border hover:bg-hover transition"
                style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}
              >
                <X size={13} />
                Reject Match
              </button>
            </>
          )}
          {!c.resolved && canAct && (
            <button
              type="button"
              onClick={() => onAddFollowup(c)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-line text-fg hover:bg-hover transition"
            >
              <PhoneCall size={13} />
              Add Follow-up
            </button>
          )}
          {!c.resolved && canResolve && Math.abs(diff) > 0.5 && (
            <button
              type="button"
              onClick={() => onResolve(c)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition"
              style={{ backgroundColor: COLORS.resolved.solid }}
            >
              <CheckCircle2 size={13} />
              Mark Resolved
            </button>
          )}
          {canAct && (
            <button
              type="button"
              onClick={() => onClean(c)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-line text-fg hover:bg-hover transition"
            >
              <Pencil size={13} />
              Edit / Clean
            </button>
          )}
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 mt-4 -mb-4 sm:-mb-5 overflow-x-auto">
          {tabs.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                'px-3 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap',
                tab === item.key ? 'border-gold text-fg' : 'border-transparent text-fg-3 hover:text-fg',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        {tab === 'overview' && (
          <div className="space-y-5">
            {/* Identity */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
                Company Identity
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 rounded-lg border border-line p-4">
                {[
                  ['Canonical name', c.name],
                  ['TAN', c.tan],
                  ['PAN', c.pan || '— (not in Saarthi)'],
                  ['GSTIN', c.gstin || '— (not in Saarthi)'],
                  ['Saarthi 360 ID', c.saarthiId || 'Not mapped'],
                  ['Match basis', c.matchBasis || '—'],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div className="text-2xs uppercase tracking-wide text-fg-3">{k}</div>
                    <div className="text-sm font-medium mt-0.5 break-words text-fg">{v}</div>
                  </div>
                ))}
              </div>
              <div className="mt-2">
                <ConfidenceBar value={c.matchConfidence} mismatch={c.tanMismatch} />
              </div>
            </div>

            {/* Contact */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
                Primary Saarthi 360 Contact
              </div>
              {c.contact ? (
                <div className="rounded-lg border border-line p-4 flex items-center gap-4 flex-wrap">
                  <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 bg-gold-soft text-gold">
                    {c.contact
                      .split(' ')
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join('')}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-fg">{c.contact}</div>
                    <div className="text-xs text-fg-3">{c.dept}</div>
                  </div>
                  <div className="flex items-center gap-4 flex-wrap sm:ml-auto">
                    <span className="inline-flex items-center gap-1.5 text-xs text-fg-2">
                      <Mail size={13} />
                      {c.email}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-fg-2">
                      <PhoneIcon size={13} />
                      {c.phone}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-line p-4 text-xs text-center text-fg-3">
                  No Saarthi 360 record is mapped, so no contact is available. Use Manually Map on the matching screen to link one.
                </div>
              )}

              {c.alternateContacts.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  <div className="text-2xs font-semibold text-fg-2">Alternate contacts</div>
                  {c.alternateContacts.map((ct, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-line p-2.5 flex items-center gap-3 text-xs flex-wrap"
                    >
                      <Users size={13} style={{ color: COLORS.saarthi }} />
                      <span className="font-semibold text-fg">{ct.name}</span>
                      <span className="text-fg-3">
                        {ct.designation}
                        {ct.department ? ` · ${ct.department}` : ''}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-full bg-surface-2 text-fg-2">
                        {ct.contactType}
                      </span>
                      {ct.email && (
                        <span className="inline-flex items-center gap-1 sm:ml-auto text-fg-2">
                          <Mail size={11} />
                          {ct.email}
                        </span>
                      )}
                      {ct.phone && (
                        <span className="inline-flex items-center gap-1 text-fg-2">
                          <PhoneIcon size={11} />
                          {ct.phone}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Source comparison */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
                Source Comparison
              </div>
              <SourceComparisonTable c={c} />
            </div>

            {/* Financial reconciliation */}
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
                Financial Reconciliation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                {sourceCards.map(({ lbl, val, on, col }) => (
                  <div key={lbl} className="rounded-lg border border-line p-3">
                    <div className="text-2xs uppercase tracking-wide font-semibold" style={{ color: col }}>
                      {lbl}
                    </div>
                    <div
                      className={cn(
                        'text-lg font-bold font-display tabular-nums mt-1',
                        on ? 'text-fg' : 'text-fg-3',
                      )}
                    >
                      {on ? fmtINR(val) : '—'}
                    </div>
                    <div className="text-2xs mt-0.5 text-fg-3">{on ? 'Reported' : 'No data'}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg p-3 mb-3 bg-surface-2">
                <div>
                  <span className="text-xs font-semibold text-fg-2">Difference (Tally − 26AS)</span>
                  <div className="text-2xs text-fg-3">
                    Saarthi 360 is a cross-check and does not change this figure.
                  </div>
                </div>
                <DiffCell diff={diff} />
              </div>
              <ReconExplanation c={c} />
              {Math.abs(diff) > 0.5 && !c.tanMismatch && c.matchStatus !== 'review' && (
                <div className="mt-2 text-xs text-fg-2">
                  <span className="font-semibold">Likely resolution reasons: </span>
                  {(diff < 0
                    ? ['TDS deducted but not reflected in 26AS', 'Timing difference', 'Duplicate entry in 26AS']
                    : ['TDS incorrectly recorded in Tally', 'Wrong TAN', 'Timing difference']
                  ).join(' · ')}
                </div>
              )}
            </div>

            {c.resolved && c.resolution && (
              <div
                className="rounded-lg p-3.5 border"
                style={{ backgroundColor: COLORS.resolved.bg, borderColor: COLORS.resolved.border }}
              >
                <div
                  className="text-xs font-semibold mb-1 flex items-center gap-1.5"
                  style={{ color: COLORS.resolved.text }}
                >
                  <CheckCircle2 size={14} />
                  Resolved
                </div>
                <div className="text-xs text-fg">
                  Reason: {c.resolution.reason}
                  {c.resolution.remarks ? ` — ${c.resolution.remarks}` : ''}
                </div>
                <div className="text-2xs mt-1 text-fg-3">
                  by {c.resolution.resolvedBy} on {fmtDate(c.resolution.date)}
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'transactions' && (
          <div className="space-y-5">
            <div className="rounded-lg p-3 text-xs bg-surface-2 text-fg-2">
              These are the actual imported records for FY {c.fy}. Tally entries carry transaction dates; Form 26AS entries are credit lines without dates in the import.
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: COLORS.tally }}>
                    Tally Ledger ({c.transactions.tally.length})
                  </span>
                  <span className="text-xs font-bold tabular-nums text-fg">{fmtINR(tallyTotal)}</span>
                </div>
                <div className="rounded-lg border border-line overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-surface-2">
                        <Th>Date</Th>
                        <Th align="right">TDS Amount</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {sortedTally.map((t, i) => (
                        <tr key={i}>
                          <Td className="whitespace-nowrap">
                            <span className="text-xs">{fmtDate(t.date)}</span>
                          </Td>
                          <Td align="right">
                            <span
                              className="text-xs tabular-nums font-medium"
                              style={{ color: t.amount < 0 ? COLORS.less.text : COLORS.textPrimary }}
                            >
                              {fmtINR(t.amount)}
                            </span>
                          </Td>
                        </tr>
                      ))}
                      {sortedTally.length === 0 && (
                        <tr>
                          <Td colSpan={2} align="center" className="py-4 text-xs text-fg-3">
                            No Tally entries for this period.
                          </Td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: COLORS.as26 }}>
                    Form 26AS Credits ({c.transactions.as26.length})
                  </span>
                  <span className="text-xs font-bold tabular-nums text-fg">{fmtINR(as26Total)}</span>
                </div>
                <div className="rounded-lg border border-line overflow-hidden">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-surface-2">
                        <Th>#</Th>
                        <Th align="right">TDS Amount</Th>
                      </tr>
                    </thead>
                    <tbody>
                      {c.transactions.as26.map((t, i) => (
                        <tr key={i}>
                          <Td className="whitespace-nowrap">
                            <span className="text-xs text-fg-3">{i + 1}</span>
                          </Td>
                          <Td align="right">
                            <span
                              className="text-xs tabular-nums font-medium"
                              style={{ color: t.amount < 0 ? COLORS.less.text : COLORS.textPrimary }}
                            >
                              {fmtINR(t.amount)}
                            </span>
                          </Td>
                        </tr>
                      ))}
                      {c.transactions.as26.length === 0 && (
                        <tr>
                          <Td colSpan={2} align="center" className="py-4 text-xs text-fg-3">
                            No Form 26AS credits for this period.
                          </Td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg p-3.5 bg-surface-2">
              <span className="text-xs font-semibold text-fg-2">Ledger difference (Tally − 26AS)</span>
              <DiffCell diff={tallyTotal - as26Total} />
            </div>
          </div>
        )}

        {tab === 'followups' && (
          <div className="space-y-3">
            {c.followups.length === 0 && (
              <div className="rounded-lg border border-dashed border-line p-6 text-center">
                <PhoneCall size={22} className="mx-auto mb-2 text-fg-3" />
                <div className="text-sm text-fg-2">No follow-ups logged yet.</div>
                {canAct && (
                  <button
                    type="button"
                    onClick={() => onAddFollowup(c)}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-white bg-gold-solid hover:opacity-90 transition"
                  >
                    <Plus size={13} />
                    Log first follow-up
                  </button>
                )}
              </div>
            )}
            {[...c.followups].reverse().map((f, i) => (
              <div key={i} className="rounded-lg border border-line p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-fg">
                      {f.personContacted}
                      {f.department ? (
                        <span className="font-normal text-fg-3"> · {f.department}</span>
                      ) : null}
                    </div>
                    <div className="text-2xs mt-0.5 text-fg-3">
                      {fmtDateTime(f.contactedDate)} · via {f.method}
                      {f.contactType ? ` · ${f.contactType}` : ''}
                    </div>
                  </div>
                  <StatusBadge status={f.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" />
                </div>
                {f.notes && <div className="text-xs mt-2 text-fg-2">{f.notes}</div>}
                {f.responseReceived && f.responseDetails && (
                  <div
                    className="text-xs mt-2 rounded-lg p-2.5 text-fg"
                    style={{ backgroundColor: COLORS.match.bg }}
                  >
                    <span className="font-semibold" style={{ color: COLORS.match.text }}>
                      Response:{' '}
                    </span>
                    {f.responseDetails}
                  </div>
                )}
                {!f.responseReceived && (
                  <div className="text-2xs mt-2 italic text-fg-3">Awaiting response</div>
                )}
                {f.nextFollowupDate && (
                  <div className="text-2xs mt-2 inline-flex items-center gap-1 text-gold">
                    <History size={11} />
                    Next follow-up: {fmtDate(f.nextFollowupDate)}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
