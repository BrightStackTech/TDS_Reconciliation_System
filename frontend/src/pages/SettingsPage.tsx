import type { Dispatch, SetStateAction } from 'react';
import { AlertTriangle, Monitor, Moon, Sun } from 'lucide-react';
import type { Settings } from '@/types';
import { COLORS } from '@/lib/constants';
import { cn } from '@/lib/format';
import { useTheme, type ThemePreference } from '@/lib/theme';
import { FieldLabel, inputCls } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

const THEME_OPTIONS: { key: ThemePreference; label: string; icon: typeof Sun }[] = [
  { key: 'light', label: 'Light', icon: Sun },
  { key: 'dark', label: 'Dark', icon: Moon },
  { key: 'system', label: 'System', icon: Monitor },
];

export function SettingsPage({
  settings,
  setSettings,
  canAct,
}: {
  settings: Settings;
  setSettings: Dispatch<SetStateAction<Settings>>;
  canAct: boolean;
}) {
  const { preference, setTheme } = useTheme();

  return (
    <PageReveal className="space-y-4 max-w-2xl">
      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="text-sm font-semibold mb-1 font-display text-fg">Appearance</div>
        <div className="text-xs mb-4 text-fg-2">
          Choose between light mode, dark mode, or follow your operating system preference.
        </div>
        <div className="grid grid-cols-3 gap-2 max-w-sm">
          {THEME_OPTIONS.map(({ key, label, icon: Icon }) => {
            const active = preference === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setTheme(key)}
                className={cn(
                  'inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition',
                  active
                    ? 'bg-ink text-ink-fg border-ink'
                    : 'bg-surface text-fg border-line hover:bg-hover',
                )}
              >
                <Icon size={14} /> {label}
              </button>
            );
          })}
        </div>
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="text-sm font-semibold mb-1 font-display text-fg">Reconciliation Tolerance</div>
        <div className="text-xs mb-4 text-fg-2">
          Differences at or below this amount are treated as a Match. Changing it recalculates every status across the app.
        </div>
        <div className="flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="w-full sm:w-[200px]">
            <FieldLabel>Match tolerance (₹)</FieldLabel>
            <input
              type="number"
              min={0}
              step={50}
              disabled={!canAct}
              className={inputCls}
              value={settings.tolerance}
              onChange={(e) =>
                setSettings((s) => ({ ...s, tolerance: Math.max(0, Number(e.target.value) || 0) }))
              }
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {[0, 100, 500, 1000].map((v) => {
              const active = settings.tolerance === v;
              return (
                <button
                  key={v}
                  type="button"
                  disabled={!canAct}
                  onClick={() => setSettings((s) => ({ ...s, tolerance: v }))}
                  className={cn(
                    'px-3 py-1.5 rounded-lg border text-xs font-semibold transition disabled:opacity-50',
                    active
                      ? 'bg-ink text-ink-fg border-ink'
                      : 'bg-surface text-fg border-line hover:bg-hover',
                  )}
                >
                  ₹{v}
                </button>
              );
            })}
          </div>
        </div>
      </RevealItem>

      <RevealItem className="bg-surface rounded-xl border border-line p-4 sm:p-5">
        <div className="text-sm font-semibold mb-1 font-display text-fg">Matching</div>
        <div className="text-xs mb-3 text-fg-2">Identity matching priority used across all sources.</div>
        <ol className="text-sm space-y-1.5 text-fg">
          {[
            'Exact TAN (strongest signal)',
            'Exact PAN',
            'Exact GSTIN',
            'Standardized company name',
            'Fuzzy company name (review below 80%)',
          ].map((s, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="w-5 h-5 rounded-full text-2xs font-bold flex items-center justify-center shrink-0 bg-gold-soft text-gold">
                {i + 1}
              </span>
              {s}
            </li>
          ))}
        </ol>
        <div
          className="text-xs mt-3 p-3 rounded-lg border"
          style={{
            backgroundColor: COLORS.less.bg,
            color: COLORS.less.text,
            borderColor: COLORS.less.border,
          }}
        >
          <AlertTriangle size={13} className="inline mr-1" /> A fuzzy name match never overrides a conflicting TAN — such cases are always flagged for manual review.
        </div>
      </RevealItem>
    </PageReveal>
  );
}
