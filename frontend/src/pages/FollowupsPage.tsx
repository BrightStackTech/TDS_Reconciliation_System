import { useMemo } from 'react';
import type { Company, Followup, Tone } from '@/types';
import { COLORS, TODAY } from '@/lib/constants';
import { daysBetween, fmtDate, fmtINR, priorityOf } from '@/lib/format';
import { PriorityBadge, StatusBadge } from '@/components/ui';
import { PageReveal, RevealItem } from '@/components/Motion';

interface FollowupItem {
  company: Company;
  latest: Followup;
  next: Date;
}

function FollowupCard({
  item,
  onOpen,
  onQuickFollowup,
}: {
  item: FollowupItem;
  onOpen: (id: string) => void;
  onQuickFollowup: (id: string) => void;
}) {
  const { company: c, latest } = item;
  const diff = Math.abs(c.tally - c.form26as);
  return (
    <div className="rounded-lg border border-line bg-surface p-3.5">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpen(c.id)}
          className="font-semibold text-sm text-left text-fg hover:underline truncate"
        >
          {c.name}
        </button>
        <PriorityBadge priority={priorityOf(diff)} />
      </div>
      <div className="text-xs mt-1 text-fg-3">{c.fy}</div>
      <div className="text-xs mt-1 tabular-nums text-fg-2">Difference: {fmtINR(diff)}</div>
      <div className="text-xs mt-2 text-fg-2">
        Last: {fmtDate(latest.contactedDate)} · {latest.personContacted}
        {latest.department ? ` (${latest.department})` : ''} via {latest.method}
      </div>
      {latest.responseDetails && (
        <div className="text-xs mt-1 italic text-fg-3">&ldquo;{latest.responseDetails}&rdquo;</div>
      )}
      <div className="flex items-center justify-between gap-2 mt-3">
        <StatusBadge status={latest.status === 'Resolved' ? 'RESOLVED' : 'PENDING REVIEW'} size="sm" />
        <button
          type="button"
          onClick={() => onQuickFollowup(c.id)}
          className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-line text-fg hover:bg-hover transition"
        >
          Add Update
        </button>
      </div>
    </div>
  );
}

function Column({
  title,
  items,
  tone,
  onOpen,
  onQuickFollowup,
}: {
  title: string;
  items: FollowupItem[];
  tone: Tone;
  onOpen: (id: string) => void;
  onQuickFollowup: (id: string) => void;
}) {
  return (
    <div className="bg-surface rounded-xl border border-line p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-semibold font-display text-fg">{title}</span>
        <span
          className="text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ color: tone.text, backgroundColor: tone.bg }}
        >
          {items.length}
        </span>
      </div>
      <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-0.5">
        {items.length === 0 && <div className="text-xs py-6 text-center text-fg-3">Nothing here.</div>}
        {items.map((item) => (
          <FollowupCard
            key={item.company.id}
            item={item}
            onOpen={onOpen}
            onQuickFollowup={onQuickFollowup}
          />
        ))}
      </div>
    </div>
  );
}

export function FollowupsPage({
  companies,
  onOpen,
  onQuickFollowup,
}: {
  companies: Company[];
  onOpen: (id: string) => void;
  onQuickFollowup: (id: string) => void;
}) {
  const buckets = useMemo(() => {
    const due: FollowupItem[] = [];
    const overdue: FollowupItem[] = [];
    const upcoming: FollowupItem[] = [];
    companies.forEach((c) => {
      if (c.resolved || c.followups.length === 0) return;
      const latest = c.followups[c.followups.length - 1];
      if (!latest.nextFollowupDate) return;
      const next = new Date(latest.nextFollowupDate + 'T00:00:00');
      const d = daysBetween(next, TODAY);
      const item: FollowupItem = { company: c, latest, next };
      if (d === 0) due.push(item);
      else if (d > 0) overdue.push(item);
      else upcoming.push(item);
    });
    overdue.sort((a, b) => daysBetween(a.next, TODAY) - daysBetween(b.next, TODAY));
    upcoming.sort((a, b) => a.next.getTime() - b.next.getTime());
    return { due, overdue, upcoming };
  }, [companies]);

  return (
    <PageReveal className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <RevealItem>
        <Column title="Due Today" items={buckets.due} tone={COLORS.pending} onOpen={onOpen} onQuickFollowup={onQuickFollowup} />
      </RevealItem>
      <RevealItem>
        <Column title="Overdue" items={buckets.overdue} tone={COLORS.less} onOpen={onOpen} onQuickFollowup={onQuickFollowup} />
      </RevealItem>
      <RevealItem>
        <Column title="Upcoming" items={buckets.upcoming} tone={COLORS.match} onOpen={onOpen} onQuickFollowup={onQuickFollowup} />
      </RevealItem>
    </PageReveal>
  );
}
