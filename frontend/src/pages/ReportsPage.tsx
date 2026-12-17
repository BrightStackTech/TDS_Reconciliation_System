import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import type { Company } from '@/types';
import { COV_LABEL, filterByFY, isOpenDiscrepancy } from '@/lib/engine';
import { agingBucket, cn, exportCSV, fmtDate, fmtINR, priorityOf } from '@/lib/format';
import { Pagination, Select, Td, Th } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

type ReportKey =
  | 'summary'
  | 'shortless'
  | 'company'
  | 'transaction'
  | 'aging'
  | 'coverage'
  | 'resolution'
  | 'followup';

const REPORT_TYPES: { key: ReportKey; label: string }[] = [
  { key: 'summary', label: 'TDS Reconciliation Report' },
  { key: 'shortless', label: 'TDS Short / Less Report' },
  { key: 'company', label: 'Company-wise Report' },
  { key: 'transaction', label: 'Transaction-wise Report' },
  { key: 'aging', label: 'Aging Report' },
  { key: 'coverage', label: 'Source Coverage Report' },
  { key: 'resolution', label: 'Resolution Reason Report' },
  { key: 'followup', label: 'Follow-up Report' },
];

export function ReportsPage({
  companies,
  globalFY,
}: {
  companies: Company[];
  globalFY: string;
}) {
  const [reportType, setReportType] = useState<ReportKey>('summary');
  const filterKey = `${reportType}|${globalFY}`;
  const [paging, setPaging] = useState({ key: filterKey, page: 1 });
  const page = paging.key === filterKey ? paging.page : 1;
  const setPage = (p: number) => setPaging({ key: filterKey, page: p });
  const PAGE = 20;
  const filtered = useMemo(() => filterByFY(companies, globalFY), [companies, globalFY]);

  const { columns, rows, csvRows, filename } = useMemo(() => {
    if (reportType === 'summary') {
      const cols = ['Company', 'TAN', 'FY', 'Tally TDS', '26AS TDS', 'Saarthi TDS', 'Difference', 'Financial Status', 'Source Coverage'];
      const rws = filtered.map((c) => [
        c.name, c.tan, c.fy, fmtINR(c.tally), fmtINR(c.form26as), fmtINR(c.saarthi),
        fmtINR(c.tally - c.form26as), c.dispStatus, COV_LABEL[c.coverageKey],
      ]);
      const csv = filtered.map((c) => ({
        Company: c.name, TAN: c.tan, FY: c.fy, TallyTDS: c.tally, TDS26AS: c.form26as,
        SaarthiTDS: c.saarthi, Difference: c.tally - c.form26as, FinancialStatus: c.dispStatus,
        SourceCoverage: COV_LABEL[c.coverageKey],
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'tds_reconciliation_report.csv' };
    }
    if (reportType === 'shortless') {
      const list = filtered.filter(isOpenDiscrepancy);
      const cols = ['Company', 'TAN', 'FY', 'Difference', 'Status', 'Priority', 'Contact', 'Email'];
      const rws = list.map((c) => [
        c.name, c.tan, c.fy, fmtINR(c.tally - c.form26as), c.finStatus,
        priorityOf(Math.abs(c.tally - c.form26as)), c.contact || '—', c.email || '—',
      ]);
      const csv = list.map((c) => ({
        Company: c.name, TAN: c.tan, FY: c.fy, Difference: c.tally - c.form26as, Status: c.finStatus,
        Priority: priorityOf(Math.abs(c.tally - c.form26as)), Contact: c.contact, Email: c.email,
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'tds_short_less_report.csv' };
    }
    if (reportType === 'company') {
      const map = new Map<string, { name: string; tan: string; pan: string; gstin: string; tally: number; as26: number; saarthi: number; fys: Set<string> }>();
      filtered.forEach((c) => {
        let e = map.get(c.origTan);
        if (!e) {
          e = { name: c.name, tan: c.tan, pan: c.pan, gstin: c.gstin, tally: 0, as26: 0, saarthi: 0, fys: new Set() };
          map.set(c.origTan, e);
        }
        e.tally += c.tally;
        e.as26 += c.form26as;
        e.saarthi += c.saarthi;
        e.fys.add(c.fy);
      });
      const list = [...map.values()].sort((a, b) => Math.abs(b.tally - b.as26) - Math.abs(a.tally - a.as26));
      const cols = ['Company', 'TAN', 'PAN', 'GSTIN', 'FYs', 'Tally TDS', '26AS TDS', 'Saarthi TDS', 'Net Difference'];
      const rws = list.map((e) => [
        e.name, e.tan, e.pan || '—', e.gstin || '—', String(e.fys.size),
        fmtINR(e.tally), fmtINR(e.as26), fmtINR(e.saarthi), fmtINR(e.tally - e.as26),
      ]);
      const csv = list.map((e) => ({
        Company: e.name, TAN: e.tan, PAN: e.pan, GSTIN: e.gstin, FYs: e.fys.size,
        TallyTDS: e.tally, TDS26AS: e.as26, SaarthiTDS: e.saarthi, NetDifference: e.tally - e.as26,
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'company_wise_report.csv' };
    }
    if (reportType === 'transaction') {
      const cols = ['Company', 'TAN', 'FY', 'Source', 'Date', 'TDS Amount'];
      const rws: string[][] = [];
      const csv: Record<string, unknown>[] = [];
      filtered.forEach((c) => {
        c.transactions.tally.forEach((tx) => {
          rws.push([c.name, c.tan, c.fy, 'Tally', fmtDate(tx.date), fmtINR(tx.amount)]);
          csv.push({ Company: c.name, TAN: c.tan, FY: c.fy, Source: 'Tally', Date: fmtDate(tx.date), TDSAmount: tx.amount });
        });
        c.transactions.as26.forEach((tx) => {
          rws.push([c.name, c.tan, c.fy, 'Form 26AS', '—', fmtINR(tx.amount)]);
          csv.push({ Company: c.name, TAN: c.tan, FY: c.fy, Source: 'Form 26AS', Date: '', TDSAmount: tx.amount });
        });
      });
      return { columns: cols, rows: rws, csvRows: csv, filename: 'transaction_wise_report.csv' };
    }
    if (reportType === 'aging') {
      const list = filtered.filter(isOpenDiscrepancy);
      const cols = ['Company', 'TAN', 'FY', 'Difference', 'Days Open', 'Aging Bucket'];
      const rws = list.map((c) => [
        c.name, c.tan, c.fy, fmtINR(c.tally - c.form26as), String(c.openedDaysAgo), agingBucket(c.openedDaysAgo),
      ]);
      const csv = list.map((c) => ({
        Company: c.name, TAN: c.tan, FY: c.fy, Difference: c.tally - c.form26as,
        DaysOpen: c.openedDaysAgo, AgingBucket: agingBucket(c.openedDaysAgo),
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'aging_report.csv' };
    }
    if (reportType === 'coverage') {
      const cols = ['Company', 'TAN', 'FY', 'Coverage', 'Tally', '26AS', 'Saarthi'];
      const rws = filtered.map((c) => [
        c.name, c.tan, c.fy, COV_LABEL[c.coverageKey],
        c.present.t ? fmtINR(c.tally) : '✕',
        c.present.a ? fmtINR(c.form26as) : '✕',
        c.present.s ? fmtINR(c.saarthi) : '✕',
      ]);
      const csv = filtered.map((c) => ({
        Company: c.name, TAN: c.tan, FY: c.fy, Coverage: COV_LABEL[c.coverageKey],
        Tally: c.present.t ? c.tally : '', TDS26AS: c.present.a ? c.form26as : '', Saarthi: c.present.s ? c.saarthi : '',
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'source_coverage_report.csv' };
    }
    if (reportType === 'resolution') {
      const list = filtered.filter((c) => c.resolved && c.resolution);
      const cols = ['Company', 'TAN', 'FY', 'Resolution Reason', 'Resolved By', 'Resolved At', 'Remarks'];
      const rws = list.map((c) => [
        c.name, c.tan, c.fy, c.resolution!.reason, c.resolution!.resolvedBy,
        fmtDate(c.resolution!.date), c.resolution!.remarks,
      ]);
      const csv = list.map((c) => ({
        Company: c.name, TAN: c.tan, FY: c.fy, ResolutionReason: c.resolution!.reason,
        ResolvedBy: c.resolution!.resolvedBy, ResolvedAt: fmtDate(c.resolution!.date), Remarks: c.resolution!.remarks,
      }));
      return { columns: cols, rows: rws, csvRows: csv, filename: 'resolution_reason_report.csv' };
    }
    const cols = ['Company', 'FY', 'Contacted Date', 'Method', 'Person', 'Department', 'Response', 'Next Follow-up', 'Status'];
    const rws: string[][] = [];
    const csv: Record<string, unknown>[] = [];
    filtered.forEach((c) =>
      c.followups.forEach((f) => {
        rws.push([
          c.name, c.fy, fmtDate(f.contactedDate), f.method, f.personContacted,
          f.department || '—', f.responseReceived ? 'Yes' : 'No',
          f.nextFollowupDate ? fmtDate(f.nextFollowupDate) : '—', f.status,
        ]);
        csv.push({
          Company: c.name, FY: c.fy, ContactedDate: f.contactedDate, Method: f.method,
          Person: f.personContacted, Department: f.department || '',
          Response: f.responseReceived ? 'Yes' : 'No', NextFollowup: f.nextFollowupDate || '', Status: f.status,
        });
      }),
    );
    return { columns: cols, rows: rws, csvRows: csv, filename: 'followup_report.csv' };
  }, [reportType, filtered]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE));
  const pageRows = rows.slice((page - 1) * PAGE, page * PAGE);

  return (
    <PageReveal className="space-y-4">
      <RevealItem className="bg-surface rounded-xl border border-line p-4 flex flex-wrap items-center gap-3">
        <Select
          ariaLabel="Report Type"
          value={reportType}
          onChange={(v) => setReportType(v as ReportKey)}
          options={REPORT_TYPES.map((r) => ({ value: r.key, label: r.label }))}
          buttonClassName="font-semibold"
        />
        <span className="text-xs text-fg-3">
          {rows.length.toLocaleString('en-IN')} rows · {globalFY === 'All' ? 'all financial years' : globalFY}
        </span>
        <button
          type="button"
          onClick={() => exportCSV(filename, csvRows)}
          disabled={rows.length === 0}
          className={cn(
            'sm:ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-ink text-ink-fg transition',
            rows.length === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:opacity-90',
          )}
        >
          <Download size={14} /> Export CSV
        </button>
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                {columns.map((c) => (
                  <Th key={c}>{c}</Th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((r, i) => (
                <tr key={i} className="hover:bg-hover">
                  {r.map((v, j) => (
                    <Td key={j}>{v}</Td>
                  ))}
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <Td colSpan={columns.length} align="center" className="py-8 text-fg-3">
                    No data for this report / filter.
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
