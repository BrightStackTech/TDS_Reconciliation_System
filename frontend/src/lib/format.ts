import Papa from 'papaparse';
import type { Priority } from '@/types';
import { EPOCH_MS } from './constants';

export function fmtINR(n: number | null | undefined): string {
  const v = Math.round(n || 0);
  return (v < 0 ? '-₹' : '₹') + Math.abs(v).toLocaleString('en-IN');
}

export function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return '—';
  const dt = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function fmtDateTime(d: string | Date): string {
  const dt = typeof d === 'string' ? new Date(d) : d;
  if (Number.isNaN(dt.getTime())) return '—';
  return (
    dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ', ' +
    dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
  );
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / EPOCH_MS);
}

export function epochToISO(dayNum: number): string {
  if (!dayNum) return '';
  return new Date(dayNum * EPOCH_MS).toISOString();
}

/** Non-zero check that ignores floating point dust. */
export const nz = (x: number | null | undefined): boolean => Math.abs(x || 0) > 0.005;

export function priorityOf(absDiff: number): Priority {
  return absDiff >= 20000 ? 'High' : absDiff >= 5000 ? 'Medium' : 'Low';
}

export function agingBucket(days: number): string {
  return days <= 7 ? '0-7 days' : days <= 30 ? '8-30 days' : days <= 60 ? '31-60 days' : '60+ days';
}

export function truncate(s: string, max: number): string {
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

export function exportCSV(filename: string, rows: Record<string, unknown>[]): void {
  if (!rows || rows.length === 0) return;
  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Tiny className joiner: cn('a', cond && 'b') */
export function cn(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}
