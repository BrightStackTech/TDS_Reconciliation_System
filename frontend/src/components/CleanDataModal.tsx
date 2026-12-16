import { useState, type ChangeEvent, type ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Pencil, RotateCcw, Save, X } from 'lucide-react';
import type { CleanSavePayload, Company, EntityOverlay, FieldChange, SaarthiOverlay } from '@/types';
import { COLORS } from '@/lib/constants';
import { cn } from '@/lib/format';
import { FieldLabel, inputCls, Modal } from './ui';

interface CleanFormState {
  tName: string;
  aName: string;
  tan: string;
  canonicalName: string;
  sName: string;
  sTan: string;
  pan: string;
  gstin: string;
}

type CleanFieldKey = keyof CleanFormState;

const FIELD_MAP: [CleanFieldKey, string][] = [
  ['tName', 'Tally company name'],
  ['aName', '26AS company name'],
  ['tan', 'Entity TAN'],
  ['canonicalName', 'Canonical name'],
  ['sName', 'Saarthi company name'],
  ['sTan', 'Saarthi TAN'],
  ['pan', 'PAN'],
  ['gstin', 'GSTIN'],
];

function FieldGroup({ children, title, hint }: { children: ReactNode; title: string; hint?: string }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">{title}</div>
      {hint && <div className="text-2xs mb-2 text-fg-3">{hint}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
    </div>
  );
}

function CleanField({
  label,
  value,
  onChange,
  mono = false,
  disabled = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  mono?: boolean;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <FieldLabel>{label}</FieldLabel>
      <input
        className={cn(inputCls, mono && 'font-mono')}
        value={value}
        onChange={onChange}
        disabled={disabled}
        placeholder={placeholder}
      />
    </div>
  );
}

export function CleanDataModal({
  company: c,
  onClose,
  onSave,
  onConfirm,
  onReject,
  canAct,
}: {
  company: Company;
  onClose: () => void;
  onSave: (company: Company, payload: CleanSavePayload) => void;
  onConfirm: (company: Company) => void;
  onReject: (company: Company) => void;
  canAct: boolean;
}) {
  const hasSaarthi = !!c.saarthiId;
  const seed: CleanFormState = {
    tName: c.rawTallyName || '',
    aName: c.rawAs26Name || '',
    tan: c.tan || '',
    canonicalName: c.canonical || '',
    sName: c.saarthiName || '',
    sTan: c.saarthiTan || '',
    pan: c.pan || '',
    gstin: c.gstin || '',
  };

  const [f, setF] = useState<CleanFormState>(seed);
  const set = (k: CleanFieldKey) => (e: ChangeEvent<HTMLInputElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));
  const up = (s: string) => (s || '').toUpperCase();

  const dirty = (Object.keys(seed) as CleanFieldKey[]).some((k) => (f[k] || '') !== (seed[k] || ''));

  function buildChanges(): FieldChange[] {
    const changes: FieldChange[] = [];
    for (const [k, lbl] of FIELD_MAP) {
      const from = seed[k] || '';
      const to = f[k] || '';
      if (from !== to) changes.push({ field: lbl, from: from || '(blank)', to: to || '(blank)' });
    }
    return changes;
  }

  function save(markClean: boolean) {
    const entPatch: EntityOverlay = {};
    if (f.tName !== seed.tName) entPatch.tName = f.tName;
    if (f.aName !== seed.aName) entPatch.aName = f.aName;
    if (up(f.tan) !== seed.tan) entPatch.tan = up(f.tan);
    if (f.canonicalName !== seed.canonicalName) entPatch.canonicalName = f.canonicalName;
    if (markClean) entPatch.cleaned = true;

    const sarPatch: SaarthiOverlay = {};
    if (hasSaarthi) {
      if (f.sName !== seed.sName) sarPatch.name = f.sName;
      if (up(f.sTan) !== seed.sTan) sarPatch.tan = up(f.sTan);
      if (up(f.pan) !== seed.pan) sarPatch.pan = up(f.pan);
      if (up(f.gstin) !== seed.gstin) sarPatch.gstin = up(f.gstin);
    }
    onSave(c, { entPatch, sarPatch, sid: c.saarthiId, changes: buildChanges(), markClean });
  }

  return (
    <Modal onClose={onClose} width={680}>
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2 sticky top-0 bg-surface z-10">
        <div className="min-w-0">
          <h3 className="text-base font-bold font-display flex items-center gap-2 text-fg">
            <Pencil size={16} />
            Clean &amp; Correct Data
          </h3>
          <div className="text-xs mt-0.5 text-fg-3 truncate">
            {c.name} · FY {c.fy}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-hover text-fg-3 hover:text-fg shrink-0"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>

      <div className="p-4 sm:p-5 space-y-5">
        {c.tanMismatch && (
          <div
            className="rounded-lg p-3 text-xs border"
            style={{
              backgroundColor: COLORS.pending.bg,
              color: COLORS.pending.text,
              borderColor: COLORS.pending.border,
            }}
          >
            <AlertTriangle size={13} className="inline mr-1" /> TAN mismatch flagged. If the Saarthi TAN is wrong, correct it below; if the entity TAN is wrong, fix that. Aligning the two TANs clears the flag automatically.
          </div>
        )}

        <FieldGroup
          title="Company names"
          hint="Correct the imported names. Standardized names are recomputed automatically for matching."
        >
          <CleanField value={f.tName} onChange={set('tName')} label="Tally company name (raw)" placeholder="As imported from Tally" />
          <CleanField value={f.aName} onChange={set('aName')} label="Form 26AS company name (raw)" placeholder="As imported from 26AS" />
          <CleanField
            value={f.sName}
            onChange={set('sName')}
            label="Saarthi 360 company name"
            disabled={!hasSaarthi}
            placeholder={hasSaarthi ? '' : 'Map a Saarthi record first'}
          />
          <CleanField value={f.canonicalName} onChange={set('canonicalName')} label="Canonical (display) name" placeholder="Name shown across the app" />
        </FieldGroup>

        <FieldGroup
          title="Tax identifiers"
          hint="TAN is the primary match key. Tally and 26AS share one entity TAN; Saarthi has its own."
        >
          <CleanField value={f.tan} onChange={set('tan')} label="Entity TAN (Tally / 26AS)" mono />
          <CleanField
            value={f.sTan}
            onChange={set('sTan')}
            label="Saarthi 360 TAN"
            mono
            disabled={!hasSaarthi}
            placeholder={hasSaarthi ? '' : 'Map a Saarthi record first'}
          />
          <CleanField value={f.pan} onChange={set('pan')} label="PAN (Saarthi)" mono disabled={!hasSaarthi} />
          <CleanField value={f.gstin} onChange={set('gstin')} label="GSTIN (Saarthi)" mono disabled={!hasSaarthi} />
        </FieldGroup>

        {!hasSaarthi && (
          <div className="text-2xs text-fg-3">
            No Saarthi 360 record is mapped, so Saarthi fields are locked. Use &ldquo;Manually Map&rdquo; on the matching screen to link one.
          </div>
        )}

        {(c.matchStatus === 'review' || c.tanMismatch) && canAct && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg p-3 bg-surface-2">
            <span className="text-xs font-semibold text-fg-2">Match decision:</span>
            <button
              type="button"
              onClick={() => {
                onConfirm(c);
                onClose();
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white hover:opacity-90 transition"
              style={{ backgroundColor: COLORS.match.solid }}
            >
              Confirm Match
            </button>
            <button
              type="button"
              onClick={() => {
                onReject(c);
                onClose();
              }}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border hover:bg-surface transition"
              style={{ borderColor: COLORS.less.border, color: COLORS.less.text }}
            >
              Reject Match
            </button>
          </div>
        )}
      </div>

      <div className="p-4 border-t border-line flex flex-wrap items-center justify-between gap-2 sticky bottom-0 bg-surface">
        <button
          type="button"
          onClick={() => setF(seed)}
          disabled={!dirty}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg-3 hover:text-fg disabled:opacity-30 transition"
        >
          <RotateCcw size={14} />
          Reset
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => save(true)}
            className="inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-2 rounded-lg border hover:bg-hover transition"
            style={{ borderColor: COLORS.match.border, color: COLORS.match.text }}
          >
            <CheckCircle2 size={14} />
            Save &amp; Mark Clean
          </button>
          <button
            type="button"
            onClick={() => save(false)}
            disabled={!dirty}
            className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-lg text-white bg-gold-solid hover:opacity-90 disabled:opacity-40 transition"
          >
            <Save size={14} />
            Save Changes
          </button>
        </div>
      </div>
    </Modal>
  );
}
