import type { AuditEntry, ImportHistoryEntry } from '@/types';
import { RAW } from '@/data/dataset';
import { EPOCH_MS, TODAY } from './constants';
import { buildModel, type EntityContacts, type RowStates } from './engine';
import { epochToISO } from './format';
import { domainFrom, fnv, LN, normStd } from './generators';

function isoOffset(days: number, hour = 11): string {
  const d = new Date(TODAY.getTime() + days * EPOCH_MS);
  d.setHours(hour, fnv('h' + days) % 50, 0, 0);
  return d.toISOString();
}

function dateOffset(days: number): string {
  return epochToISO(Math.floor((TODAY.getTime() + days * EPOCH_MS) / EPOCH_MS)).slice(0, 10);
}

export interface SeededState {
  rowState: RowStates;
  entityContacts: EntityContacts;
  audit: AuditEntry[];
}

export function seedData(): SeededState {
  const model = buildModel({}, {}, {}, {}, 500, { tally: true, as26: true });
  const cands = model.companies
    .filter((c) => c.matched && c.contact && (c.finStatus === 'LESS' || c.finStatus === 'EXCESS'))
    .sort((a, b) => Math.abs(b.tally - b.form26as) - Math.abs(a.tally - a.form26as));

  const rowState: RowStates = {};
  const entityContacts: EntityContacts = {};
  const audit: AuditEntry[] = [];
  let aid = 1;

  const pushAudit = (datetime: string, user: string, action: string, record: string, oldValue: string, newValue: string) => {
    audit.push({ id: 'A' + aid++, datetime, user, action, record, oldValue, newValue });
  };

  const [c0, c1, c2, c3, c4] = cands;

  if (c0) {
    rowState[c0.id] = {
      followups: [
        {
          contactedDate: isoOffset(-18),
          personContacted: c0.contact,
          department: c0.dept,
          contactType: 'Saarthi 360',
          method: 'Email',
          notes: `Flagged mismatch between books and 26AS for ${c0.fy}. Requested confirmation of TDS filing.`,
          responseReceived: true,
          responseDetails: 'Acknowledged; said they would check with their CA.',
          nextFollowupDate: dateOffset(-5),
          status: 'Response Received',
        },
        {
          contactedDate: isoOffset(-5),
          personContacted: c0.contact,
          department: c0.dept,
          contactType: 'Saarthi 360',
          method: 'Phone',
          notes: 'Followed up on filing status. Awaiting revised challan details.',
          responseReceived: false,
          responseDetails: '',
          nextFollowupDate: dateOffset(-2),
          status: 'Pending',
        },
      ],
    };
    pushAudit(isoOffset(-18), 'Priya Nair', 'Follow-up logged', `${c0.name} (${c0.fy})`, '—', `Emailed ${c0.contact}`);
    pushAudit(isoOffset(-5), 'Priya Nair', 'Follow-up logged', `${c0.name} (${c0.fy})`, '—', `Called ${c0.contact}`);
  }

  if (c1) {
    rowState[c1.id] = {
      followups: [
        {
          contactedDate: isoOffset(-9),
          personContacted: c1.contact,
          department: c1.dept,
          contactType: 'Saarthi 360',
          method: 'Email',
          notes: 'Requested clarification on excess reflected in 26AS vs Tally.',
          responseReceived: true,
          responseDetails: 'Client confirmed a duplicate entry on their side; correction to be filed next quarter.',
          nextFollowupDate: dateOffset(12),
          status: 'Correction Expected',
        },
      ],
    };
    pushAudit(isoOffset(-9), 'Priya Nair', 'Follow-up logged', `${c1.name} (${c1.fy})`, '—', `Emailed ${c1.contact}`);
  }

  if (c2) {
    const alt = {
      name: 'Sunil ' + LN[fnv(c2.origTan) % LN.length],
      designation: 'Accounts Manager',
      department: 'Accounts',
      contactType: 'Accounts Team',
      email: 'accounts@' + domainFrom(normStd(c2.name)),
      phone: `+91 ${70000 + (fnv('p' + c2.origTan) % 20000)} ${10000 + (fnv('q' + c2.origTan) % 89999)}`,
      notes: 'Handles TDS and reconciliation directly.',
      addedDate: isoOffset(-6),
    };
    entityContacts[c2.origTan] = [alt];
    rowState[c2.id] = {
      followups: [
        {
          contactedDate: isoOffset(-14),
          personContacted: c2.contact,
          department: c2.dept,
          contactType: 'Saarthi 360',
          method: 'Email',
          notes: `Initial query on discrepancy for ${c2.fy}.`,
          responseReceived: true,
          responseDetails: 'Redirected us to their accounts team for TDS matters.',
          nextFollowupDate: dateOffset(-8),
          status: 'Response Received',
        },
        {
          contactedDate: isoOffset(-6),
          personContacted: alt.name,
          department: 'Accounts',
          contactType: 'Accounts Team',
          method: 'Phone',
          notes: 'Spoke with accounts team. They are pulling Form 16A to compare against 26AS.',
          responseReceived: true,
          responseDetails: 'Accounts team confirmed the difference and is verifying which quarter it falls in.',
          nextFollowupDate: dateOffset(0),
          status: 'Correction Expected',
        },
        {
          contactedDate: isoOffset(-1),
          personContacted: alt.name,
          department: 'Accounts',
          contactType: 'Accounts Team',
          method: 'WhatsApp',
          notes: 'Shared our ledger extract for their reference.',
          responseReceived: false,
          responseDetails: '',
          nextFollowupDate: dateOffset(0),
          status: 'Pending',
        },
      ],
    };
    pushAudit(isoOffset(-6), 'Rohit Sharma', 'Alternate contact added', c2.name, '—', `${alt.name} (Accounts Team)`);
    pushAudit(isoOffset(-1), 'Rohit Sharma', 'Follow-up logged', `${c2.name} (${c2.fy})`, '—', `WhatsApp to ${alt.name}`);
  }

  if (c3) {
    rowState[c3.id] = {
      followups: [
        {
          contactedDate: isoOffset(-25),
          personContacted: c3.contact,
          department: c3.dept,
          contactType: 'Saarthi 360',
          method: 'Email',
          notes: 'Raised discrepancy; requested filing confirmation.',
          responseReceived: true,
          responseDetails: 'Client confirmed TDS was filed under correct TAN; timing difference across quarters.',
          nextFollowupDate: dateOffset(-15),
          status: 'Resolved',
        },
      ],
      resolved: true,
      resolution: {
        reason: 'Timing difference',
        remarks: 'Difference was a quarter-boundary timing gap; reconciled after Q4 filing reflected in 26AS.',
        resolvedBy: 'Accounts Manager',
        date: isoOffset(-15),
      },
    };
    pushAudit(isoOffset(-25), 'Priya Nair', 'Follow-up logged', `${c3.name} (${c3.fy})`, '—', `Emailed ${c3.contact}`);
    pushAudit(isoOffset(-15), 'Anita Desai', 'Marked resolved', `${c3.name} (${c3.fy})`, 'LESS', 'RESOLVED · Timing difference');
  }

  if (c4) {
    rowState[c4.id] = {
      followups: [
        {
          contactedDate: isoOffset(-11),
          personContacted: c4.contact,
          department: c4.dept,
          contactType: 'Saarthi 360',
          method: 'Email',
          notes: `Asked client to confirm whether TDS was deducted for ${c4.fy}.`,
          responseReceived: false,
          responseDetails: '',
          nextFollowupDate: dateOffset(-3),
          status: 'No Response',
        },
      ],
    };
    pushAudit(isoOffset(-11), 'Priya Nair', 'Follow-up logged', `${c4.name} (${c4.fy})`, '—', `Emailed ${c4.contact}`);
  }

  audit.sort((a, b) => (a.datetime < b.datetime ? 1 : -1));
  return { rowState, entityContacts, audit };
}

export function seedImportHistory(): ImportHistoryEntry[] {
  const { tallyTxns: t, as26Txns: a, saarthi } = RAW.meta.counts;
  return [
    { id: 'IMP-1', date: isoOffset(-30, 9), source: 'Tally', fy: 'All', records: t, successful: t, failed: 0, importedBy: 'Rohit Sharma' },
    { id: 'IMP-2', date: isoOffset(-30, 10), source: 'Form 26AS', fy: 'All', records: a, successful: a, failed: 0, importedBy: 'Rohit Sharma' },
    { id: 'IMP-3', date: isoOffset(-30, 10), source: 'Saarthi 360', fy: 'All', records: saarthi, successful: saarthi, failed: 0, importedBy: 'System (mock master)' },
  ];
}
