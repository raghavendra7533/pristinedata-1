import type { ActionAccount, ICPAccount, OutboundSequence, Persona, SignalEvent, WatchlistAccount } from "./types";
import { TIMELINE_TODAY } from "./mockData";

// All day-delta math below is anchored to TIMELINE_TODAY (the mock dataset's
// reference date), not real wall-clock time — MOCK_SIGNALS/MOCK_WATCHLIST_ACCOUNTS
// dates are only "recent" relative to that reference date, matching the pattern
// mockData.ts already uses for daysAgo().
function refNow(): Date {
  return new Date(TIMELINE_TODAY);
}

function daysSince(iso: string | null): number | null {
  if (!iso) return null;
  return Math.floor((refNow().getTime() - new Date(iso).getTime()) / 86400000);
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function daysAgoPhrase(d: number): string {
  return d === 0 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export type MessageCategory = "signal" | "commitment";

export interface RankedMessage {
  id: string;
  accountId: string;
  accountName: string;
  category: MessageCategory;
  templateKey: string;
  text: string;
  /** Overrides the default `/si/accounts/${accountId}` hero CTA target — used by
   * portfolio-level messages (e.g. ICP-untouched, sequence reply-rate) that aren't
   * tied to a single account. */
  navigateTo?: string;
  /** 0-100, recency/severity based — independent of the existing 1-5 urgency dots. */
  rawScore: number;
  weightedScore: number;
}

// TODO: confirm with Ashok — these are placeholder persona weights. The ranking
// structure (weighted category scores → sorted list) is final; the numbers are not.
export const PERSONA_WEIGHTS: Record<Persona, { commitment: number; signal: number } | null> = {
  named_accounts: { commitment: 0.7, signal: 0.3 },
  high_volume_outbound: { commitment: 0.3, signal: 0.7 },
  // founder_doing_both: no persona weighting — rank the combined pool on rawScore alone.
  founder_doing_both: null,
};

// ─── COMMITMENT / SILENCE rules table ──────────────────────────────────────
// Fires from meeting/notes/commitment state — NOT from signal_type.

interface CommitmentRule {
  key: string;
  matches: (a: ActionAccount) => boolean;
  render: (a: ActionAccount) => string;
  rawScore: (a: ActionAccount) => number;
}

const COMMITMENT_RULES: CommitmentRule[] = [
  {
    key: "missing_notes",
    matches: (a) => a.lastMeetingDate !== null && !a.notesLogged,
    render: (a) => {
      const d = daysSince(a.lastMeetingDate)!;
      return `First meeting with ${a.name} happened ${daysAgoPhrase(d)}. Notes aren't logged yet, ${a.stakeholderName} is waiting on your next move.`;
    },
    rawScore: (a) => Math.min(100, (daysSince(a.lastMeetingDate) ?? 0) * 6),
  },
  {
    key: "stale_follow_up",
    matches: (a) => a.lastTouchDate !== null && (daysSince(a.lastTouchDate) ?? 0) >= 5,
    render: (a) => {
      const d = daysSince(a.lastTouchDate)!;
      return `${d} days since your last meeting with ${a.name}. ${a.stakeholderName} went quiet after ${a.lastKnownEvent ?? "your last conversation"}.`;
    },
    rawScore: (a) => Math.min(100, (daysSince(a.lastTouchDate) ?? 0) * 5),
  },
  {
    key: "overdue_internal_task",
    matches: (a) => !!a.internalTaskName && !!a.internalTaskDueDate && (daysSince(a.internalTaskDueDate) ?? 0) > 0,
    render: (a) => {
      const d = daysSince(a.internalTaskDueDate)!;
      return `${a.name}'s ${a.internalTaskName} was due ${fmtDate(a.internalTaskDueDate!)}, ${d} days ago. It's blocking ${a.blockedProcess ?? "the deal"}.`;
    },
    rawScore: (a) => Math.min(100, 40 + (daysSince(a.internalTaskDueDate) ?? 0) * 8),
  },
  {
    key: "broken_commitment",
    matches: (a) => !!a.committedActionText && !!a.committedActionDueDate && (daysSince(a.committedActionDueDate) ?? 0) > 0,
    render: (a) => {
      const d = daysSince(a.committedActionDueDate)!;
      return `You told ${a.name}'s ${a.stakeholderName} you'd ${a.committedActionText} by ${fmtDate(a.committedActionDueDate!)}. That was ${daysAgoPhrase(d)}.`;
    },
    rawScore: (a) => Math.min(100, 50 + (daysSince(a.committedActionDueDate) ?? 0) * 8),
  },
  {
    key: "stakeholder_engagement_decay",
    matches: (a) =>
      a.lastCallDate !== null &&
      a.lastCallAttendeeCount !== null &&
      a.lastCallActiveStakeholderCount !== null &&
      a.lastCallActiveStakeholderCount < a.lastCallAttendeeCount &&
      (daysSince(a.lastCallDate) ?? 0) <= 30,
    render: (a) => {
      const idle = a.lastCallAttendeeCount! - a.lastCallActiveStakeholderCount!;
      return `${a.lastCallAttendeeCount} stakeholders joined your last call with ${a.name}, but only ${a.lastCallActiveStakeholderCount} has been active since. Might be worth looping the other ${idle} back in.`;
    },
    rawScore: (a) => {
      const idleShare = (a.lastCallAttendeeCount! - a.lastCallActiveStakeholderCount!) / a.lastCallAttendeeCount!;
      return Math.min(100, idleShare * 60 + (daysSince(a.lastCallDate) ?? 0) * 2);
    },
  },
];

export function buildCommitmentMessages(accounts: ActionAccount[]): RankedMessage[] {
  const out: RankedMessage[] = [];
  for (const a of accounts) {
    for (const rule of COMMITMENT_RULES) {
      if (rule.matches(a)) {
        out.push({
          id: `${a.id}-${rule.key}`,
          accountId: a.id,
          accountName: a.name,
          category: "commitment",
          templateKey: rule.key,
          text: rule.render(a),
          rawScore: rule.rawScore(a),
          weightedScore: 0,
        });
      }
    }
  }
  return out;
}

// "Untouched watchlist add" is a commitment/silence template per spec (fires from
// watchlist-add + no-outreach state, not from signal_type) but reads WatchlistAccount data.
const UNTOUCHED_WATCHLIST_MIN_DAYS = 5;

export function buildUntouchedWatchlistMessages(watchlist: WatchlistAccount[]): RankedMessage[] {
  const out: RankedMessage[] = [];
  for (const account of watchlist) {
    if (account.lastOutreachDate !== null) continue;
    const d = daysSince(account.addedAt) ?? 0;
    if (d < UNTOUCHED_WATCHLIST_MIN_DAYS) continue;
    const activeSignalType = account.monitoredSignals[0] ?? "signal activity";
    out.push({
      id: `${account.id}-untouched_watchlist`,
      accountId: account.id,
      accountName: account.accountName,
      category: "commitment",
      templateKey: "untouched_watchlist",
      text: `You added ${account.accountName} to your watchlist ${daysAgoPhrase(d)} and haven't reached out. ${capitalize(SIGNAL_LABELS[activeSignalType] ?? activeSignalType)} is still active.`,
      rawScore: Math.min(100, d * 4),
      weightedScore: 0,
    });
  }
  return out;
}

// "ICP-matched-untouched" — commitment/silence, portfolio-level (SDR/BDR volume tracking:
// new accounts matched this week that nobody has touched yet).
const ICP_MATCH_WINDOW_DAYS = 7;

export function buildIcpUntouchedMessages(icpAccounts: ICPAccount[]): RankedMessage[] {
  const untouched = icpAccounts.filter(
    (a) => !a.touched && (daysSince(a.matchedAt) ?? Infinity) <= ICP_MATCH_WINDOW_DAYS
  );
  if (untouched.length === 0) return [];
  return [
    {
      id: "icp-untouched",
      accountId: "",
      accountName: "your ICP list",
      category: "commitment",
      templateKey: "icp_untouched",
      text: `${untouched.length} new account${untouched.length === 1 ? "" : "s"} matched your ICP this week and none have been touched. First-touch window closes fastest in week one.`,
      navigateTo: "/si/search",
      rawScore: Math.min(100, 30 + untouched.length * 12),
      weightedScore: 0,
    },
  ];
}

// "Low-reply-rate sequences" — commitment/silence, portfolio-level (SDR/BDR volume tracking:
// recent sequences to a segment with zero replies suggest the angle isn't landing).
const SEQUENCE_LOOKBACK_COUNT = 4;
const SEQUENCE_ZERO_REPLY_MIN_COUNT = 3;

export function buildSequenceReplyRateMessages(sequences: OutboundSequence[]): RankedMessage[] {
  const bySegment = new Map<string, OutboundSequence[]>();
  for (const seq of sequences) {
    const list = bySegment.get(seq.segment) ?? [];
    list.push(seq);
    bySegment.set(seq.segment, list);
  }

  const out: RankedMessage[] = [];
  for (const [segment, segSequences] of bySegment) {
    const recent = [...segSequences]
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
      .slice(0, SEQUENCE_LOOKBACK_COUNT);
    const zeroReplyStreak = recent.every((s) => s.replyCount === 0) ? recent.length : 0;
    if (zeroReplyStreak < SEQUENCE_ZERO_REPLY_MIN_COUNT) continue;
    out.push({
      id: `sequences-${segment}`,
      accountId: "",
      accountName: `${segment} sequences`,
      category: "commitment",
      templateKey: "low_reply_rate",
      text: `Your last ${zeroReplyStreak} outbound sequences to ${segment} accounts got zero replies. Might be worth switching the angle before sending more.`,
      navigateTo: "/si/search",
      rawScore: Math.min(100, zeroReplyStreak * 15),
      weightedScore: 0,
    });
  }
  return out;
}

// ─── SIGNAL-TRIGGERED rules table ──────────────────────────────────────────
// Fires when signal_date (SignalEvent.detectedAt) is recent.

export const SIGNAL_LABELS: Record<string, string> = {
  new_funding: "new funding",
  hiring_surge: "a hiring surge",
  intent_surge: "an intent surge",
  tech_change: "a tech stack change",
  leadership_change: "a leadership change",
  expansion: "an expansion signal",
};

const SIGNAL_URGENCY_REASONING: Record<string, string> = {
  new_funding: "Fresh capital usually opens budget conversations within weeks.",
  hiring_surge: "Hiring ramps like this typically precede a tooling refresh.",
  intent_surge: "Buying windows on active intent surges tend to close within 10-14 days.",
  tech_change: "Migrations like this open a short window before the new stack settles.",
  leadership_change: "New leaders typically audit the vendor stack within their first 90 days.",
  expansion: "Expansion phases like this usually come with new budget authority.",
};

// Signals older than this stop being "signal-triggered" for ranking purposes.
const SIGNAL_RECENCY_WINDOW_DAYS = 14;

export function buildSignalMessages(watchlist: WatchlistAccount[], signals: SignalEvent[]): RankedMessage[] {
  const out: RankedMessage[] = [];
  for (const signal of signals) {
    const age = daysSince(signal.detectedAt) ?? 0;
    if (age > SIGNAL_RECENCY_WINDOW_DAYS) continue;
    const account = watchlist.find((w) => w.id === signal.accountId);
    if (!account) continue;
    const description = signal.headline ?? SIGNAL_LABELS[signal.type] ?? signal.summary;
    const reasoning = SIGNAL_URGENCY_REASONING[signal.type] ?? "Worth acting on while it's fresh.";
    out.push({
      id: `${account.id}-signal-${signal.id}`,
      accountId: account.id,
      accountName: account.accountName,
      category: "signal",
      templateKey: signal.type,
      text: `${account.accountName} — ${description}. ${reasoning}`,
      rawScore: Math.max(0, 100 - age * 6),
      weightedScore: 0,
    });
  }
  return out;
}

// ─── Ranking ────────────────────────────────────────────────────────────────

export function rankMessages(messages: RankedMessage[], persona: Persona): RankedMessage[] {
  const weights = PERSONA_WEIGHTS[persona];
  return messages
    .map((m) => ({
      ...m,
      weightedScore: weights
        ? m.rawScore * (m.category === "commitment" ? weights.commitment : weights.signal)
        : m.rawScore,
    }))
    .sort((a, b) => b.weightedScore - a.weightedScore);
}

/** Collapses multiple matching rule messages per account down to the single best one — used for row-level display. */
export function topMessagePerAccount(messages: RankedMessage[]): RankedMessage[] {
  const best = new Map<string, RankedMessage>();
  for (const m of messages) {
    const existing = best.get(m.accountId);
    if (!existing || m.rawScore > existing.rawScore) best.set(m.accountId, m);
  }
  return Array.from(best.values());
}

export interface HeroPick {
  top: RankedMessage | null;
  secondaryNote: string | null;
}

/** Hero banner: single highest-ranked message. For founder_doing_both, optionally
 * names the closest message from the other category as a one-line secondary note. */
// Refresh should feel alive rather than pinned to one account forever. Rather than
// always taking ranked[0], pick randomly among messages within 15% of the top
// weighted score — variety on reload, without breaking the persona-weighted ordering
// (a message far behind the leader is never eligible).
const HERO_CONTENTION_BAND = 0.85;

export function pickHeroMessage(ranked: RankedMessage[], persona: Persona, randomSeed: number = 0): HeroPick {
  if (ranked.length === 0) return { top: null, secondaryNote: null };
  const topScore = ranked[0].weightedScore;
  const contenders = topScore > 0 ? ranked.filter((m) => m.weightedScore >= topScore * HERO_CONTENTION_BAND) : ranked.slice(0, 1);
  const top = contenders[Math.floor(randomSeed * contenders.length)] ?? ranked[0];
  let secondaryNote: string | null = null;

  if (persona === "founder_doing_both") {
    const other = ranked.find((m) => m.category !== top.category);
    if (other) {
      secondaryNote =
        other.category === "signal"
          ? `There's also ${SIGNAL_LABELS[other.templateKey] ?? "a fresh signal"} on ${other.accountName}.`
          : `There's also a follow-up waiting on ${other.accountName}.`;
    }
  }

  return { top, secondaryNote };
}
