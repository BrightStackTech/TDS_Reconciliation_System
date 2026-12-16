import { useState } from 'react';
import { X } from 'lucide-react';
import type { Company, Resolution, UserRole } from '@/types';
import { COLORS, RESOLUTION_REASONS, TODAY } from '@/lib/constants';
import { DiffCell, FieldLabel, inputCls, Modal, Select } from './ui';

export function ResolveModal({
  company: c,
  onClose,
  onSubmit,
  role,
}: {
  company: Company;
  onClose: () => void;
  onSubmit: (company: Company, resolution: Resolution) => void;
  role: UserRole;
}) {
  const [reason, setReason] = useState(RESOLUTION_REASONS[0]);
  const [remarks, setRemarks] = useState('');

  return (
    <Modal onClose={onClose} width={520}>
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold font-display text-fg">Mark as Resolved</h3>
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
      <div className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between rounded-lg p-3 bg-surface-2">
          <span className="text-xs font-semibold text-fg-2">Difference being resolved</span>
          <DiffCell diff={c.tally - c.form26as} />
        </div>
        <div>
          <FieldLabel>Resolution reason</FieldLabel>
          <Select
            ariaLabel="Resolution reason"
            fullWidth
            value={reason}
            onChange={setReason}
            options={RESOLUTION_REASONS.map((r) => ({ value: r, label: r }))}
          />
        </div>
        <div>
          <FieldLabel>Remarks</FieldLabel>
          <textarea
            rows={3}
            className={inputCls}
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Explain how this was resolved for the audit trail"
          />
        </div>
        <div className="text-2xs text-fg-3">
          Resolving records the reason and marks the row Resolved. It does not alter the underlying source amounts.
        </div>
      </div>
      <div className="p-4 border-t border-line flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="text-sm font-semibold px-4 py-2 rounded-lg border border-line text-fg hover:bg-hover transition"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() =>
            onSubmit(c, {
              reason,
              remarks: remarks.trim(),
              resolvedBy: role,
              date: TODAY.toISOString(),
            })
          }
          className="text-sm font-semibold px-4 py-2 rounded-lg text-white hover:opacity-90 transition"
          style={{ backgroundColor: COLORS.resolved.solid }}
        >
          Confirm Resolution
        </button>
      </div>
    </Modal>
  );
}
