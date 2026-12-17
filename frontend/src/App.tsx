import { useCallback, useEffect, useMemo, useState, type ChangeEvent, type MouseEvent } from 'react';
import { Info } from 'lucide-react';
import Papa from 'papaparse';
import type {
  AuditEntry,
  CleanSavePayload,
  Company,
  CompanyRef,
  CoveragePopoverData,
  FollowupSubmitPayload,
  ImportHistoryEntry,
  ImportResult,
  LoadedSources,
  PageKey,
  PendingMatch,
  ReconFilter,
  Resolution,
  Settings,
  SourceKey,
  ToastItem,
  UserRole,
} from '@/types';
import { RAW } from '@/data/dataset';
import { COLORS, TODAY } from '@/lib/constants';
import {
  buildModel,
  isOpenDiscrepancy,
  type EntityContacts,
  type EntityOverlays,
  type RowStates,
  type SaarthiOverlays,
} from '@/lib/engine';
import { daysBetween } from '@/lib/format';
import { nameSim } from '@/lib/generators';
import { seedData, seedImportHistory } from '@/lib/seed';
import { AddFollowupModal } from '@/components/AddFollowupModal';
import { CleanDataModal } from '@/components/CleanDataModal';
import { CompanyDrilldown } from '@/components/CompanyDrilldown';
import { Footer } from '@/components/Footer';
import { ResolveModal } from '@/components/ResolveModal';
import { Header, Sidebar, type NavBadges } from '@/components/Shell';
import { CoveragePopover, Toasts } from '@/components/ui';
import { AuditTrailPage } from '@/pages/AuditTrailPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { FollowupsPage } from '@/pages/FollowupsPage';
import { ImportHistoryPage } from '@/pages/ImportHistoryPage';
import { ImportPage } from '@/pages/ImportPage';
import { LandingPage } from '@/pages/LandingPage';
import { MatchingPage } from '@/pages/MatchingPage';
import { ReconciliationPage } from '@/pages/ReconciliationPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ShortLessPage } from '@/pages/ShortLessPage';

const VALID_PAGES: readonly PageKey[] = [
  'dashboard',
  'import',
  'matching',
  'reconciliation',
  'shortless',
  'followups',
  'reports',
  'importhistory',
  'audit',
  'settings',
];

function parseRoute(pathname: string): { showLanding: boolean; page: PageKey } {
  const clean = pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  if (!clean) return { showLanding: true, page: 'dashboard' };
  const match = VALID_PAGES.find((p) => p === clean);
  if (match) return { showLanding: false, page: match };
  return { showLanding: true, page: 'dashboard' };
}

export default function App() {
  const seeded = useMemo(() => seedData(), []);
  const initialRoute = useMemo(() => parseRoute(window.location.pathname), []);
  const [showLanding, setShowLanding] = useState(initialRoute.showLanding);
  const [page, setPage] = useState<PageKey>(initialRoute.page);

  const pushPath = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = parseRoute(window.location.pathname);
      setShowLanding(next.showLanding);
      setPage(next.page);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [role, setRole] = useState<UserRole>('Accounts Manager');
  const [globalFY, setGlobalFY] = useState('All');
  const [overlayEnt, setOverlayEnt] = useState<EntityOverlays>({});
  const [overlaySar, setOverlaySar] = useState<SaarthiOverlays>({});
  const [entityContacts, setEntityContacts] = useState<EntityContacts>(seeded.entityContacts);
  const [rowState, setRowState] = useState<RowStates>(seeded.rowState);
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>(seedImportHistory);
  const [auditLog, setAuditLog] = useState<AuditEntry[]>(seeded.audit);
  const [pendingMatches, setPendingMatches] = useState<PendingMatch[]>([]);
  const [loaded, setLoaded] = useState<LoadedSources>({ tally: true, as26: true });
  const [settings, setSettings] = useState<Settings>({ tolerance: 500 });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [followupId, setFollowupId] = useState<string | null>(null);
  const [resolveId, setResolveId] = useState<string | null>(null);
  const [cleanId, setCleanId] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [reconFilter, setReconFilter] = useState<ReconFilter>({
    search: '',
    status: 'All',
    coverage: 'all',
    sort: 'diff_desc',
  });
  const [coveragePopover, setCoveragePopover] = useState<CoveragePopoverData | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const canAct = role !== 'Management';
  const canResolve = role === 'Accounts Manager';

  const model = useMemo(
    () => buildModel(overlayEnt, overlaySar, entityContacts, rowState, settings.tolerance, loaded),
    [overlayEnt, overlaySar, entityContacts, rowState, settings.tolerance, loaded],
  );
  const companies = model.companies;
  const saarthiList = model.sarWork.list;

  const findById = useCallback(
    (id: string) => companies.find((c) => c.id === id) || null,
    [companies],
  );
  const findByOrigTan = useCallback(
    (t: string) => companies.find((c) => c.origTan === t) || null,
    [companies],
  );
  const asOrigTan = (x: CompanyRef) => (typeof x === 'string' ? x : x.origTan);

  const selectedCompany = selectedId ? findById(selectedId) : null;
  const followupCompany = followupId ? findById(followupId) : null;
  const resolveCompany = resolveId ? findById(resolveId) : null;
  const cleanCompany = cleanId ? findById(cleanId) : null;

  const badges = useMemo<NavBadges>(() => {
    const attentionSet = new Set<string>();
    let shortless = 0;
    let followupsDue = 0;
    companies.forEach((c) => {
      if (c.matchStatus === 'review' || c.matchStatus === 'rejected' || c.tanMismatch) {
        attentionSet.add(c.origTan);
      }
      if (isOpenDiscrepancy(c)) shortless++;
      if (!c.resolved && c.followups.length) {
        const nd = c.followups[c.followups.length - 1].nextFollowupDate;
        if (nd && daysBetween(new Date(nd + 'T00:00:00'), TODAY) >= 0) followupsDue++;
      }
    });
    return {
      attention: attentionSet.size + pendingMatches.length,
      shortless,
      followups: followupsDue,
    };
  }, [companies, pendingMatches]);

  /* toasts */
  const addToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const addAudit = useCallback(
    (action: string, record: string, oldValue: string, newValue: string) => {
      setAuditLog((log) => [
        {
          id: 'A' + Date.now() + Math.floor(Math.random() * 999),
          datetime: TODAY.toISOString(),
          user: role,
          action,
          record,
          oldValue: oldValue || '—',
          newValue: newValue || '—',
        },
        ...log,
      ]);
    },
    [role],
  );

  /* navigation */
  const goTo = useCallback(
    (p: PageKey, filterPatch?: Partial<ReconFilter>) => {
      let target: PageKey = p;
      if (filterPatch) {
        setReconFilter((f) => ({ ...f, status: 'All', coverage: 'all', search: '', ...filterPatch }));
        if (p !== 'reconciliation' && (filterPatch.coverage || filterPatch.status)) {
          target = 'reconciliation';
        }
      }
      setShowLanding(false);
      setPage(target);
      pushPath(`/${target}`);
    },
    [pushPath],
  );

  const goHome = useCallback(() => {
    setShowLanding(true);
    pushPath('/');
  }, [pushPath]);

  /* import */
  const onLoadSource = useCallback(
    (key: SourceKey, label: string, records: number) => {
      setLoaded((l) => ({ ...l, [key]: true }));
      setImportHistory((h) => [
        {
          id: 'IMP-' + Date.now(),
          date: TODAY.toISOString(),
          source: label,
          fy: 'All',
          records,
          successful: records,
          failed: 0,
          importedBy: role,
        },
        ...h,
      ]);
      setImportResult({ processed: records, matched: records, duplicates: 0, review: 0 });
      addAudit('Data loaded', label + ' dataset', 'Not loaded', records.toLocaleString('en-IN') + ' records');
      addToast(label + ' loaded (' + records.toLocaleString('en-IN') + ' records)');
    },
    [role, addAudit, addToast],
  );

  const onUnloadAll = useCallback(() => {
    setLoaded({ tally: false, as26: false });
    setImportResult(null);
    addAudit('Data unloaded', 'All source datasets', 'Loaded', 'Not loaded');
    addToast('All datasets unloaded', 'error');
  }, [addAudit, addToast]);

  const onFileUpload = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      Papa.parse<Record<string, string>>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (res) => {
          const rows = res.data || [];
          let matched = 0;
          const duplicates = 0;
          const pend: PendingMatch[] = [];
          const known = model.effEntities;
          const tanIndex: Record<string, (typeof known)[string]> = {};
          for (const t in known) if (known[t].tan) tanIndex[known[t].tan] = known[t];

          rows.forEach((r, i) => {
            const rawName = (r['Company Name'] || r['company_name'] || r['Company'] || r.name || '').toString().trim();
            const rawTAN = (r['TAN'] || r.tan || '').toString().trim().toUpperCase();
            const fy = (r['FY'] || r['Financial Year'] || r.fy || 'All').toString().trim();
            const amt =
              parseFloat(
                (r['TDS Amount'] || r['tds_amount'] || r['Amount'] || r.amount || '0')
                  .toString()
                  .replace(/[^0-9.-]/g, ''),
              ) || 0;
            if (!rawName && !rawTAN) return;
            if (rawTAN && tanIndex[rawTAN]) {
              matched++;
              return;
            }
            let best: (typeof known)[string] | null = null;
            let bestS = 0;
            for (const t in known) {
              const ent = known[t];
              const s = nameSim(rawName, ent.aName || ent.tName);
              if (s > bestS) {
                bestS = s;
                best = ent;
              }
            }
            pend.push({
              id: `PM-${Date.now()}-${i}`,
              source: 'CSV Upload',
              fy,
              rawName,
              rawTAN,
              tdsAmount: amt,
              suggestedName: best ? best.aName || best.tName : '',
              suggestedTan: best ? best.tan : '',
              confidence: Math.round(bestS * 100),
            });
          });

          setPendingMatches((p) => [...pend, ...p]);
          setImportResult({ processed: rows.length, matched, duplicates, review: pend.length });
          setImportHistory((h) => [
            {
              id: 'IMP-' + Date.now(),
              date: TODAY.toISOString(),
              source: `CSV Upload (${file.name})`,
              fy: 'Mixed',
              records: rows.length,
              successful: matched,
              failed: pend.length,
              importedBy: role,
            },
            ...h,
          ]);
          addAudit('CSV uploaded', file.name, '—', `${rows.length} rows · ${pend.length} need review`);
          addToast(`Processed ${rows.length} rows · ${pend.length} need review`);
          if (pend.length) setPage('matching');
        },
        error: () => addToast('Could not parse the CSV file', 'error'),
      });
      e.target.value = '';
    },
    [model, role, addAudit, addToast],
  );

  /* matching decisions */
  const onConfirm = useCallback(
    (x: CompanyRef) => {
      const t = asOrigTan(x);
      const c = findByOrigTan(t);
      setOverlayEnt((o) => ({ ...o, [t]: { ...o[t], matchStatus: 'confirmed' } }));
      addAudit(
        'Match confirmed',
        c ? c.name : t,
        c && c.saarthiName ? 'Suggested: ' + c.saarthiName : 'Review',
        'Confirmed',
      );
      addToast('Match confirmed');
    },
    [findByOrigTan, addAudit, addToast],
  );

  const onReject = useCallback(
    (x: CompanyRef) => {
      const t = asOrigTan(x);
      const c = findByOrigTan(t);
      setOverlayEnt((o) => ({ ...o, [t]: { ...o[t], matchStatus: 'rejected', forceSaarthiId: undefined } }));
      addAudit(
        'Match rejected',
        c ? c.name : t,
        c && c.saarthiName ? c.saarthiName : 'Suggestion',
        'Rejected (no Saarthi link)',
      );
      addToast('Match rejected', 'error');
    },
    [findByOrigTan, addAudit, addToast],
  );

  const onManualMap = useCallback(
    (t: string, sid: string) => {
      const c = findByOrigTan(t);
      const sar = saarthiList.find((s) => s.id === sid);
      setOverlayEnt((o) => ({ ...o, [t]: { ...o[t], forceSaarthiId: sid, matchStatus: 'confirmed' } }));
      addAudit('Manually mapped', c ? c.name : t, 'Unmatched / review', 'Mapped to ' + (sar ? sar.name : sid));
      addToast('Mapped to ' + (sar ? sar.name : 'Saarthi record'));
    },
    [findByOrigTan, saarthiList, addAudit, addToast],
  );

  /* clean data */
  const openClean = useCallback(
    (x: CompanyRef) => {
      const c = typeof x === 'string' ? findByOrigTan(x) : x;
      if (c) setCleanId(c.id);
    },
    [findByOrigTan],
  );

  const saveClean = useCallback(
    (c: Company, { entPatch, sarPatch, sid, changes, markClean }: CleanSavePayload) => {
      if (Object.keys(entPatch).length) {
        setOverlayEnt((o) => ({ ...o, [c.origTan]: { ...o[c.origTan], ...entPatch } }));
      }
      if (sid && Object.keys(sarPatch).length) {
        setOverlaySar((o) => ({ ...o, [sid]: { ...o[sid], ...sarPatch } }));
      }
      changes.forEach((ch) =>
        addAudit(markClean ? 'Data cleaned' : 'Data edited', `${c.name} · ${ch.field}`, ch.from, ch.to),
      );
      if (markClean && !changes.length) addAudit('Marked clean', c.name, '—', 'Reviewed');
      addToast(markClean ? 'Saved and marked clean' : 'Changes saved and recalculated');
      setCleanId(null);
    },
    [addAudit, addToast],
  );

  /* pending csv records */
  const onConfirmPending = useCallback(
    (id: string) => {
      const pm = pendingMatches.find((p) => p.id === id);
      setPendingMatches((p) => p.filter((x) => x.id !== id));
      addAudit(
        'Import record confirmed',
        pm ? pm.rawName : id,
        'Pending review',
        'Queued for import' + (pm && pm.suggestedName ? ' → ' + pm.suggestedName : ''),
      );
      addToast('Record confirmed and queued');
    },
    [pendingMatches, addAudit, addToast],
  );

  const onRejectPending = useCallback(
    (id: string) => {
      const pm = pendingMatches.find((p) => p.id === id);
      setPendingMatches((p) => p.filter((x) => x.id !== id));
      addAudit('Import record rejected', pm ? pm.rawName : id, 'Pending review', 'Discarded');
      addToast('Record discarded', 'error');
    },
    [pendingMatches, addAudit, addToast],
  );

  /* follow-ups */
  const submitFollowup = useCallback(
    (c: Company, { followup, newContact }: FollowupSubmitPayload) => {
      setRowState((rs) => {
        const prev = rs[c.id] || {};
        return { ...rs, [c.id]: { ...prev, followups: [...(prev.followups || []), followup] } };
      });
      if (newContact) {
        setEntityContacts((ec) => ({ ...ec, [c.origTan]: [...(ec[c.origTan] || []), newContact] }));
        addAudit('Alternate contact added', c.name, '—', `${newContact.name} (${newContact.contactType})`);
      }
      addAudit('Follow-up logged', `${c.name} (${c.fy})`, '—', `${followup.method} to ${followup.personContacted}`);
      addToast('Follow-up logged');
      setFollowupId(null);
    },
    [addAudit, addToast],
  );

  /* resolve */
  const submitResolve = useCallback(
    (c: Company, resolution: Resolution) => {
      setRowState((rs) => ({ ...rs, [c.id]: { ...(rs[c.id] || {}), resolved: true, resolution } }));
      addAudit('Marked resolved', `${c.name} (${c.fy})`, c.finStatus, 'RESOLVED · ' + resolution.reason);
      addToast('Marked as resolved');
      setResolveId(null);
    },
    [addAudit, addToast],
  );

  const onCoverageClick = useCallback((company: Company, e: MouseEvent<HTMLButtonElement>) => {
    setCoveragePopover({ company, x: e.clientX, y: e.clientY });
  }, []);

  if (showLanding) {
    return (
      <LandingPage
        onEnter={(target = 'dashboard') => {
          goTo(target);
          window.scrollTo({ top: 0 });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-app text-fg font-sans">
      <Sidebar
        page={page}
        goTo={goTo}
        badges={badges}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onGoHome={goHome}
      />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header
          page={page}
          globalFY={globalFY}
          setGlobalFY={setGlobalFY}
          role={role}
          setRole={setRole}
          onOpenMobileMenu={() => setMobileNavOpen(true)}
        />
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          {!canAct && (
            <div
              className="mb-4 rounded-lg px-4 py-2.5 text-xs flex items-center gap-2 border"
              style={{
                backgroundColor: COLORS.resolved.bg,
                color: COLORS.resolved.text,
                borderColor: COLORS.resolved.border,
              }}
            >
              <Info size={14} className="shrink-0" />
              <span>
                You are viewing as <b>Management</b> — this is a read-only role. Switch to an Accounts role to make changes.
              </span>
            </div>
          )}

          {page === 'dashboard' && <DashboardPage companies={companies} globalFY={globalFY} goTo={goTo} />}
          {page === 'import' && (
            <ImportPage
              loaded={loaded}
              onLoadSource={onLoadSource}
              onUnloadAll={onUnloadAll}
              onFileUpload={onFileUpload}
              importResult={importResult}
              importHistory={importHistory}
              canAct={canAct}
              goTo={goTo}
              counts={RAW.meta.counts}
            />
          )}
          {page === 'matching' && (
            <MatchingPage
              companies={companies}
              saarthiList={saarthiList}
              pendingMatches={pendingMatches}
              onConfirm={onConfirm}
              onReject={onReject}
              onManualMap={onManualMap}
              onClean={openClean}
              onConfirmPending={onConfirmPending}
              onRejectPending={onRejectPending}
              canAct={canAct}
            />
          )}
          {page === 'reconciliation' && (
            <ReconciliationPage
              companies={companies}
              globalFY={globalFY}
              filter={reconFilter}
              setFilter={setReconFilter}
              onOpen={setSelectedId}
              onCoverageClick={onCoverageClick}
              onClean={openClean}
            />
          )}
          {page === 'shortless' && (
            <ShortLessPage
              companies={companies}
              globalFY={globalFY}
              onOpen={setSelectedId}
              onQuickFollowup={setFollowupId}
            />
          )}
          {page === 'followups' && (
            <FollowupsPage
              companies={companies}
              onOpen={setSelectedId}
              onQuickFollowup={setFollowupId}
            />
          )}
          {page === 'reports' && <ReportsPage companies={companies} globalFY={globalFY} />}
          {page === 'importhistory' && <ImportHistoryPage importHistory={importHistory} />}
          {page === 'audit' && <AuditTrailPage auditLog={auditLog} />}
          {page === 'settings' && (
            <SettingsPage settings={settings} setSettings={setSettings} canAct={canAct} />
          )}
        </main>
        <Footer compact />
      </div>

      {selectedCompany && (
        <CompanyDrilldown
          company={selectedCompany}
          onClose={() => setSelectedId(null)}
          onAddFollowup={(c) => setFollowupId(c.id)}
          onResolve={(c) => setResolveId(c.id)}
          onClean={(c) => setCleanId(c.id)}
          onConfirm={onConfirm}
          onReject={onReject}
          canAct={canAct}
          canResolve={canResolve}
        />
      )}
      {followupCompany && (
        <AddFollowupModal
          company={followupCompany}
          onClose={() => setFollowupId(null)}
          onSubmit={submitFollowup}
        />
      )}
      {resolveCompany && (
        <ResolveModal
          company={resolveCompany}
          onClose={() => setResolveId(null)}
          onSubmit={submitResolve}
          role={role}
        />
      )}
      {cleanCompany && (
        <CleanDataModal
          company={cleanCompany}
          onClose={() => setCleanId(null)}
          onSave={saveClean}
          onConfirm={onConfirm}
          onReject={onReject}
          canAct={canAct}
        />
      )}
      {coveragePopover && (
        <CoveragePopover data={coveragePopover} onClose={() => setCoveragePopover(null)} />
      )}
      <Toasts toasts={toasts} />
    </div>
  );
}
