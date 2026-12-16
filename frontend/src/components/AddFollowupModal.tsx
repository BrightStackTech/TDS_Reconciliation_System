import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import type { AltContact, Company, Followup, FollowupSubmitPayload } from '@/types';
import { alpha, COLORS, CONTACT_METHODS, CONTACT_TYPES, FOLLOWUP_STATUSES, TODAY } from '@/lib/constants';
import { fmtINR } from '@/lib/format';
import { FieldLabel, inputCls, Modal, Select } from './ui';

interface ContactOption {
  key: string;
  label: string;
  name: string;
  department: string;
  contactType: string;
}

export function AddFollowupModal({
  company: c,
  onClose,
  onSubmit,
}: {
  company: Company;
  onClose: () => void;
  onSubmit: (company: Company, payload: FollowupSubmitPayload) => void;
}) {
  const origOption: ContactOption | null = c.origContact
    ? {
        key: 'orig',
        label: `${c.origContact.name} (Saarthi 360 · ${c.origContact.dept})`,
        name: c.origContact.name,
        department: c.origContact.dept,
        contactType: 'Saarthi 360',
      }
    : null;
  const altOptions: ContactOption[] = (c.alternateContacts || []).map((a, i) => ({
    key: 'alt' + i,
    label: `${a.name} (${a.contactType}${a.department ? ' · ' + a.department : ''})`,
    name: a.name,
    department: a.department || '',
    contactType: a.contactType,
  }));
  const options: ContactOption[] = [...(origOption ? [origOption] : []), ...altOptions];

  const [contactKey, setContactKey] = useState(options[0] ? options[0].key : 'manual');
  const [manualName, setManualName] = useState('');
  const [manualDept, setManualDept] = useState('');
  const [method, setMethod] = useState('Email');
  const [notes, setNotes] = useState('');
  const [responseReceived, setResponseReceived] = useState(false);
  const [responseDetails, setResponseDetails] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [status, setStatus] = useState('Pending');

  const [showAlt, setShowAlt] = useState(false);
  const [alt, setAlt] = useState({
    name: '',
    department: '',
    designation: '',
    email: '',
    phone: '',
    contactType: 'Accounts Team',
    notes: '',
  });
  const [newContact, setNewContact] = useState<AltContact | null>(null);

  const selected = options.find((o) => o.key === contactKey);
  const canSave = Boolean(
    (contactKey === 'manual'
      ? manualName.trim()
      : contactKey === 'newalt'
        ? newContact
        : selected) && method,
  );

  function saveAlt() {
    if (!alt.name.trim()) return;
    const nc: AltContact = { ...alt, name: alt.name.trim(), addedDate: TODAY.toISOString() };
    setNewContact(nc);
    setShowAlt(false);
    setContactKey('newalt');
  }

  function submit() {
    let person = '';
    let department = '';
    let contactType = 'Other';
    if (contactKey === 'newalt' && newContact) {
      person = newContact.name;
      department = newContact.department;
      contactType = newContact.contactType;
    } else if (contactKey === 'manual') {
      person = manualName.trim();
      department = manualDept.trim();
      contactType = 'Other';
    } else if (selected) {
      person = selected.name;
      department = selected.department;
      contactType = selected.contactType;
    }
    const followup: Followup = {
      contactedDate: TODAY.toISOString(),
      personContacted: person,
      department,
      contactType,
      method,
      notes: notes.trim(),
      responseReceived,
      responseDetails: responseReceived ? responseDetails.trim() : '',
      nextFollowupDate: nextDate || '',
      status,
    };
    onSubmit(c, { followup, newContact: contactKey === 'newalt' ? newContact : null });
  }

  return (
    <Modal onClose={onClose} width={600}>
      <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-base font-bold font-display text-fg">Add Follow-up</h3>
          <div className="text-xs mt-0.5 text-fg-3 truncate">
            {c.name} · FY {c.fy} · Difference {fmtINR(Math.abs(c.tally - c.form26as))}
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
        <div>
          <FieldLabel>Who did you contact?</FieldLabel>
          <Select
            ariaLabel="Who did you contact"
            fullWidth
            value={contactKey}
            onChange={setContactKey}
            options={[
              ...options.map((o) => ({ value: o.key, label: o.label })),
              ...(newContact
                ? [
                    {
                      value: 'newalt',
                      label: `${newContact.name} (${newContact.contactType}${newContact.department ? ' · ' + newContact.department : ''})`,
                    },
                  ]
                : []),
              { value: 'manual', label: 'Someone else (type name)' },
            ]}
          />
          {contactKey === 'manual' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
              <input
                className={inputCls}
                placeholder="Name"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
              />
              <input
                className={inputCls}
                placeholder="Department (optional)"
                value={manualDept}
                onChange={(e) => setManualDept(e.target.value)}
              />
            </div>
          )}
          {!showAlt && (
            <button
              type="button"
              onClick={() => setShowAlt(true)}
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
            >
              <UserPlus size={13} />
              Add Alternate Contact
            </button>
          )}
        </div>

        {showAlt && (
          <div
            className="rounded-lg border border-gold p-3 space-y-2"
            style={{ backgroundColor: alpha(COLORS.goldSoft, 22) }}
          >
            <div className="text-xs font-semibold text-fg">New alternate / accounts contact</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                className={inputCls}
                placeholder="Full name"
                value={alt.name}
                onChange={(e) => setAlt((a) => ({ ...a, name: e.target.value }))}
              />
              <input
                className={inputCls}
                placeholder="Designation"
                value={alt.designation}
                onChange={(e) => setAlt((a) => ({ ...a, designation: e.target.value }))}
              />
              <input
                className={inputCls}
                placeholder="Department"
                value={alt.department}
                onChange={(e) => setAlt((a) => ({ ...a, department: e.target.value }))}
              />
              <Select
                ariaLabel="Contact Type"
                fullWidth
                value={alt.contactType}
                onChange={(v) => setAlt((a) => ({ ...a, contactType: v }))}
                options={CONTACT_TYPES.map((t) => ({ value: t, label: t }))}
              />
              <input
                className={inputCls}
                placeholder="Email"
                value={alt.email}
                onChange={(e) => setAlt((a) => ({ ...a, email: e.target.value }))}
              />
              <input
                className={inputCls}
                placeholder="Phone"
                value={alt.phone}
                onChange={(e) => setAlt((a) => ({ ...a, phone: e.target.value }))}
              />
            </div>
            <input
              className={inputCls}
              placeholder="Notes (optional)"
              value={alt.notes}
              onChange={(e) => setAlt((a) => ({ ...a, notes: e.target.value }))}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAlt(false)}
                className="text-xs font-semibold px-2 py-1 text-fg-3 hover:text-fg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveAlt}
                disabled={!alt.name.trim()}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white bg-gold-solid disabled:opacity-40"
              >
                Save contact
              </button>
            </div>
            <div className="text-2xs text-fg-3">
              The original Saarthi 360 contact is preserved; this is added alongside it.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <FieldLabel>Method</FieldLabel>
            <Select
              ariaLabel="Contact Method"
              fullWidth
              value={method}
              onChange={setMethod}
              options={CONTACT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
          <div>
            <FieldLabel>Outcome status</FieldLabel>
            <Select
              ariaLabel="Outcome status"
              fullWidth
              value={status}
              onChange={setStatus}
              options={FOLLOWUP_STATUSES.map((s) => ({ value: s, label: s }))}
            />
          </div>
        </div>

        <div>
          <FieldLabel>Notes / what was discussed</FieldLabel>
          <textarea
            rows={2}
            className={inputCls}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Asked client to confirm TDS filed for Q2 under correct TAN"
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-fg cursor-pointer">
          <input
            type="checkbox"
            checked={responseReceived}
            onChange={(e) => setResponseReceived(e.target.checked)}
            className="accent-gold"
          />
          Response received
        </label>

        {responseReceived && (
          <textarea
            rows={2}
            className={inputCls}
            value={responseDetails}
            onChange={(e) => setResponseDetails(e.target.value)}
            placeholder="Summary of the client's response"
          />
        )}

        <div className="w-full sm:w-[200px]">
          <FieldLabel>Next follow-up date</FieldLabel>
          <input
            type="date"
            className={inputCls}
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
          />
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
          onClick={submit}
          disabled={!canSave}
          className="text-sm font-semibold px-4 py-2 rounded-lg text-white bg-gold-solid hover:opacity-90 disabled:opacity-40 transition"
        >
          Log Follow-up
        </button>
      </div>
    </Modal>
  );
}
