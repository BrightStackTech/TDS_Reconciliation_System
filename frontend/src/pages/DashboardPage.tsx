import { useMemo } from 'react';
import { AlertTriangle, Building2, FileText, ShieldCheck } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Company, GoTo } from '@/types';
import { COLORS } from '@/lib/constants';
import { filterByFY } from '@/lib/engine';
import { fmtINR, truncate } from '@/lib/format';
import { ChartCard, MiniStat, SummaryCard } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

const tooltipStyle = {
  contentStyle: {
    backgroundColor: 'var(--color-surface)',
    borderColor: 'var(--color-line)',
    borderRadius: 10,
    fontSize: 12,
    color: 'var(--color-fg)',
  },
  itemStyle: { color: 'var(--color-fg)' },
  labelStyle: { color: 'var(--color-fg-2)', fontWeight: 600 },
};

const formatTooltipINR = (v: number | string | ReadonlyArray<number | string> | undefined) =>
  fmtINR(typeof v === 'number' ? v : Number(v ?? 0));

export function DashboardPage({
  companies,
  globalFY,
  goTo,
}: {
  companies: Company[];
  globalFY: string;
  goTo: GoTo;
}) {
  const filtered = useMemo(() => filterByFY(companies, globalFY), [companies, globalFY]);

  const t = useMemo(() => {
    const o = {
      tally: 0,
      as26: 0,
      saarthi: 0,
      match: 0,
      less: 0,
      excess: 0,
      missing: 0,
      pending: 0,
      resolved: 0,
      c3: 0,
      c2: 0,
      c1: 0,
      c0: 0,
      total: filtered.length,
    };
    filtered.forEach((c) => {
      o.tally += c.tally;
      o.as26 += c.form26as;
      o.saarthi += c.saarthi;
      const s = c.dispStatus;
      if (s === 'MATCH') o.match++;
      else if (s === 'LESS') o.less++;
      else if (s === 'EXCESS') o.excess++;
      else if (s === 'MISSING') o.missing++;
      else if (s === 'PENDING REVIEW') o.pending++;
      else if (s === 'RESOLVED') o.resolved++;

      const g = c.coverageGroup;
      if (g === '3of3') o.c3++;
      else if (g === '2of3') o.c2++;
      else if (g === '1of3') o.c1++;
      else o.c0++;
    });
    return o;
  }, [filtered]);

  const statusData = [
    { name: 'Match', value: t.match, color: COLORS.match.text },
    { name: 'Less', value: t.less, color: COLORS.less.text },
    { name: 'Excess', value: t.excess, color: COLORS.excess.text },
    { name: 'Missing', value: t.missing, color: COLORS.missing.text },
    { name: 'Pending', value: t.pending, color: COLORS.pending.text },
    { name: 'Resolved', value: t.resolved, color: COLORS.resolved.text },
  ].filter((d) => d.value > 0);

  const coverageData = [
    { name: '3 of 3', value: t.c3, color: COLORS.match.text },
    { name: '2 of 3', value: t.c2, color: COLORS.excess.text },
    { name: '1 of 3', value: t.c1, color: COLORS.less.text },
    { name: 'No Match', value: t.c0, color: COLORS.missing.text },
  ].filter((d) => d.value > 0);

  const sourceData = [
    { name: 'Tally', amount: t.tally },
    { name: '26AS', amount: t.as26 },
    { name: 'Saarthi 360', amount: t.saarthi },
  ];

  const topDiff = useMemo(
    () =>
      filtered
        .filter((c) => !c.resolved && (c.finStatus === 'LESS' || c.finStatus === 'EXCESS'))
        .map((c) => ({
          name: truncate(c.name, 22),
          fullName: c.name,
          diff: Math.abs(c.tally - c.form26as),
        }))
        .filter((c) => c.diff > 500)
        .sort((a, b) => b.diff - a.diff)
        .slice(0, 6),
    [filtered],
  );

  const sourceFills = [COLORS.tally, COLORS.as26, COLORS.saarthi];

  return (
    <PageReveal className="space-y-5">
      <RevealItem className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard
          label="Total TDS — Tally"
          value={fmtINR(t.tally)}
          icon={Building2}
          accent={COLORS.tally}
          sub={`${t.total} company-year records · ${globalFY === 'All' ? 'all years' : globalFY}`}
        />
        <SummaryCard
          label="Total TDS — 26AS"
          value={fmtINR(t.as26)}
          icon={FileText}
          accent={COLORS.as26}
          sub="Reported to the department"
        />
        <SummaryCard
          label="Total TDS — Saarthi 360"
          value={fmtINR(t.saarthi)}
          icon={ShieldCheck}
          accent={COLORS.saarthi}
          sub="Master / expected"
        />
        <SummaryCard
          label="Net Tally − 26AS"
          value={fmtINR(t.tally - t.as26)}
          icon={AlertTriangle}
          accent={COLORS.less.text}
          sub="Aggregate gap to investigate"
        />
      </RevealItem>

      <RevealItem>
        <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">Source Coverage</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <MiniStat label="3 of 3 Match" value={t.c3} accent={COLORS.match.text} onClick={() => goTo('reconciliation', { coverage: '3of3' })} />
          <MiniStat label="2 of 3 Match" value={t.c2} accent={COLORS.excess.text} onClick={() => goTo('reconciliation', { coverage: '2of3' })} />
          <MiniStat label="1 of 3 Match" value={t.c1} accent={COLORS.less.text} onClick={() => goTo('reconciliation', { coverage: '1of3' })} />
          <MiniStat label="No Match" value={t.c0} accent={COLORS.missing.text} onClick={() => goTo('reconciliation', { coverage: 'none' })} />
        </div>
      </RevealItem>

      <RevealItem>
        <div className="text-xs font-semibold uppercase tracking-wide mb-2 text-fg-2">
          Financial Reconciliation Status
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <MiniStat label="Match" value={t.match} accent={COLORS.match.text} onClick={() => goTo('reconciliation', { status: 'MATCH' })} />
          <MiniStat label="Less" value={t.less} accent={COLORS.less.text} onClick={() => goTo('reconciliation', { status: 'LESS' })} />
          <MiniStat label="Excess" value={t.excess} accent={COLORS.excess.text} onClick={() => goTo('reconciliation', { status: 'EXCESS' })} />
          <MiniStat label="Missing" value={t.missing} accent={COLORS.missing.text} onClick={() => goTo('reconciliation', { status: 'MISSING' })} />
          <MiniStat label="Pending Review" value={t.pending} accent={COLORS.pending.text} onClick={() => goTo('reconciliation', { status: 'PENDING REVIEW' })} />
          <MiniStat label="Resolved" value={t.resolved} accent={COLORS.resolved.text} onClick={() => goTo('reconciliation', { status: 'RESOLVED' })} />
        </div>
      </RevealItem>

      <RevealItem className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard title="TDS by Source">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sourceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--color-fg-2)' }} axisLine={{ stroke: 'var(--color-line)' }} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-fg-2)' }} axisLine={false} tickLine={false} tickFormatter={(v: number) => `₹${Math.round(v / 100000)}L`} width={55} />
              <Tooltip {...tooltipStyle} cursor={false} formatter={formatTooltipINR} />
              <Bar dataKey="amount" radius={[4, 4, 0, 0]} activeBar={{ fillOpacity: 0.78, style: { filter: 'brightness(1.12)' } }}>
                {sourceData.map((_, i) => (
                  <Cell key={i} fill={sourceFills[i]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Source Coverage Breakdown">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={coverageData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2} stroke="var(--color-surface)" strokeWidth={2}>
                {coverageData.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Pie>
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-fg-2)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Top Companies by TDS Difference">
          {topDiff.length === 0 ? (
            <div className="text-sm py-20 text-center text-fg-3">No material differences for this filter.</div>
          ) : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart
                data={topDiff}
                layout="vertical"
                margin={{ top: 8, right: 20, bottom: 4, left: 8 }}
                barCategoryGap="28%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-line)" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: 'var(--color-fg-2)' }}
                  axisLine={{ stroke: 'var(--color-line)' }}
                  tickLine={false}
                  tickFormatter={(v: number) => `₹${Math.round(v / 1000)}k`}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 11, fill: 'var(--color-fg-2)' }}
                  axisLine={false}
                  tickLine={false}
                  width={165}
                  interval={0}
                />
                <Tooltip
                  {...tooltipStyle}
                  cursor={false}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                  formatter={formatTooltipINR}
                />
                <Bar
                  dataKey="diff"
                  barSize={18}
                  radius={[0, 5, 5, 0]}
                  fill={COLORS.gold}
                  activeBar={{ fillOpacity: 0.78, style: { filter: 'brightness(1.12)' } }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        <ChartCard title="Reconciliation Status Breakdown">
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2} stroke="var(--color-surface)" strokeWidth={2}>
                {statusData.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Pie>
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12, color: 'var(--color-fg-2)' }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </RevealItem>
    </PageReveal>
  );
}
