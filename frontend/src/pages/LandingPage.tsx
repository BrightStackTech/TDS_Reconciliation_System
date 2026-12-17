import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileBarChart,
  FileText,
  GitMerge,
  Moon,
  PhoneCall,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { PageKey } from '@/types';
import { RAW } from '@/data/dataset';
import { COLORS } from '@/lib/constants';
import { cn, fmtINR } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { BRAND_NAME, BRAND_TAGLINE, BrandLogo } from '@/components/BrandLogo';
import { Footer } from '@/components/Footer';
import { FadeUp, TypewriterText } from '@/components/Motion';

const SLIDES = [
  {
    darkSrc: '/og-image.jpg',
    lightSrc: '/hero-overview-light.jpg',
    tag: '3-Source Overview',
    title: 'Unified Tally, Form 26AS & Saarthi 360 Engine',
    caption: 'Live KPI totals, source coverage breakdown, and reconciliation health at a glance.',
  },
  {
    darkSrc: '/slide-reconcile.jpg',
    lightSrc: '/slide-reconcile-light.jpg',
    tag: 'Identity Matching',
    title: 'TAN-First Matching & Conflict Protection',
    caption: 'Fuzzy name matches never overwrite a conflicting TAN—anomalies are queued for review.',
  },
  {
    darkSrc: '/slide-analytics.jpg',
    lightSrc: '/slide-analytics-light.jpg',
    tag: 'Compliance & Reporting',
    title: 'Follow-ups, Aging & One-Click CSV Exports',
    caption: 'Track client outreach, resolve discrepancies with audit trails, and export 8 report types.',
  },
];

const FEATURES = [
  {
    icon: GitMerge,
    darkImage: '/cap-matching.jpg',
    lightImage: '/cap-matching-light.jpg',
    title: 'TAN-First Identity Matching',
    desc: 'Matches across Tally, Form 26AS, and Saarthi 360 by exact TAN, standardized name, and fuzzy similarity—never silently overriding a conflicting TAN.',
    accent: COLORS.tally,
    target: 'matching' as PageKey,
  },
  {
    icon: ShieldCheck,
    darkImage: '/cap-coverage.jpg',
    lightImage: '/cap-coverage-light.jpg',
    title: '3-Source Coverage Clarity',
    desc: 'See which company-years appear across all 3 sources, pairs (2 of 3), or a single source, with one-click per-source amount popovers.',
    accent: COLORS.match.text,
    target: 'reconciliation' as PageKey,
  },
  {
    icon: PhoneCall,
    darkImage: '/cap-followups.jpg',
    lightImage: '/cap-followups-light.jpg',
    title: 'Structured Client Follow-ups',
    desc: 'Log outreach by email, phone, or WhatsApp, save alternate accounts contacts without overwriting master data, and track overdue items.',
    accent: COLORS.gold,
    target: 'followups' as PageKey,
  },
  {
    icon: FileBarChart,
    darkImage: '/cap-reports.jpg',
    lightImage: '/cap-reports-light.jpg',
    title: 'Audit-Ready Reports & CSV Exports',
    desc: 'Export reconciliation summaries, short/less discrepancies, aging buckets, coverage matrices, and resolution trails in one click.',
    accent: COLORS.saarthi,
    target: 'reports' as PageKey,
  },
];

const SOURCES = [
  {
    name: 'Tally Books',
    role: 'Internal Ledger',
    desc: 'TDS deducted & recorded in your books with transaction-date history.',
    stat: `${RAW.meta.counts.tallyTxns.toLocaleString('en-IN')} txns`,
    color: COLORS.tally,
    icon: Building2,
  },
  {
    name: 'Form 26AS',
    role: 'Department Statement',
    desc: 'Official tax credit statement reported to the Income Tax department.',
    stat: `${RAW.meta.counts.as26Txns.toLocaleString('en-IN')} credits`,
    color: COLORS.as26,
    icon: FileText,
  },
  {
    name: 'Saarthi 360',
    role: 'Master Reference',
    desc: 'Standardized names, PAN/GSTIN identifiers, expected TDS, and contacts.',
    stat: `${RAW.meta.counts.saarthi.toLocaleString('en-IN')} masters`,
    color: COLORS.saarthi,
    icon: ShieldCheck,
  },
];

const HERO_SEGMENTS = [
  { text: 'Reconcile ', delay: 0.08 },
  { text: 'Tally, ', delay: 0.28 },
  { text: 'Form 26AS ', delay: 0.5 },
  { text: '& Saarthi 360 ', delay: 0.72 },
] as const;

export function LandingPage({
  onEnter,
}: {
  onEnter: (page?: PageKey) => void;
}) {
  const { resolved, toggleTheme } = useTheme();
  const isDark = resolved === 'dark';
  const { totals, counts, fys } = RAW.meta;
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIdx((i) => (i + 1) % SLIDES.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [idx]);

  const prev = () => setIdx((i) => (i - 1 + SLIDES.length) % SLIDES.length);
  const next = () => setIdx((i) => (i + 1) % SLIDES.length);
  const activeSlide = SLIDES[idx];

  return (
    <div className="min-h-screen bg-app text-fg flex flex-col">
      {/* Compact Sticky Navbar */}
      <header className="sticky top-0 z-40 bg-surface/90 backdrop-blur-md border-b border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 md:h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 md:gap-2.5 min-w-0">
            <BrandLogo size={36} className="w-9 h-9 md:w-8 md:h-8" />
            <div className="min-w-0">
              <div className="text-lg md:text-base font-bold font-display leading-tight text-fg truncate">
                {BRAND_NAME}
              </div>
              <div className="text-xs md:text-3xs text-fg-3 truncate">{BRAND_TAGLINE}</div>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-fg-2">
            <a href="#sources" className="hover:text-fg transition">
              3-Source Engine
            </a>
            <a href="#features" className="hover:text-fg transition">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-fg transition">
              Get Started
            </a>
          </nav>

          <div className="flex items-center gap-2.5 md:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2.5 md:p-2 rounded-lg border border-line bg-surface text-fg hover:bg-hover transition"
              title={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {resolved === 'dark' ? (
                <Sun size={18} className="md:w-[15px] md:h-[15px] text-gold" />
              ) : (
                <Moon size={18} className="md:w-[15px] md:h-[15px] text-fg-2" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onEnter('dashboard')}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 md:px-3.5 md:py-1.5 rounded-lg text-sm font-semibold bg-gold-solid text-white hover:opacity-90 transition shadow-sm"
            >
              Dashboard
              <ArrowRight size={15} className="md:w-[14px] md:h-[14px]" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Full-Bleed Edge-to-Edge Hero Carousel */}
        <section
          className={cn(
            'relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[calc(100vh-3.5rem)] overflow-hidden flex flex-col justify-between group border-b border-line',
            isDark ? 'bg-[#0B0F19]' : 'bg-[#F4F5F8]',
          )}
        >
          {/* Full-bleed background images */}
          <div className="absolute inset-0">
            {SLIDES.map((s, i) => (
              <img
                key={s.tag}
                src={isDark ? s.darkSrc : s.lightSrc}
                alt={s.title}
                className={cn(
                  'absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-out',
                  i === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none',
                )}
              />
            ))}
            {/* Theme-matched directional scrims for crisp readability */}
            {isDark ? (
              <>
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19]/92 via-[#0B0F19]/68 to-[#0B0F19]/25" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/90 via-transparent to-[#0B0F19]/30" />
              </>
            ) : (
              <>
                <div className="absolute inset-0 bg-gradient-to-r from-[#F8FAFC]/95 via-[#F8FAFC]/76 to-[#F8FAFC]/15" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#F8FAFC]/92 via-transparent to-[#F8FAFC]/30" />
              </>
            )}
          </div>

          {/* Prev / Next full-bleed carousel controls */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className={cn(
              'absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition',
              isDark
                ? 'bg-[#0B0F19]/60 text-white border-white/15 hover:bg-[#0B0F19]/90'
                : 'bg-white/80 text-fg border-line hover:bg-white shadow-sm',
            )}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className={cn(
              'absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full backdrop-blur-md border flex items-center justify-center opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition',
              isDark
                ? 'bg-[#0B0F19]/60 text-white border-white/15 hover:bg-[#0B0F19]/90'
                : 'bg-white/80 text-fg border-line hover:bg-white shadow-sm',
            )}
          >
            <ChevronRight size={18} />
          </button>

          {/* Hero foreground content */}
          <div className="relative z-10 flex-1 flex items-center">
            <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-12">
              <div className="max-w-xl space-y-4 sm:space-y-5">
                <FadeUp delay={0} y={16}>
                  <div
                    className={cn(
                      'inline-flex items-center gap-2 px-3 py-1 rounded-full border backdrop-blur-md text-2xs font-semibold',
                      isDark
                        ? 'border-white/15 bg-[#0B0F19]/60 text-slate-200'
                        : 'border-line bg-white/85 text-fg-2 shadow-xs',
                    )}
                  >
                    <span className="relative flex h-2 w-2">
                      <span
                        className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full"
                        style={{ backgroundColor: COLORS.match.text }}
                      />
                      <span
                        className="relative inline-flex rounded-full h-2 w-2"
                        style={{ backgroundColor: COLORS.match.text }}
                      />
                    </span>
                    Live · {fys[0]} – {fys[fys.length - 1]}
                  </div>
                </FadeUp>

                <h1
                  className={cn(
                    'text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight leading-[1.14]',
                    isDark ? 'text-white drop-shadow-sm' : 'text-fg',
                  )}
                >
                  {HERO_SEGMENTS.map((seg) => (
                    <motion.span
                      key={seg.text}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.42, delay: seg.delay, ease: [0.22, 1, 0.36, 1] }}
                      className="inline-block whitespace-pre"
                    >
                      {seg.text}
                    </motion.span>
                  ))}
                  <TypewriterText
                    text="in seconds."
                    startDelay={1150}
                    speed={65}
                    className="text-gold inline-block"
                    cursorClassName="bg-gold"
                  />
                </h1>

                <FadeUp delay={0.35} y={18}>
                  <p
                    className={cn(
                      'text-sm sm:text-base leading-relaxed',
                      isDark ? 'text-slate-200/90' : 'text-fg-2',
                    )}
                  >
                    {BRAND_NAME} unifies your books, department tax credits, and master directory into
                    one auditable workspace—flagging TAN mismatches, short deductions, and missing
                    credits automatically.
                  </p>
                </FadeUp>

                {/* Glassmorphic Live KPI Strip */}
                <FadeUp delay={0.48} y={20}>
                  <div className="grid grid-cols-3 gap-2.5 pt-1">
                    {[
                      { label: 'Tally TDS', val: fmtINR(totals.tally) },
                      { label: 'Form 26AS', val: fmtINR(totals.as26) },
                      { label: 'Entities', val: counts.entities.toLocaleString('en-IN') },
                    ].map((kpi) => (
                      <div
                        key={kpi.label}
                        className={cn(
                          'rounded-xl border backdrop-blur-md p-3',
                          isDark
                            ? 'border-white/15 bg-[#0B0F19]/60'
                            : 'border-line bg-white/85 shadow-xs',
                        )}
                      >
                        <div
                          className={cn(
                            'text-3xs uppercase font-semibold',
                            isDark ? 'text-slate-300' : 'text-fg-3',
                          )}
                        >
                          {kpi.label}
                        </div>
                        <div
                          className={cn(
                            'text-sm sm:text-base font-bold font-display tabular-nums mt-0.5 truncate',
                            isDark ? 'text-white' : 'text-fg',
                          )}
                        >
                          {kpi.val}
                        </div>
                      </div>
                    ))}
                  </div>
                </FadeUp>

                <FadeUp delay={0.6} y={20}>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onEnter('dashboard')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold bg-gold-solid text-white hover:opacity-90 transition shadow-lg"
                    >
                      <Sparkles size={15} />
                      Launch Dashboard
                      <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnter('reconciliation')}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold border backdrop-blur-md transition',
                        isDark
                          ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                          : 'border-line bg-white/85 text-fg hover:bg-white shadow-xs',
                      )}
                    >
                      Reconciliation Table
                    </button>
                  </div>
                </FadeUp>
              </div>
            </div>
          </div>

          {/* Bottom bar: active slide caption, dots, and scroll for info */}
          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-5 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <span
                className={cn(
                  'text-3xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0',
                  isDark
                    ? 'bg-[#E0B25A]/20 text-[#F2C86B] border-[#F2C86B]/30'
                    : 'bg-gold-soft/70 text-gold border-gold/30',
                )}
              >
                {activeSlide.tag}
              </span>
              <span
                className={cn(
                  'text-xs truncate',
                  isDark ? 'text-slate-200' : 'text-fg-2 font-medium',
                )}
              >
                {activeSlide.title}
              </span>
            </div>

            <a
              href="#sources"
              className={cn(
                'inline-flex flex-col items-center gap-0.5 text-2xs font-semibold uppercase tracking-wider transition',
                isDark
                  ? 'text-slate-300 hover:text-[#F2C86B]'
                  : 'text-fg-2 hover:text-gold',
              )}
            >
              <span>Scroll for info</span>
              <ChevronDown size={16} className="animate-scroll-nudge text-gold" />
            </a>

            <div className="flex items-center gap-2 shrink-0">
              {SLIDES.map((s, i) => (
                <button
                  key={s.tag}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Show slide ${i + 1}: ${s.tag}`}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    i === idx
                      ? 'w-7 bg-gold'
                      : isDark
                        ? 'w-2 bg-white/35 hover:bg-white/65'
                        : 'w-2 bg-fg/25 hover:bg-fg/50',
                  )}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 3-Source Engine Section */}
        <section id="sources" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <FadeUp inView>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
              <div>
                <div className="text-2xs font-semibold uppercase tracking-wider text-gold">
                  The 3-Source Engine
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-fg min-h-[1.75rem]">
                  <TypewriterText
                    text="Three independent sources. One reconciled truth."
                    triggerOnView
                    speed={36}
                    hideCursorWhenDone
                  />
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-fg-2 max-w-md">
                Every company-year is cross-checked across books, government filings, and master
                records before you reach out to a client.
              </p>
            </div>
          </FadeUp>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SOURCES.map((s, i) => {
              const Icon = s.icon;
              return (
                <FadeUp key={s.name} inView delay={i * 0.1}>
                  <div className="h-full rounded-xl border border-line bg-surface p-4 flex flex-col gap-2.5 hover:border-gold/50 hover:shadow-md transition group">
                    <div className="flex items-center justify-between">
                      <div
                        className={cn(
                          'w-9 h-9 rounded-lg flex items-center justify-center transition-transform group-hover:scale-110',
                          i % 2 === 0 ? 'animate-float' : 'animate-float-delayed',
                        )}
                        style={{ backgroundColor: `color-mix(in srgb, ${s.color} 15%, transparent)` }}
                      >
                        <Icon size={18} style={{ color: s.color }} />
                      </div>
                      <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-surface-2 text-fg-2 tabular-nums">
                        {s.stat}
                      </span>
                    </div>
                    <div>
                      <div className="text-sm font-bold font-display text-fg">{s.name}</div>
                      <div className="text-3xs font-semibold uppercase tracking-wide text-fg-3">
                        {s.role}
                      </div>
                    </div>
                    <p className="text-xs text-fg-2 leading-relaxed">{s.desc}</p>
                  </div>
                </FadeUp>
              );
            })}
          </div>
        </section>

        {/* Capabilities Grid */}
        <section id="features" className="border-t border-line bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
            <FadeUp inView>
              <div className="mb-5">
                <div className="text-2xs font-semibold uppercase tracking-wider text-gold">
                  Capabilities
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-fg min-h-[1.75rem]">
                  <TypewriterText
                    text="Built for accounts teams from import to sign-off"
                    triggerOnView
                    speed={36}
                    hideCursorWhenDone
                  />
                </h2>
              </div>
            </FadeUp>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {FEATURES.map((f, i) => {
                const Icon = f.icon;
                return (
                  <FadeUp key={f.title} inView delay={i * 0.08}>
                    <button
                      type="button"
                      onClick={() => onEnter(f.target)}
                      className="w-full h-full text-left rounded-2xl border border-line bg-app/50 overflow-hidden flex flex-col hover:border-gold/50 hover:shadow-lg transition group"
                    >
                      <div
                        className={cn(
                          'relative aspect-[16/9] w-full overflow-hidden border-b border-line',
                          isDark ? 'bg-[#0B0F19]' : 'bg-surface-2',
                        )}
                      >
                        <img
                          src={isDark ? f.darkImage : f.lightImage}
                          alt={f.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div
                          className={cn(
                            'absolute top-3 left-3 w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-md border transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110',
                            isDark
                              ? 'border-white/15 bg-[#0B0F19]/75'
                              : 'border-line bg-white/90 shadow-xs',
                          )}
                        >
                          <Icon size={16} style={{ color: f.accent }} />
                        </div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-bold font-display text-fg">
                            {f.title}
                          </h3>
                          <ArrowRight
                            size={15}
                            className="text-fg-3 group-hover:text-gold group-hover:translate-x-0.5 transition shrink-0"
                          />
                        </div>
                        <p className="text-xs text-fg-2 leading-relaxed">{f.desc}</p>
                      </div>
                    </button>
                  </FadeUp>
                );
              })}
            </div>
          </div>
        </section>

        {/* Compact CTA Banner */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <FadeUp inView>
            <div className="rounded-xl border border-line bg-surface p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-fg-2">
                  <CheckCircle2 size={14} style={{ color: COLORS.match.text }} />
                  <span>{counts.rows.toLocaleString('en-IN')} company-year records ready to inspect</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-display text-fg min-h-[1.75rem]">
                  <TypewriterText
                    text={`Start reconciling in ${BRAND_NAME}`}
                    triggerOnView
                    speed={40}
                    hideCursorWhenDone
                  />
                </h2>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onEnter('import')}
                  className="px-4 py-2 rounded-lg border border-line bg-surface text-xs sm:text-sm font-semibold text-fg hover:bg-hover transition"
                >
                  Import CSV
                </button>
                <button
                  type="button"
                  onClick={() => onEnter('dashboard')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-solid text-white text-xs sm:text-sm font-semibold hover:opacity-90 transition shadow-sm"
                >
                  Open /dashboard
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          </FadeUp>
        </section>
      </main>

      <Footer />
    </div>
  );
}
