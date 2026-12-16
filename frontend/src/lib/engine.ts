/*
 * MATCHING + RECONCILIATION ENGINE
 * Priority: exact TAN -> (PAN/GSTIN via Saarthi) -> standardized name -> fuzzy
 * name. A fuzzy/name match NEVER overrides a conflicting TAN -> flagged for
 * manual review.
 */
import type {
  AltContact,
  Company,
  CoverageFilter,
  CoverageGroup,
  CoverageKey,
  EffEntity,
  EntityOverlay,
  FinStatus,
  LoadedSources,
  MatchResult,
  Model,
  RowState,
  SaarthiOverlay,
  SaarthiRecord,
  SaarthiWorking,
  Status,
} from '@/types';
import { RAW } from '@/data/dataset';
import { fyLabel } from './constants';
import { epochToISO, nz } from './format';
import { fnv, makeContact, makeGstin, makePan, nameSim, normStd } from './generators';

export type EntityOverlays = Record<string, EntityOverlay>;
export type SaarthiOverlays = Record<string, SaarthiOverlay>;
export type EntityContacts = Record<string, AltContact[]>;
export type RowStates = Record<string, RowState>;

function buildSaarthiWorking(overlaySar: SaarthiOverlays): SaarthiWorking {
  const list: SaarthiRecord[] = RAW.sar.map(([id, name, tan, fya]) => {
    const ov = overlaySar[id] || {};
    const effTan = ov.tan !== undefined ? ov.tan : tan;
    const effName = ov.name !== undefined ? ov.name : name;
    const pan = ov.pan !== undefined ? ov.pan : makePan(effTan || id);
    const gstin = ov.gstin !== undefined ? ov.gstin : effTan ? makeGstin(effTan, pan) : '';
    const contact = makeContact(tan || id, normStd(name), 'orig');
    const fyMap: Record<number, number> = {};
    fya.forEach(([fi, amt]) => {
      fyMap[fi] = amt;
    });
    return { id, name: effName, origName: name, tan: effTan, origTan: tan, pan, gstin, contact, fyMap };
  });
  const byId: Record<string, SaarthiRecord> = {};
  const byTan: Record<string, SaarthiRecord> = {};
  list.forEach((r) => {
    byId[r.id] = r;
    if (r.tan) byTan[r.tan] = r;
  });
  return { list, byId, byTan, floating: [] };
}

function effEntity(tan: string, overlayEnt: EntityOverlays): EffEntity {
  const [tN, aN] = RAW.ent[tan];
  const ov = overlayEnt[tan] || {};
  return {
    origTan: tan,
    tan: ov.tan !== undefined ? ov.tan : tan,
    tName: ov.tName !== undefined ? ov.tName : tN,
    aName: ov.aName !== undefined ? ov.aName : aN,
  };
}

function matchEntity(eff: EffEntity, ovIn: EntityOverlay | undefined, sarWork: SaarthiWorking): MatchResult {
  const ov = ovIn || {};
  if (ov.matchStatus === 'rejected') return { sar: null, basis: 'Match rejected', conf: 0, mismatch: false, status: 'rejected' };
  if (ov.forceSaarthiId && sarWork.byId[ov.forceSaarthiId]) {
    return { sar: sarWork.byId[ov.forceSaarthiId], basis: 'Manual mapping', conf: 100, mismatch: false, status: 'confirmed' };
  }
  const exact = eff.tan ? sarWork.byTan[eff.tan] : null;
  if (exact) {
    const confirmed = ov.matchStatus === 'confirmed';
    return { sar: exact, basis: 'Exact TAN', conf: confirmed ? 100 : 99, mismatch: false, status: confirmed ? 'confirmed' : 'auto' };
  }
  const repName = eff.aName || eff.tName;
  let bt: SaarthiRecord | null = null;
  let bts = 0;
  let bn: SaarthiRecord | null = null;
  let bns = 0;
  for (const r of sarWork.floating) {
    const s = nameSim(repName, r.name);
    if (r.tan) {
      if (s > bts) {
        bts = s;
        bt = r;
      }
    } else if (s > bns) {
      bns = s;
      bn = r;
    }
  }
  if (ov.matchStatus === 'confirmed' && (bt || bn)) {
    const r = (bts >= bns ? bt : bn) || bt || bn;
    return { sar: r, basis: 'Confirmed match', conf: 100, mismatch: false, status: 'confirmed' };
  }
  if (bt && bts >= 0.82 && bt.tan !== eff.tan) {
    return { sar: bt, basis: 'Name match, TAN conflict', conf: Math.round(bts * 100), mismatch: true, status: 'review' };
  }
  if (bn && bns >= 0.9) return { sar: bn, basis: 'Standardized name', conf: 85, mismatch: false, status: 'auto' };
  if (bn && bns >= 0.55) {
    const conf = Math.round(bns * 100);
    return { sar: bn, basis: 'Fuzzy name', conf, mismatch: false, status: conf < 80 ? 'review' : 'auto' };
  }
  return { sar: null, basis: 'No Saarthi match', conf: 0, mismatch: false, status: 'nosaarthi' };
}

function finStatus(t: number, a: number, s: number, tol: number): FinStatus {
  if (!nz(t) && !nz(a)) return nz(s) ? 'MISSING' : 'NOT APPLICABLE';
  if (!nz(t) || !nz(a)) return 'MISSING';
  if (Math.abs(t - a) <= tol) return 'MATCH';
  return t - a > 0 ? 'EXCESS' : 'LESS';
}

function coverageKeyOf(pT: boolean, pA: boolean, pS: boolean): CoverageKey {
  const n = (pT ? 1 : 0) + (pA ? 1 : 0) + (pS ? 1 : 0);
  if (n === 3) return '3of3';
  if (n === 2) return pT && pA ? '2of3_TA' : pT && pS ? '2of3_TS' : '2of3_AS';
  if (n === 1) return pT ? '1of3_T' : pA ? '1of3_A' : '1of3_S';
  return 'none';
}

export const COV_GROUP = (k: CoverageKey): CoverageGroup =>
  k === '3of3' ? '3of3' : k[0] === '2' ? '2of3' : k[0] === '1' ? '1of3' : 'none';

export const COV_LABEL: Record<CoverageKey, string> = {
  '3of3': '3 of 3',
  '2of3_TA': 'Tally + 26AS',
  '2of3_TS': 'Tally + Saarthi',
  '2of3_AS': '26AS + Saarthi',
  '1of3_T': 'Tally only',
  '1of3_A': '26AS only',
  '1of3_S': 'Saarthi only',
  none: 'No Match',
};

export function buildModel(
  overlayEnt: EntityOverlays,
  overlaySar: SaarthiOverlays,
  entityContacts: EntityContacts,
  rowState: RowStates,
  tolerance: number,
  loaded: LoadedSources,
): Model {
  const sarWork = buildSaarthiWorking(overlaySar);
  const effEntities: Record<string, EffEntity> = {};
  const entityTanSet = new Set<string>();
  for (const tan in RAW.ent) {
    const e = effEntity(tan, overlayEnt);
    effEntities[tan] = e;
    if (e.tan) entityTanSet.add(e.tan);
  }
  sarWork.floating = sarWork.list.filter((r) => !r.tan || !entityTanSet.has(r.tan));
  const entMatch: Record<string, MatchResult> = {};
  for (const tan in effEntities) entMatch[tan] = matchEntity(effEntities[tan], overlayEnt[tan], sarWork);

  const companies: Company[] = [];
  for (const tan in RAW.fy) {
    const eff = effEntities[tan];
    const m = entMatch[tan];
    const ov = overlayEnt[tan] || {};
    for (const [fi, tAmt0, aAmt0] of RAW.fy[tan]) {
      const sar = m.status !== 'rejected' ? m.sar : null;
      const saarthi = sar ? sar.fyMap[fi] || 0 : 0;
      const tally = loaded.tally ? tAmt0 : 0;
      const as26 = loaded.as26 ? aAmt0 : 0;
      if (!nz(tally) && !nz(as26) && !nz(saarthi)) continue;
      const id = tan + '__' + fi;
      const rs = rowState[id] || {};
      const pT = nz(tally);
      const pA = nz(as26);
      const pS = nz(saarthi);
      const covKey = coverageKeyOf(pT, pA, pS);
      const fs = finStatus(tally, as26, saarthi, tolerance);
      const repRaw = eff.aName || eff.tName || '(unnamed)';
      const canonical = ov.canonicalName || (sar ? sar.name : repRaw);
      const contact = sar ? sar.contact : null;
      const status: Status = m.status === 'review' || m.mismatch ? 'PENDING REVIEW' : m.status === 'rejected' ? 'NOT APPLICABLE' : fs;
      const txT = loaded.tally ? RAW.txT[tan]?.[fi] ?? [] : [];
      const txA = loaded.as26 ? RAW.txA[tan]?.[fi] ?? [] : [];
      companies.push({
        id,
        tan: eff.tan,
        origTan: tan,
        fi,
        fy: fyLabel(fi),
        name: canonical,
        canonical,
        rawTallyName: eff.tName,
        rawAs26Name: eff.aName,
        stdTallyName: normStd(eff.tName),
        stdAs26Name: normStd(eff.aName),
        tally,
        form26as: as26,
        saarthi,
        saarthiName: sar ? sar.name : '',
        saarthiId: sar ? sar.id : '',
        tallyTan: pT ? eff.tan : '',
        as26Tan: pA ? eff.tan : '',
        saarthiTan: sar ? sar.tan : '',
        pan: sar ? sar.pan : '',
        gstin: sar ? sar.gstin : '',
        contact: contact ? contact.name : '',
        email: contact ? contact.email : '',
        phone: contact ? contact.phone : '',
        origContact: contact,
        dept: contact ? contact.dept : '',
        alternateContacts: entityContacts[tan] || [],
        matchConfidence: m.conf,
        matchBasis: m.basis,
        matchStatus: m.status,
        tanMismatch: m.mismatch,
        matched: !!sar,
        coverageKey: covKey,
        coverageGroup: COV_GROUP(covKey),
        present: { t: pT, a: pA, s: pS },
        finStatus: fs,
        status,
        dispStatus: rs.resolved ? 'RESOLVED' : status,
        resolved: !!rs.resolved,
        resolution: rs.resolution || null,
        followups: rs.followups || [],
        investigationNotes: rs.investigationNotes || '',
        cleaned: !!(ov.cleaned || rs.cleaned),
        transactions: {
          tally: txT.map(([d, amt]) => ({ date: epochToISO(d), amount: amt })),
          as26: txA.map((amt) => ({ amount: amt })),
        },
        openedDaysAgo: 3 + (fnv(id) % 85),
      });
    }
  }
  return { companies, entMatch, effEntities, sarWork };
}

/* ------------------------------------------------------------------ */
/* Filters shared by several pages                                     */
/* ------------------------------------------------------------------ */
export function filterByFY(list: Company[], fy: string): Company[] {
  return fy === 'All' ? list : list.filter((c) => c.fy === fy);
}

export function matchesCoverage(c: Company, f: CoverageFilter): boolean {
  if (f === 'all') return true;
  if (f === '3of3' || f === 'none' || f === '2of3' || f === '1of3') return c.coverageGroup === f;
  return c.coverageKey === f;
}

export function coverageFilterLabel(k: CoverageFilter): string {
  if (k === 'all') return 'All Coverage';
  if (k === '2of3') return '2 of 3';
  if (k === '1of3') return '1 of 3';
  return COV_LABEL[k];
}

/** Open discrepancy that is ready for investigation (identity is settled). */
export function isOpenDiscrepancy(c: Company): boolean {
  return (
    !c.resolved &&
    c.matchStatus !== 'review' &&
    c.matchStatus !== 'rejected' &&
    (c.finStatus === 'LESS' || c.finStatus === 'EXCESS' || c.finStatus === 'MISSING')
  );
}
