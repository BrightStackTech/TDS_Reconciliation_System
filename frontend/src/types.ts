/* ------------------------------------------------------------------ */
/* Domain types                                                        */
/* ------------------------------------------------------------------ */

export type FinStatus = 'MATCH' | 'LESS' | 'EXCESS' | 'MISSING' | 'NOT APPLICABLE';
export type Status = FinStatus | 'PENDING REVIEW';
export type DispStatus = Status | 'RESOLVED';

export type CoverageGroup = '3of3' | '2of3' | '1of3' | 'none';
export type CoverageKey =
  | '3of3'
  | '2of3_TA' | '2of3_TS' | '2of3_AS'
  | '1of3_T' | '1of3_A' | '1of3_S'
  | 'none';
export type CoverageFilter = 'all' | CoverageGroup | CoverageKey;

export type MatchStatus = 'auto' | 'confirmed' | 'review' | 'rejected' | 'nosaarthi';
export type Priority = 'High' | 'Medium' | 'Low';

/** A colour tone: CSS colour values (usually `var(--color-…)`). */
export interface Tone {
  text: string;
  bg: string;
  border: string;
  solid: string;
}

export interface Contact {
  name: string;
  email: string;
  phone: string;
  role: string;
  dept: string;
}

export interface AltContact {
  name: string;
  department: string;
  designation: string;
  email: string;
  phone: string;
  contactType: string;
  notes: string;
  addedDate: string;
}

export interface Followup {
  contactedDate: string;
  personContacted: string;
  department: string;
  contactType: string;
  method: string;
  notes: string;
  responseReceived: boolean;
  responseDetails: string;
  nextFollowupDate: string;
  status: string;
}

export interface Resolution {
  reason: string;
  remarks: string;
  resolvedBy: string;
  date: string;
}

export interface RowState {
  followups?: Followup[];
  resolved?: boolean;
  resolution?: Resolution;
  investigationNotes?: string;
  cleaned?: boolean;
}

export interface EntityOverlay {
  tan?: string;
  tName?: string;
  aName?: string;
  canonicalName?: string;
  cleaned?: boolean;
  matchStatus?: 'confirmed' | 'rejected';
  forceSaarthiId?: string;
}

export interface SaarthiOverlay {
  name?: string;
  tan?: string;
  pan?: string;
  gstin?: string;
}

export interface SaarthiRecord {
  id: string;
  name: string;
  origName: string;
  tan: string;
  origTan: string;
  pan: string;
  gstin: string;
  contact: Contact;
  fyMap: Record<number, number>;
}

export interface SaarthiWorking {
  list: SaarthiRecord[];
  byId: Record<string, SaarthiRecord>;
  byTan: Record<string, SaarthiRecord>;
  floating: SaarthiRecord[];
}

export interface EffEntity {
  origTan: string;
  tan: string;
  tName: string;
  aName: string;
}

export interface MatchResult {
  sar: SaarthiRecord | null;
  basis: string;
  conf: number;
  mismatch: boolean;
  status: MatchStatus;
}

export interface TallyTxn {
  date: string;
  amount: number;
}
export interface As26Txn {
  amount: number;
}

/** One company × financial-year reconciliation row. */
export interface Company {
  id: string;
  tan: string;
  origTan: string;
  fi: number;
  fy: string;
  name: string;
  canonical: string;
  rawTallyName: string;
  rawAs26Name: string;
  stdTallyName: string;
  stdAs26Name: string;
  tally: number;
  form26as: number;
  saarthi: number;
  saarthiName: string;
  saarthiId: string;
  tallyTan: string;
  as26Tan: string;
  saarthiTan: string;
  pan: string;
  gstin: string;
  contact: string;
  email: string;
  phone: string;
  origContact: Contact | null;
  dept: string;
  alternateContacts: AltContact[];
  matchConfidence: number;
  matchBasis: string;
  matchStatus: MatchStatus;
  tanMismatch: boolean;
  matched: boolean;
  coverageKey: CoverageKey;
  coverageGroup: CoverageGroup;
  present: { t: boolean; a: boolean; s: boolean };
  finStatus: FinStatus;
  status: Status;
  dispStatus: DispStatus;
  resolved: boolean;
  resolution: Resolution | null;
  followups: Followup[];
  investigationNotes: string;
  cleaned: boolean;
  transactions: { tally: TallyTxn[]; as26: As26Txn[] };
  openedDaysAgo: number;
}

export interface Model {
  companies: Company[];
  entMatch: Record<string, MatchResult>;
  effEntities: Record<string, EffEntity>;
  sarWork: SaarthiWorking;
}

export interface LoadedSources {
  tally: boolean;
  as26: boolean;
}
export type SourceKey = keyof LoadedSources;

export interface ImportHistoryEntry {
  id: string;
  date: string;
  source: string;
  fy: string;
  records: number;
  successful: number;
  failed: number;
  importedBy: string;
}

export interface AuditEntry {
  id: string;
  datetime: string;
  user: string;
  action: string;
  record: string;
  oldValue: string;
  newValue: string;
}

export interface PendingMatch {
  id: string;
  source: string;
  fy: string;
  rawName: string;
  rawTAN: string;
  tdsAmount: number;
  suggestedName: string;
  suggestedTan: string;
  confidence: number;
}

export interface ImportResult {
  processed: number;
  matched: number;
  duplicates: number;
  review: number;
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error';
}

export type SortKey = 'diff_desc' | 'diff_asc' | 'tally_desc' | 'name_asc' | 'conf_asc';

export interface ReconFilter {
  search: string;
  status: 'All' | DispStatus;
  coverage: CoverageFilter;
  sort: SortKey;
}

export type PageKey =
  | 'dashboard'
  | 'import'
  | 'matching'
  | 'reconciliation'
  | 'shortless'
  | 'followups'
  | 'reports'
  | 'importhistory'
  | 'audit'
  | 'settings';

export type GoTo = (page: PageKey, filterPatch?: Partial<ReconFilter>) => void;

export type UserRole = 'Accounts Executive' | 'Accounts Manager' | 'Management';

export interface Settings {
  tolerance: number;
}

export interface CoveragePopoverData {
  company: Company;
  x: number;
  y: number;
}

export interface FieldChange {
  field: string;
  from: string;
  to: string;
}

export interface CleanSavePayload {
  entPatch: EntityOverlay;
  sarPatch: SaarthiOverlay;
  sid: string;
  changes: FieldChange[];
  markClean: boolean;
}

export interface FollowupSubmitPayload {
  followup: Followup;
  newContact: AltContact | null;
}

/** Entity-level aggregate used on the matching screen. */
export interface MatchEntity {
  origTan: string;
  tan: string;
  name: string;
  rawTallyName: string;
  rawAs26Name: string;
  stdTallyName: string;
  stdAs26Name: string;
  saarthiName: string;
  saarthiId: string;
  saarthiTan: string;
  pan: string;
  gstin: string;
  matchConfidence: number;
  matchBasis: string;
  matchStatus: MatchStatus;
  tanMismatch: boolean;
  matched: boolean;
  cleaned: boolean;
  tally: number;
  as26: number;
  saarthi: number;
  fyCount: number;
}

/** Accepts either an origTan string or a company row. */
export type CompanyRef = string | Company;
