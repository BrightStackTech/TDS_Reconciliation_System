import type { CoverageGroup, DispStatus, Priority, Tone, UserRole } from '@/types';
import { RAW } from '@/data/dataset';

/* ------------------------------------------------------------------ */
/* Financial years                                                     */
/* ------------------------------------------------------------------ */
export const FYS: string[] = RAW.meta.fys; // ascending, index = fy code
export const FYS_DESC: string[] = [...FYS].reverse();
export const fyLabel = (i: number): string => FYS[i] || '—';

export const EPOCH_MS = 86_400_000;
/** "Today" for the demo dataset, so ageing / follow-up buckets are stable. */
export const TODAY = new Date('2026-08-21T00:00:00');

/* ------------------------------------------------------------------ */
/* Colour tokens                                                       */
/* Every value is a CSS variable defined in index.css, so it follows   */
/* the active light / dark theme automatically. Prefer Tailwind        */
/* classes (bg-surface, text-fg-2, ...) and use these only for colours */
/* chosen at runtime (status tones, data-source colours).              */
/* ------------------------------------------------------------------ */
const tone = (name: string): Tone => ({
  text: `var(--color-${name})`,
  bg: `var(--color-${name}-bg)`,
  border: `var(--color-${name}-line)`,
  solid: `var(--color-${name}-solid)`,
});

export const COLORS = {
  app: 'var(--color-app)',
  surface: 'var(--color-surface)',
  surface2: 'var(--color-surface-2)',
  border: 'var(--color-line)',
  track: 'var(--color-track)',
  textPrimary: 'var(--color-fg)',
  textSecondary: 'var(--color-fg-2)',
  textMuted: 'var(--color-fg-3)',
  gold: 'var(--color-gold)',
  goldSoft: 'var(--color-gold-soft)',
  goldSolid: 'var(--color-gold-solid)',
  ink: 'var(--color-ink)',
  inkFg: 'var(--color-ink-fg)',
  tally: 'var(--color-tally)',
  as26: 'var(--color-as26)',
  saarthi: 'var(--color-saarthi)',
  match: tone('match'),
  less: tone('less'),
  excess: tone('excess'),
  missing: tone('missing'),
  pending: tone('pending'),
  resolved: tone('resolved'),
} as const;

/** Mix a colour with transparency, e.g. alpha(COLORS.match.bg, 40). Works with CSS variables. */
export const alpha = (color: string, percent: number): string =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

export const STATUS_META: Record<DispStatus, { label: string; c: Tone }> = {
  MATCH: { label: 'Match', c: COLORS.match },
  LESS: { label: 'Less', c: COLORS.less },
  EXCESS: { label: 'Excess', c: COLORS.excess },
  MISSING: { label: 'Missing', c: COLORS.missing },
  'PENDING REVIEW': { label: 'Pending Review', c: COLORS.pending },
  RESOLVED: { label: 'Resolved', c: COLORS.resolved },
  'NOT APPLICABLE': { label: 'Not Applicable', c: COLORS.missing },
};

export const COVERAGE_META: Record<CoverageGroup, { label: string; c: Tone }> = {
  '3of3': { label: '3 of 3', c: COLORS.match },
  '2of3': { label: '2 of 3', c: COLORS.excess },
  '1of3': { label: '1 of 3', c: COLORS.less },
  none: { label: 'No Match', c: COLORS.missing },
};

export const PRIORITY_TONE: Record<Priority, Tone> = {
  High: COLORS.less,
  Medium: COLORS.excess,
  Low: COLORS.missing,
};

/* ------------------------------------------------------------------ */
/* Option lists                                                        */
/* ------------------------------------------------------------------ */
export const RESOLUTION_REASONS = [
  'TDS not deducted',
  'TDS deducted but not reflected in 26AS',
  'TDS incorrectly recorded in Tally',
  'Wrong TAN',
  'Duplicate entry',
  'Timing difference',
  'Invoice mismatch',
  'Client correction required',
  'Data import error',
  'Other',
];
export const CONTACT_METHODS = ['Email', 'Phone', 'WhatsApp', 'Other'];
export const FOLLOWUP_STATUSES = ['Pending', 'Response Received', 'Correction Expected', 'Resolved', 'Not Resolved', 'No Response'];
export const CONTACT_TYPES = ['Accounts Team', 'Finance Team', 'Tax Team', 'Payroll Team', 'Management', 'Other'];
export const SOURCE_OPTIONS = ['Tally', 'Form 26AS', 'Saarthi 360'];
export const USER_ROLES: UserRole[] = ['Accounts Executive', 'Accounts Manager', 'Management'];

/** Statuses that represent an open financial discrepancy. */
export const OPEN_FIN_STATUSES = ['LESS', 'EXCESS', 'MISSING'] as const;
