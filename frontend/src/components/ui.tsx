import React, { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  ListFilter,
  X,
  type LucideIcon,
} from 'lucide-react';
import type {
  Company,
  CoverageFilter,
  CoveragePopoverData,
  DispStatus,
  Priority,
  ToastItem,
} from '@/types';
import { alpha, COLORS, COVERAGE_META, PRIORITY_TONE, STATUS_META } from '@/lib/constants';
import { COV_LABEL, coverageFilterLabel } from '@/lib/engine';
import { cn, fmtINR, nz } from '@/lib/format';

export const inputCls =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg placeholder:text-fg-3 focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold transition';

export function FieldLabel({ children }: { children: ReactNode }) {
  return <label className="block text-xs font-semibold text-fg-2 mb-1">{children}</label>;
}

export function StatusBadge({ status, size = 'md' }: { status: DispStatus; size?: 'sm' | 'md' }) {
  const meta = STATUS_META[status] || STATUS_META['NOT APPLICABLE'];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs';
  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-full font-semibold border whitespace-nowrap', pad)}
      style={{ color: meta.c.text, backgroundColor: meta.c.bg, borderColor: meta.c.border }}
    >
      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: meta.c.text }} />
      {meta.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const m = PRIORITY_TONE[priority];
  return (
    <span
      className="inline-flex px-2 py-0.5 rounded text-2xs font-semibold whitespace-nowrap"
      style={{ color: m.text, backgroundColor: m.bg }}
    >
      {priority}
    </span>
  );
}

export function CoveragePill({
  company,
  onClick,
  size = 'md',
}: {
  company: Company;
  onClick?: (company: Company, e: MouseEvent<HTMLButtonElement>) => void;
  size?: 'sm' | 'md';
}) {
  const g = company.coverageGroup;
  const meta = COVERAGE_META[g];
  const pad = size === 'sm' ? 'px-2 py-0.5 text-2xs' : 'px-2.5 py-1 text-xs';
  const label = g === '2of3' || g === '1of3' ? COV_LABEL[company.coverageKey] : meta.label;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.(company, e);
      }}
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-semibold border whitespace-nowrap hover:brightness-95 dark:hover:brightness-110 transition',
        pad,
      )}
      style={{ color: meta.c.text, backgroundColor: meta.c.bg, borderColor: meta.c.border }}
      title="Click to see per-source amounts"
    >
      <span className="tabular-nums">{g === '3of3' ? '3/3' : g === '2of3' ? '2/3' : g === '1of3' ? '1/3' : '0/3'}</span>
      <span className="opacity-80">· {label}</span>
      <ChevronDown size={11} />
    </button>
  );
}

export function ConfidenceBar({ value, mismatch = false }: { value: number; mismatch?: boolean }) {
  const col = mismatch
    ? COLORS.less.text
    : value >= 90
      ? COLORS.match.text
      : value >= 75
        ? COLORS.excess.text
        : COLORS.pending.text;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 rounded-full flex-1 max-w-[120px] bg-track overflow-hidden">
        <div className="h-1.5 rounded-full" style={{ width: `${Math.max(6, value)}%`, backgroundColor: col }} />
      </div>
      <span className="text-xs font-semibold tabular-nums" style={{ color: col }}>
        {value}%
      </span>
    </div>
  );
}

export function TriSourceChip({
  tally,
  as26,
  saarthi,
  size = 'sm',
}: {
  tally: number;
  as26: number;
  saarthi: number;
  size?: 'sm' | 'lg';
}) {
  const max = Math.max(Math.abs(tally), Math.abs(as26), Math.abs(saarthi), 1);
  const h = size === 'lg' ? 44 : 22;
  const barW = size === 'lg' ? 12 : 6;
  const vals = [
    { v: tally, c: COLORS.tally },
    { v: as26, c: COLORS.as26 },
    { v: saarthi, c: COLORS.saarthi },
  ];
  return (
    <div
      className="flex items-end gap-1"
      title={`Tally ${fmtINR(tally)} · 26AS ${fmtINR(as26)} · Saarthi 360 ${fmtINR(saarthi)}`}
    >
      {vals.map((x, i) => (
        <div
          key={i}
          className="bg-track rounded-[2px] flex items-end overflow-hidden"
          style={{ width: barW, height: h }}
        >
          <div
            className="w-full rounded-[2px]"
            style={{
              height: `${nz(x.v) ? Math.max(8, (Math.abs(x.v) / max) * 100) : 0}%`,
              backgroundColor: x.c,
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function DiffCell({ diff }: { diff: number }) {
  const abs = Math.abs(diff);
  if (abs <= 0.5) return <span className="tabular-nums text-sm text-fg-2">—</span>;
  const up = diff > 0;
  return (
    <span
      className="inline-flex items-center gap-1 tabular-nums text-sm font-semibold whitespace-nowrap"
      style={{ color: up ? COLORS.excess.text : COLORS.less.text }}
    >
      {up ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
      {fmtINR(abs)}
    </span>
  );
}

export function SummaryCard({
  label,
  value,
  sub,
  accent,
  onClick,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: string;
  onClick?: () => void;
  icon?: LucideIcon;
}) {
  const cls = cn(
    'text-left bg-surface rounded-xl border border-line p-4 flex flex-col gap-2 transition w-full',
    onClick && 'hover:shadow-md hover:-translate-y-0.5',
  );
  const content = (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-fg-2">{label}</span>
        {Icon && <Icon size={16} className="shrink-0" style={{ color: accent || COLORS.textSecondary }} />}
      </div>
      <div className="text-xl sm:text-2xl font-bold font-display tabular-nums text-fg truncate">{value}</div>
      {sub && <div className="text-xs text-fg-2">{sub}</div>}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

export function MiniStat({
  label,
  value,
  accent,
  onClick,
  active = false,
}: {
  label: string;
  value: string | number;
  accent?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left rounded-xl border p-3 transition w-full',
        onClick && 'hover:shadow-md hover:-translate-y-0.5',
        !active && 'bg-surface border-line',
      )}
      style={
        active && accent
          ? { borderColor: accent, backgroundColor: alpha(accent, 10), borderWidth: 1.5 }
          : undefined
      }
    >
      <div className="text-2xs font-medium uppercase tracking-wide truncate text-fg-2">{label}</div>
      <div
        className="text-xl font-bold font-display tabular-nums mt-1"
        style={{ color: accent || COLORS.textPrimary }}
      >
        {value}
      </div>
    </button>
  );
}

export function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-surface rounded-xl border border-line p-4">
      <div className="text-sm font-semibold mb-2 font-display text-fg">{title}</div>
      {children}
    </div>
  );
}

const ALIGN_CLS = { left: 'text-left', right: 'text-right', center: 'text-center' } as const;

export function Th({ children, align = 'left' }: { children: ReactNode; align?: 'left' | 'right' | 'center' }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-2xs font-semibold uppercase tracking-wide whitespace-nowrap text-fg-2 border-b border-line',
        ALIGN_CLS[align],
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  align = 'left',
  className = '',
  colSpan,
}: {
  children: ReactNode;
  align?: 'left' | 'right' | 'center';
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn('px-3 py-2.5 text-sm text-fg border-b border-line', ALIGN_CLS[align], className)}
    >
      {children}
    </td>
  );
}

export function Toasts({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="fixed top-4 right-4 z-[80] flex flex-col gap-2 w-[min(340px,calc(100vw-2rem))] pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-lg shadow-lg border px-4 py-3 bg-surface flex items-start gap-2"
          style={{ borderColor: t.type === 'error' ? COLORS.less.border : COLORS.match.border }}
        >
          {t.type === 'error' ? (
            <CircleX size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.less.text }} />
          ) : (
            <CircleCheck size={18} className="shrink-0 mt-0.5" style={{ color: COLORS.match.text }} />
          )}
          <span className="text-sm text-fg">{t.message}</span>
        </div>
      ))}
    </div>
  );
}

export function Modal({
  onClose,
  children,
  width = 640,
}: {
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-overlay backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-line rounded-2xl w-full shadow-2xl max-h-[92vh] overflow-y-auto"
        style={{ maxWidth: width }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  onPage,
}: {
  page: number;
  pageCount: number;
  total: number;
  onPage: (p: number) => void;
}) {
  if (pageCount <= 1) return <div className="text-xs text-fg-3">{total} rows</div>;
  const nums: number[] = [1];
  for (let n = Math.max(2, page - 1); n <= Math.min(pageCount - 1, page + 1); n++) nums.push(n);
  nums.push(pageCount);
  const uniq = [...new Set(nums)].sort((a, b) => a - b);

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-xs mr-1 sm:mr-2 text-fg-3">{total} rows</span>
      <button
        type="button"
        disabled={page === 1}
        onClick={() => onPage(page - 1)}
        className="p-1.5 rounded border border-line text-fg hover:bg-hover disabled:opacity-40 transition"
        aria-label="Previous page"
      >
        <ChevronLeft size={14} />
      </button>
      {uniq.map((n, i) => (
        <React.Fragment key={n}>
          {i > 0 && n - uniq[i - 1] > 1 && <span className="text-xs text-fg-3">…</span>}
          <button
            type="button"
            onClick={() => onPage(n)}
            className={cn(
              'min-w-[30px] px-2 py-1 rounded border text-xs font-semibold transition',
              n === page
                ? 'bg-ink text-ink-fg border-ink'
                : 'bg-surface text-fg border-line hover:bg-hover',
            )}
          >
            {n}
          </button>
        </React.Fragment>
      ))}
      <button
        type="button"
        disabled={page === pageCount}
        onClick={() => onPage(page + 1)}
        className="p-1.5 rounded border border-line text-fg hover:bg-hover disabled:opacity-40 transition"
        aria-label="Next page"
      >
        <ChevronRight size={14} />
      </button>
    </div>
  );
}

export function CoveragePopover({
  data,
  onClose,
}: {
  data: CoveragePopoverData | null;
  onClose: () => void;
}) {
  useEffect(() => {
    const h = () => onClose();
    window.addEventListener('click', h);
    window.addEventListener('scroll', h, true);
    return () => {
      window.removeEventListener('click', h);
      window.removeEventListener('scroll', h, true);
    };
  }, [onClose]);

  if (!data) return null;
  const c = data.company;
  const rows = [
    { k: 'Tally', v: c.tally, on: c.present.t, col: COLORS.tally },
    { k: 'Form 26AS', v: c.form26as, on: c.present.a, col: COLORS.as26 },
    { k: 'Saarthi 360', v: c.saarthi, on: c.present.s, col: COLORS.saarthi },
  ];
  const top = Math.max(12, Math.min(data.y + 8, window.innerHeight - 180));
  const left = Math.max(12, Math.min(data.x - 20, window.innerWidth - 240));

  return (
    <div
      className="fixed z-[90] bg-surface rounded-xl shadow-2xl border border-line p-3 w-[220px]"
      style={{ top, left }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="text-2xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
        {COVERAGE_META[c.coverageGroup].label} · Source Coverage
      </div>
      {rows.map((r) => (
        <div key={r.k} className="flex items-center justify-between py-1">
          <span className="inline-flex items-center gap-1.5 text-sm">
            {r.on ? (
              <Check size={14} style={{ color: COLORS.match.text }} />
            ) : (
              <X size={14} className="text-fg-3" />
            )}
            <span className={r.on ? 'text-fg' : 'text-fg-3'}>{r.k}</span>
          </span>
          <span
            className="text-sm font-semibold tabular-nums"
            style={{ color: r.on ? r.col : COLORS.textMuted }}
          >
            {fmtINR(r.v)}
          </span>
        </div>
      ))}
    </div>
  );
}

function CoverageMenuItem({
  k,
  active,
  indent = false,
  onSelect,
}: {
  k: CoverageFilter;
  active: boolean;
  indent?: boolean;
  onSelect: (k: CoverageFilter) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(k)}
      className={cn(
        'w-full text-left px-3 py-1.5 text-sm rounded-md hover:bg-hover transition',
        indent && 'pl-7',
        active ? 'text-gold font-bold' : 'text-fg font-medium',
      )}
    >
      {active && <Check size={13} className="inline mr-1.5" />}
      {coverageFilterLabel(k)}
    </button>
  );
}

export function CoverageFilterMenu({
  value,
  onChange,
}: {
  value: CoverageFilter;
  onChange: (next: CoverageFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = (e: globalThis.MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('click', h);
    return () => window.removeEventListener('click', h);
  }, []);

  const label = coverageFilterLabel(value);
  const handleSelect = (k: CoverageFilter) => {
    onChange(k);
    setOpen(false);
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-2 text-sm font-medium text-fg hover:bg-hover transition w-full sm:w-auto justify-between sm:justify-start"
      >
        <span className="inline-flex items-center gap-1.5">
          <ListFilter size={14} className="text-fg-2" />
          Coverage: <span className="font-semibold">{label}</span>
        </span>
        <ChevronDown size={13} className={cn('text-fg-2 transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="absolute left-0 z-[60] mt-1 bg-surface rounded-xl shadow-2xl border border-line p-1.5 w-[220px]">
          <CoverageMenuItem k="all" active={value === 'all'} onSelect={handleSelect} />
          <div className="my-1 h-px bg-line" />
          <CoverageMenuItem k="3of3" active={value === '3of3'} onSelect={handleSelect} />
          <CoverageMenuItem k="2of3" active={value === '2of3'} onSelect={handleSelect} />
          <CoverageMenuItem k="1of3" active={value === '1of3'} onSelect={handleSelect} />
          <CoverageMenuItem k="none" active={value === 'none'} onSelect={handleSelect} />
          <div className="px-3 pt-2 pb-0.5 text-3xs font-semibold uppercase tracking-wide text-fg-3">
            2 of 3 — pairs
          </div>
          <CoverageMenuItem k="2of3_TA" active={value === '2of3_TA'} indent onSelect={handleSelect} />
          <CoverageMenuItem k="2of3_TS" active={value === '2of3_TS'} indent onSelect={handleSelect} />
          <CoverageMenuItem k="2of3_AS" active={value === '2of3_AS'} indent onSelect={handleSelect} />
          <div className="px-3 pt-2 pb-0.5 text-3xs font-semibold uppercase tracking-wide text-fg-3">
            1 of 3 — single source
          </div>
          <CoverageMenuItem k="1of3_T" active={value === '1of3_T'} indent onSelect={handleSelect} />
          <CoverageMenuItem k="1of3_A" active={value === '1of3_A'} indent onSelect={handleSelect} />
          <CoverageMenuItem k="1of3_S" active={value === '1of3_S'} indent onSelect={handleSelect} />
        </div>
      )}
    </div>
  );
}

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

export function Select<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
  className = '',
  buttonClassName = '',
  menuClassName = '',
  align = 'left',
  size = 'md',
  fullWidth = false,
  disabled = false,
}: {
  value: T;
  onChange: (next: T) => void;
  options: readonly SelectOption<T>[];
  ariaLabel?: string;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: globalThis.MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = options[selectedIndex];

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      if (!prev) setHighlight(selectedIndex >= 0 ? selectedIndex : 0);
      return !prev;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlight(selectedIndex >= 0 ? selectedIndex : 0);
      } else {
        setHighlight((i) => (i + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setHighlight(selectedIndex >= 0 ? selectedIndex : options.length - 1);
      } else {
        setHighlight((i) => (i - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Enter' && open && highlight >= 0 && options[highlight]) {
      e.preventDefault();
      onChange(options[highlight].value);
      setOpen(false);
    }
  };

  return (
    <div className={cn('relative', fullWidth ? 'w-full' : 'inline-block', className)} ref={ref}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={cn(
          'inline-flex items-center justify-between gap-2 rounded-lg border border-line bg-surface text-fg hover:bg-hover transition focus:outline-none focus:ring-2 focus:ring-gold/40 focus:border-gold disabled:opacity-50 disabled:cursor-not-allowed',
          size === 'sm' ? 'px-2.5 py-1.5 text-xs sm:text-sm font-medium' : 'px-3 py-2 text-sm font-medium',
          fullWidth && 'w-full',
          buttonClassName,
        )}
      >
        <span className="truncate">{selected ? selected.label : value}</span>
        <ChevronDown
          size={14}
          className={cn('shrink-0 text-fg-2 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={cn(
            'absolute z-[75] mt-1.5 min-w-full w-max max-w-[min(320px,calc(100vw-2rem))] max-h-64 overflow-y-auto rounded-xl border border-line bg-surface p-1.5 shadow-xl',
            align === 'right' ? 'right-0' : 'left-0',
            menuClassName,
          )}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === highlight;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setHighlight(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={cn(
                  'w-full flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition',
                  isSelected
                    ? 'bg-gold-soft/45 text-gold font-semibold'
                    : isHighlighted
                      ? 'bg-hover text-fg font-medium'
                      : 'text-fg font-medium hover:bg-hover',
                )}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={14} className="shrink-0 text-gold" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
