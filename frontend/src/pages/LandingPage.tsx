import { useEffect, useRef, useState, type ReactNode } from 'react';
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

const SLIDES = [
  {
    src: '/og-image.jpg',
    tag: '3-Source Overview',
    title: 'Unified Tally, Form 26AS & Saarthi 360 Engine',
    caption: 'Live KPI totals, source coverage breakdown, and reconciliation health at a glance.',
  },
  {
    src: '/slide-reconcile.jpg',
    tag: 'Identity Matching',
    title: 'TAN-First Matching & Conflict Protection',
    caption: 'Fuzzy name matches never overwrite a conflicting TAN—anomalies are queued for review.',
  },
  {
    src: '/slide-analytics.jpg',
    tag: 'Compliance & Reporting',
    title: 'Follow-ups, Aging & One-Click CSV Exports',
    caption: 'Track client outreach, resolve discrepancies with audit trails, and export 8 report types.',
  },
];

const FEATURES = [
  {
    icon: GitMerge,
    image: '/cap-matching.jpg',
    title: 'TAN-First Identity Matching',
    desc: 'Matches across Tally, Form 26AS, and Saarthi 360 by exact TAN, standardized name, and fuzzy similarity—never silently overriding a conflicting TAN.',
    accent: COLORS.tally,
    target: 'matching' as PageKey,
  },
  {
    icon: ShieldCheck,
    image: '/cap-coverage.jpg',
    title: '3-Source Coverage Clarity',
    desc: 'See which company-years appear across all 3 sources, pairs (2 of 3), or a single source, with one-click per-source amount popovers.',
    accent: COLORS.match.text,
    target: 'reconciliation' as PageKey,
  },
  {
    icon: PhoneCall,
    image: '/cap-followups.jpg',
    title: 'Structured Client Follow-ups',
    desc: 'Log outreach by email, phone, or WhatsApp, save alternate accounts contacts without overwriting master data, and track overdue items.',
    accent: COLORS.gold,
    target: 'followups' as PageKey,
  },
  {
    icon: FileBarChart,
    image: '/cap-reports.jpg',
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

/** Reveals children with a smooth fade-up when scrolled into view. */
function Reveal({
  children,
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={cn(
        'transition-all duration-500 ease-out',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function LandingPage({
  onEnter,
}: {
  onEnter: (page?: PageKey) => void;
}) {
  const { resolved, toggleTheme } = useTheme();
  const { totals, counts, fys } = RAW.meta;
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      setIdx((i) => (i + 1) % SLIDES.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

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
          className="relative w-full min-h-[540px] sm:min-h-[600px] lg:min-h-[calc(100vh-3.5rem)] overflow-hidden bg-[#0B0F19] flex flex-col justify-between group border-b border-line"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Full-bleed background images */}
          <div className="absolute inset-0">
            {SLIDES.map((s, i) => (
              <img
                key={s.src}
                src={s.src}
                alt={s.title}
                className={cn(
                  'absolute inset-0 w-full h-full object-cover object-center transition-all duration-1000 ease-out',
                  i === idx ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none',
                )}
              />
            ))}
            {/* Directional scrims for crisp readability while keeping imagery vivid */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F19]/92 via-[#0B0F19]/68 to-[#0B0F19]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F19]/90 via-transparent to-[#0B0F19]/30" />
          </div>

          {/* Prev / Next full-bleed carousel controls */}
          <button
            type="button"
            onClick={prev}
            aria-label="Previous slide"
            className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#0B0F19]/60 backdrop-blur-md text-white border border-white/15 flex items-center justify-center opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#0B0F19]/90 transition"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next slide"
            className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-[#0B0F19]/60 backdrop-blur-md text-white border border-white/15 flex items-center justify-center opacity-75 sm:opacity-0 sm:group-hover:opacity-100 hover:bg-[#0B0F19]/90 transition"
          >
            <ChevronRight size={18} />
          </button>

          {/* Hero foreground content */}
          <div className="relative z-10 flex-1 flex items-center">
            <div className="w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-10 sm:py-12">
              <div className="max-w-xl space-y-4 sm:space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-[#0B0F19]/60 backdrop-blur-md text-2xs font-semibold text-slate-200">
                  <span className="relative flex h-2 w-2">
                    <span
                      className="animate-pulse-ring absolute inline-flex h-full w-full rounded-full"
                      style={{ backgroundColor: '#47CD89' }}
                    />
                    <span
                      className="relative inline-flex rounded-full h-2 w-2"
                      style={{ backgroundColor: '#47CD89' }}
                    />
                  </span>
                  Live · {fys[0]} – {fys[fys.length - 1]}
                </div>

                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-display tracking-tight text-white leading-[1.12] drop-shadow-sm">
                  Reconcile Tally, Form 26AS &amp; Saarthi 360{' '}
                  <span className="text-[#E0B25A]">in seconds.</span>
                </h1>

                <p className="text-sm sm:text-base text-slate-200/90 leading-relaxed">
                  {BRAND_NAME} unifies your books, department tax credits, and master directory into
                  one auditable workspace—flagging TAN mismatches, short deductions, and missing
                  credits automatically.
                </p>

                {/* Glassmorphic Live KPI Strip */}
                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <div className="rounded-xl border border-white/15 bg-[#0B0F19]/60 backdrop-blur-md p-3">
                    <div className="text-3xs uppercase font-semibold text-slate-300">Tally TDS</div>
                    <div className="text-sm sm:text-base font-bold font-display tabular-nums text-white mt-0.5 truncate">
                      {fmtINR(totals.tally)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-[#0B0F19]/60 backdrop-blur-md p-3">
                    <div className="text-3xs uppercase font-semibold text-slate-300">Form 26AS</div>
                    <div className="text-sm sm:text-base font-bold font-display tabular-nums text-white mt-0.5 truncate">
                      {fmtINR(totals.as26)}
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/15 bg-[#0B0F19]/60 backdrop-blur-md p-3">
                    <div className="text-3xs uppercase font-semibold text-slate-300">Entities</div>
                    <div className="text-sm sm:text-base font-bold font-display tabular-nums text-white mt-0.5">
                      {counts.entities.toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>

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
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition"
                  >
                    Reconciliation Table
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom bar: active slide caption, dots, and scroll for info */}
          <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 pb-5 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="hidden sm:flex items-center gap-2.5 min-w-0">
              <span className="text-3xs font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#E0B25A]/20 text-[#F2C86B] border border-[#F2C86B]/30 shrink-0">
                {activeSlide.tag}
              </span>
              <span className="text-xs text-slate-200 truncate">{activeSlide.title}</span>
            </div>

            <a
              href="#sources"
              className="inline-flex flex-col items-center gap-0.5 text-2xs font-semibold uppercase tracking-wider text-slate-300 hover:text-[#F2C86B] transition"
            >
              <span>Scroll for info</span>
              <ChevronDown size={16} className="animate-scroll-nudge text-[#E0B25A]" />
            </a>

            <div className="flex items-center gap-2 shrink-0">
              {SLIDES.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Show slide ${i + 1}: ${s.tag}`}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    i === idx ? 'w-7 bg-[#E0B25A]' : 'w-2 bg-white/35 hover:bg-white/65',
                  )}
                />
              ))}
            </div>
          </div>
        </section>

        {/* 3-Source Engine Section */}
        <section id="sources" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <Reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
              <div>
                <div className="text-2xs font-semibold uppercase tracking-wider text-gold">
                  The 3-Source Engine
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-fg">
                  Three independent sources. One reconciled truth.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-fg-2 max-w-md">
                Every company-year is cross-checked across books, government filings, and master
                records before you reach out to a client.
              </p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SOURCES.map((s, i) => {
              const Icon = s.icon;
              return (
                <Reveal key={s.name} delay={i * 90}>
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
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* Capabilities Grid */}
        <section id="features" className="border-t border-line bg-surface">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
            <Reveal>
              <div className="mb-5">
                <div className="text-2xs font-semibold uppercase tracking-wider text-gold">
                  Capabilities
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-display text-fg">
                  Built for accounts teams from import to sign-off
                </h2>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {FEATURES.map((f, i) => {
                const Icon = f.icon;
                return (
                  <Reveal key={f.title} delay={i * 75}>
                    <button
                      type="button"
                      onClick={() => onEnter(f.target)}
                      className="w-full h-full text-left rounded-2xl border border-line bg-app/50 overflow-hidden flex flex-col hover:border-gold/50 hover:shadow-lg transition group"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#0B0F19] border-b border-line">
                        <img
                          src={f.image}
                          alt={f.title}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <div
                          className="absolute top-3 left-3 w-8 h-8 rounded-lg flex items-center justify-center backdrop-blur-md border border-white/15 bg-[#0B0F19]/75 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110"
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
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* Compact CTA Banner */}
        <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <Reveal>
            <div className="rounded-xl border border-line bg-surface p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-fg-2">
                  <CheckCircle2 size={14} style={{ color: COLORS.match.text }} />
                  <span>{counts.rows.toLocaleString('en-IN')} company-year records ready to inspect</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold font-display text-fg">
                  Start reconciling in {BRAND_NAME}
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
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
