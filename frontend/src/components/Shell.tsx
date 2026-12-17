import { useEffect } from 'react';
import {
  AlertTriangle,
  FileBarChart,
  GitMerge,
  History,
  LayoutDashboard,
  Menu,
  Moon,
  PhoneCall,
  Settings as SettingsIcon,
  ShieldCheck,
  Sun,
  Table2,
  UploadCloud,
  User as UserIcon,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { GoTo, PageKey, UserRole } from '@/types';
import { COLORS, FYS_DESC, USER_ROLES } from '@/lib/constants';
import { cn } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { BRAND_NAME, BRAND_TAGLINE, BrandLogo } from './BrandLogo';
import { Select } from './ui';

export interface NavBadges {
  attention: number;
  shortless: number;
  followups: number;
}

interface NavItem {
  key: PageKey;
  label: string;
  icon: LucideIcon;
  badge?: keyof NavBadges;
}

const NAV_ITEMS: NavItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'import', label: 'Data Import', icon: UploadCloud },
  { key: 'matching', label: 'Data Cleaning & Matching', icon: GitMerge, badge: 'attention' },
  { key: 'reconciliation', label: 'Reconciliation', icon: Table2 },
  { key: 'shortless', label: 'TDS Short / Less', icon: AlertTriangle, badge: 'shortless' },
  { key: 'followups', label: 'Follow-ups', icon: PhoneCall, badge: 'followups' },
  { key: 'reports', label: 'Reports', icon: FileBarChart },
  { key: 'importhistory', label: 'Import History', icon: History },
  { key: 'audit', label: 'Audit Trail', icon: ShieldCheck },
  { key: 'settings', label: 'Settings', icon: SettingsIcon },
];

const PAGE_TITLES: Record<PageKey, [string, string]> = {
  dashboard: ['Reconciliation Dashboard', 'Three-source TDS overview across Tally, Form 26AS and Saarthi 360'],
  import: ['Data Import', 'Load and manage your source datasets'],
  matching: ['Data Cleaning & Matching', 'Standardize identities and resolve matches across sources'],
  reconciliation: ['Reconciliation', 'Company-wise TDS reconciliation with source coverage'],
  shortless: ['TDS Short / Less', 'Open discrepancies that require investigation'],
  followups: ['Follow-ups', 'Track client outreach on open discrepancies'],
  reports: ['Reports', 'Reconciliation, coverage and resolution reports'],
  importhistory: ['Import History', 'Full log of every data import'],
  audit: ['Audit Trail', 'Every manual change, follow-up and resolution'],
  settings: ['Settings', 'Appearance, reconciliation tolerance and matching rules'],
};

export function Sidebar({
  page,
  goTo,
  badges,
  mobileOpen,
  onCloseMobile,
  onGoHome,
}: {
  page: PageKey;
  goTo: GoTo;
  badges: NavBadges;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onGoHome?: () => void;
}) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const handleNav = (key: PageKey) => {
    goTo(key);
    onCloseMobile();
  };

  const navContent = (
    <div className="w-64 h-full flex flex-col bg-sidebar text-sidebar-fg border-r border-sidebar-line">
      <div className="px-5 py-5 flex items-center justify-between gap-2.5 border-b border-sidebar-line">
        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            onGoHome?.();
          }}
          className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 transition"
          title="Back to Landing Page"
        >
          <BrandLogo size={36} />
          <div className="min-w-0">
            <div className="text-sm font-bold text-sidebar-active-fg font-display leading-tight truncate">
              {BRAND_NAME}
            </div>
            <div className="text-2xs text-sidebar-muted truncate">{BRAND_TAGLINE}</div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-sidebar-muted hover:text-sidebar-active-fg hover:bg-sidebar-active transition"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 py-3 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const active = page === item.key;
          const Icon = item.icon;
          const b = item.badge ? badges[item.badge] : 0;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleNav(item.key)}
              className={cn(
                'w-full flex items-center gap-3 px-5 py-2.5 text-sm transition relative',
                active
                  ? 'bg-sidebar-active text-sidebar-active-fg font-semibold'
                  : 'text-sidebar-fg font-medium hover:bg-sidebar-active/70 hover:text-sidebar-active-fg',
              )}
            >
              {active && <span className="absolute left-0 top-0 bottom-0 w-1 rounded-r bg-gold" />}
              <Icon size={17} className={active ? 'text-gold shrink-0' : 'text-sidebar-muted shrink-0'} />
              <span className="flex-1 text-left truncate">{item.label}</span>
              {b > 0 && (
                <span
                  className="text-3xs font-bold px-1.5 py-0.5 rounded-full text-white min-w-[18px] text-center"
                  style={{ backgroundColor: item.badge === 'followups' ? COLORS.less.solid : COLORS.goldSolid }}
                >
                  {b}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-3 border-t border-sidebar-line text-2xs text-sidebar-muted">
        Data: Tally + Form 26AS (real) · Saarthi 360 (mock master)
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">{navContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[65] lg:hidden flex bg-overlay backdrop-blur-[1px]"
          onClick={onCloseMobile}
        >
          <aside className="h-full max-w-[85vw] shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}

export function Header({
  page,
  globalFY,
  setGlobalFY,
  role,
  setRole,
  onOpenMobileMenu,
}: {
  page: PageKey;
  globalFY: string;
  setGlobalFY: (fy: string) => void;
  role: UserRole;
  setRole: (role: UserRole) => void;
  onOpenMobileMenu: () => void;
}) {
  const [title, sub] = PAGE_TITLES[page] || ['', ''];
  const { resolved, toggleTheme } = useTheme();

  const fyOptions = [
    { value: 'All', label: 'All Financial Years' },
    ...FYS_DESC.map((fy) => ({ value: fy, label: fy })),
  ];
  const roleOptions = USER_ROLES.map((r) => ({ value: r, label: r }));

  return (
    <header className="bg-surface border-b border-line sticky top-0 z-40">
      {/* Main navbar */}
      <div className="px-4 sm:px-6 py-3.5 lg:py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2.5 -ml-1 rounded-lg border border-line text-fg hover:bg-hover transition shrink-0"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg font-bold font-display truncate text-fg">{title}</h1>
            <div className="text-xs truncate text-fg-2 hidden sm:block">{sub}</div>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Desktop dropdowns */}
          <div className="hidden lg:flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-fg-3">FY</span>
              <Select
                ariaLabel="Financial Year"
                size="sm"
                align="right"
                value={globalFY}
                onChange={setGlobalFY}
                options={fyOptions}
              />
            </div>

            <div className="flex items-center gap-1.5 pl-3 border-l border-line">
              <UserIcon size={15} className="text-fg-3 shrink-0" />
              <Select
                ariaLabel="User Role"
                size="sm"
                align="right"
                value={role}
                onChange={(next) => setRole(next as UserRole)}
                options={roleOptions}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center p-2.5 lg:p-2 rounded-lg border border-line bg-surface text-fg hover:bg-hover transition shrink-0"
            title={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {resolved === 'dark' ? (
              <Sun size={18} className="lg:w-4 lg:h-4 text-gold" />
            ) : (
              <Moon size={18} className="lg:w-4 lg:h-4 text-fg-2" />
            )}
          </button>
        </div>
      </div>

      {/* Secondary navbar for mobile & tablet screens */}
      <div className="lg:hidden px-4 sm:px-6 py-2.5 border-t border-line bg-surface-2/60 grid grid-cols-2 gap-2.5">
        <Select
          ariaLabel="Financial Year"
          size="md"
          align="left"
          fullWidth
          value={globalFY}
          onChange={setGlobalFY}
          options={fyOptions}
        />
        <Select
          ariaLabel="User Role"
          size="md"
          align="right"
          fullWidth
          value={role}
          onChange={(next) => setRole(next as UserRole)}
          options={roleOptions}
        />
      </div>
    </header>
  );
}
