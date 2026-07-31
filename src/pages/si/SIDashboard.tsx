import { useMemo, useState, Fragment } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { useUserProfileStore } from "@/lib/si/userProfileStore";
import { MOCK_SIGNALS, MOCK_WATCHLIST_ACCOUNTS, MOCK_ICP_RESULTS, MOCK_OUTBOUND_SEQUENCES, TIMELINE_TODAY } from "@/lib/si/mockData";
import type { ActionAccount, Persona } from "@/lib/si/types";
import {
  buildCommitmentMessages,
  buildIcpUntouchedMessages,
  buildSequenceReplyRateMessages,
  buildSignalMessages,
  buildUntouchedWatchlistMessages,
  pickHeroMessage,
  rankMessages,
  topMessagePerAccount,
} from "@/lib/si/messageEngine";

// ─── Mock data ──────────────────────────────────────────────────────────────

// Anchored to the mock dataset's reference date (TIMELINE_TODAY), matching the
// daysAgo() pattern used in mockData.ts — keeps day-delta math correct regardless
// of real wall-clock drift.
function refDaysAgo(n: number): string {
  const d = new Date(TIMELINE_TODAY);
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

const STAT_GROUPS = [
  {
    label: "ACTIVE DEALS",
    stats: [
      { label: "ACCOUNTS AT RISK", value: 3,  sub: "Longest: Outreach (22d)", subColor: "#F59E0B", icon: "solar:danger-triangle-bold",         iconColor: "#EF4444" },
      { label: "ACTIONS NEEDED",   value: 5,  sub: "2 overdue",               subColor: "#EF4444", icon: "solar:checklist-minimalistic-bold",   iconColor: "#F59E0B" },
    ],
  },
  {
    label: "PROSPECTING",
    stats: [
      { label: "NEW SIGNALS", value: 17, sub: "3 high priority",  subColor: "#10B981", icon: "solar:pulse-2-bold",   iconColor: "#6366F1" },
      { label: "WATCHLIST",   value: 12, sub: "4 active signals", subColor: "#6366F1", icon: "solar:bookmark-bold", iconColor: "#8B5CF6" },
    ],
  },
];

const ACTION_TAG_META: Record<ActionAccount["tag"], { color: string; bg: string; border: string; cta: string; ctaColor: string; ctaBg: string; ctaBorder: string }> = {
  "MISSING NOTES":     { color: "#4B5563", bg: "#F3F4F6",            border: "rgba(75,85,99,0.18)",  cta: "Add notes →",       ctaColor: "#4B5563", ctaBg: "#F3F4F6",            ctaBorder: "rgba(75,85,99,0.18)"  },
  "STALE FOLLOW-UP":   { color: "#D97706", bg: "rgba(217,119,6,0.1)", border: "rgba(217,119,6,0.2)",  cta: "Schedule meeting →", ctaColor: "#D97706", ctaBg: "rgba(217,119,6,0.08)", ctaBorder: "rgba(217,119,6,0.2)"  },
  "MAP ITEM OVERDUE":  { color: "#EF4444", bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.2)",  cta: "View account →",    ctaColor: "#EF4444", ctaBg: "rgba(239,68,68,0.08)", ctaBorder: "rgba(239,68,68,0.2)"  },
  "BROKEN COMMITMENT": { color: "#DB2777", bg: "rgba(219,39,119,0.1)", border: "rgba(219,39,119,0.2)", cta: "Follow up →",      ctaColor: "#DB2777", ctaBg: "rgba(219,39,119,0.08)", ctaBorder: "rgba(219,39,119,0.2)" },
};

const ACTIONS_NEEDED_ACCOUNTS: ActionAccount[] = [
  {
    id: "acc-outreach", name: "Outreach", domain: "outreach.io", tag: "MISSING NOTES",
    stakeholderName: "Mark Kosoglow",
    lastMeetingDate: refDaysAgo(16), notesLogged: false,
    lastTouchDate: refDaysAgo(16), lastKnownEvent: null,
    committedActionText: null, committedActionDueDate: null,
    internalTaskName: null, internalTaskDueDate: null, internalTaskOwner: null, blockedProcess: null,
    lastCallDate: null, lastCallAttendeeCount: null, lastCallActiveStakeholderCount: null,
    urgency: 3,
  },
  {
    id: "acc-salesloft", name: "Salesloft", domain: "salesloft.com", tag: "STALE FOLLOW-UP",
    stakeholderName: "Sarah Kim",
    lastMeetingDate: refDaysAgo(9), notesLogged: true,
    lastTouchDate: refDaysAgo(9), lastKnownEvent: "your last call",
    committedActionText: null, committedActionDueDate: null,
    internalTaskName: null, internalTaskDueDate: null, internalTaskOwner: null, blockedProcess: null,
    lastCallDate: null, lastCallAttendeeCount: null, lastCallActiveStakeholderCount: null,
    urgency: 4,
  },
  {
    id: "acc-6sense", name: "6sense", domain: "6sense.com", tag: "MAP ITEM OVERDUE",
    stakeholderName: "Latane Conant",
    lastMeetingDate: refDaysAgo(12), notesLogged: true,
    lastTouchDate: refDaysAgo(12), lastKnownEvent: "the security review kickoff",
    committedActionText: null, committedActionDueDate: null,
    internalTaskName: "Security review", internalTaskDueDate: refDaysAgo(5), internalTaskOwner: "You", blockedProcess: "the mutual action plan",
    lastCallDate: refDaysAgo(12), lastCallAttendeeCount: 3, lastCallActiveStakeholderCount: 1,
    urgency: 5,
  },
  {
    id: "acc-qualified", name: "Qualified", domain: "qualified.com", tag: "BROKEN COMMITMENT",
    stakeholderName: "Anika Sharma",
    lastMeetingDate: refDaysAgo(7), notesLogged: true,
    lastTouchDate: refDaysAgo(2), lastKnownEvent: "your last call",
    committedActionText: "send the legal redlines", committedActionDueDate: refDaysAgo(2),
    internalTaskName: null, internalTaskDueDate: null, internalTaskOwner: null, blockedProcess: null,
    lastCallDate: null, lastCallAttendeeCount: null, lastCallActiveStakeholderCount: null,
    urgency: 4,
  },
];

const SIGNAL_META: Record<string, { label: string; color: string; bg: string }> = {
  new_funding:       { label: "NEW FUNDING",   color: "var(--si-signal-funding)",    bg: "rgba(217,119,6,0.1)"   },
  intent_surge:      { label: "INTENT SURGE",  color: "var(--si-signal-intent)",     bg: "rgba(124,58,237,0.1)"  },
  hiring_surge:      { label: "HIRING SURGE",  color: "var(--si-signal-hiring)",     bg: "rgba(37,99,235,0.1)"   },
  tech_change:       { label: "TECH CHANGE",   color: "var(--si-signal-tech)",       bg: "rgba(5,150,105,0.1)"   },
  leadership_change: { label: "LEADERSHIP",    color: "var(--si-signal-leadership)", bg: "rgba(219,39,119,0.1)"  },
  expansion:         { label: "EXPANSION",     color: "var(--si-signal-expansion)",  bg: "rgba(234,88,12,0.1)"   },
};

function urgencyFromId(id: string): number {
  const n = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (n % 3) + 3;
}

/** Bolds the first occurrence of the account name within a hero message so the
 * prospect stands out from the surrounding sentence. */
function renderHeroText(text: string, accountName: string) {
  const idx = text.indexOf(accountName);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <span style={{ color: "#A5B4FC", fontWeight: 800 }}>{accountName}</span>
      {text.slice(idx + accountName.length)}
    </>
  );
}

function daysAgoLabel(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return d === 0 ? "Today" : d === 1 ? "1d ago" : `${d}d ago`;
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function UrgencyDots({ level }: { level: number }) {
  return (
    <div className="flex items-center gap-[3px]">
      {[1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            width: 7, height: 7,
            borderRadius: "50%",
            backgroundColor: i <= level ? "var(--si-signal-funding)" : "var(--si-card-border)",
          }}
        />
      ))}
    </div>
  );
}

function AccountInitialBadge({ name, domain, size = 32 }: { name: string; domain?: string; size?: number }) {
  const colors = ["#6366F1", "#7C3AED", "#2563EB", "#059669", "#D97706", "#DB2777"];
  const idx = name.charCodeAt(0) % colors.length;
  const [imgFailed, setImgFailed] = useState(false);

  if (domain && !imgFailed) {
    return (
      <div style={{ width: size, height: size, borderRadius: "50%", overflow: "hidden", flexShrink: 0, border: "1px solid #E5E7EB", backgroundColor: "#fff", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <img
          src={`https://www.google.com/s2/favicons?sz=64&domain=${domain}`}
          alt={name}
          style={{ width: size * 0.6, height: size * 0.6, objectFit: "contain" }}
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        width: size, height: size,
        borderRadius: "50%",
        backgroundColor: colors[idx],
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        fontWeight: 700,
        fontSize: size * 0.4,
        color: "#fff",
        flexShrink: 0,
        letterSpacing: "-0.01em",
      }}
    >
      {name.slice(0, 1).toUpperCase()}
    </div>
  );
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

const PERSONA_OPTIONS: { value: Persona; label: string }[] = [
  { value: "named_accounts", label: "AE" },
  { value: "high_volume_outbound", label: "SDR/BDR" },
  { value: "founder_doing_both", label: "Founder" },
];

export default function SIDashboard() {
  const navigate = useNavigate();
  const { watchedAccounts, profile, setProfile } = useUserProfileStore();
  const [icpBannerDismissed, setIcpBannerDismissed] = useState(
    () => localStorage.getItem("si-icp-banner-dismissed") === "true"
  );

  const handleDismissIcpBanner = () => {
    localStorage.setItem("si-icp-banner-dismissed", "true");
    setIcpBannerDismissed(true);
  };
  // persona is not yet captured by onboarding (out of scope for this task) —
  // defaults to founder_doing_both, the safe "no persona weighting" behavior.
  // The switcher below is a stand-in for that onboarding step so persona
  // weighting is actually visible/testable until that wiring exists.
  const persona = profile?.persona ?? "founder_doing_both";
  // New random tiebreak each mount (i.e. each page load/refresh) — lets the hero
  // vary across near-tied top candidates instead of pinning to one forever.
  const [heroRandomSeed] = useState(() => Math.random());

  const commitmentMessages = useMemo(
    () => [
      ...buildCommitmentMessages(ACTIONS_NEEDED_ACCOUNTS),
      ...buildUntouchedWatchlistMessages(MOCK_WATCHLIST_ACCOUNTS),
      ...buildIcpUntouchedMessages(MOCK_ICP_RESULTS),
      ...buildSequenceReplyRateMessages(MOCK_OUTBOUND_SEQUENCES),
    ],
    []
  );
  const signalMessages = useMemo(
    () => buildSignalMessages(MOCK_WATCHLIST_ACCOUNTS, MOCK_SIGNALS),
    []
  );
  const rankedMessages = useMemo(
    () => rankMessages([...commitmentMessages, ...signalMessages], persona),
    [commitmentMessages, signalMessages, persona]
  );
  const { top: heroMessage, secondaryNote: heroSecondaryNote } = useMemo(
    () => pickHeroMessage(rankedMessages, persona, heroRandomSeed),
    [rankedMessages, persona, heroRandomSeed]
  );

  // Row-level: Actions Needed uses one commitment/silence message per account (best match).
  const actionRowMessages = useMemo(() => {
    const top = topMessagePerAccount(buildCommitmentMessages(ACTIONS_NEEDED_ACCOUNTS));
    return new Map(top.map((m) => [m.accountId, m]));
  }, []);
  // Row-level: Watchlist Signals uses the signal-triggered text for each rendered signal.
  const signalRowMessages = useMemo(
    () => new Map(signalMessages.map((m) => [m.id, m])),
    [signalMessages]
  );

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  const sortedSignals = [...MOCK_SIGNALS].sort(
    (a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime()
  );

  const watchlistCount = watchedAccounts.length || 12;
  const actionsOverdueCount = ACTIONS_NEEDED_ACCOUNTS.filter((a) => a.tag === "MAP ITEM OVERDUE").length;

  const cardStyle: React.CSSProperties = {
    backgroundColor: "var(--si-card-bg)",
    border: "1px solid var(--si-card-border)",
    borderRadius: 12,
  };

  const labelStyle: React.CSSProperties = {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "var(--si-text-muted)",
  };

  const displayFont: React.CSSProperties = {
    fontFamily: "'Plus Jakarta Sans', sans-serif",
  };

  return (
    <div style={{ backgroundColor: "var(--si-bg)", minHeight: "100%" }}>

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <div
        className="sticky top-0 z-10 flex items-center justify-between px-6"
        style={{ backgroundColor: "var(--si-card-bg)", borderBottom: "1px solid var(--si-card-border)", height: 57 }}
      >
        <div>
          <p style={{ ...displayFont, fontSize: 15, fontWeight: 700, color: "var(--si-text-primary)" }}>
            My Dashboard
          </p>
          <p style={{ fontSize: 11, color: "var(--si-text-muted)", marginTop: 1 }}>{today}</p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Stand-in for the persona step onboarding doesn't capture yet — lets
              persona-weighted ranking be seen/tested until that wiring exists. */}
          <div
            style={{
              display: "flex", alignItems: "center", gap: 2,
              padding: 2, borderRadius: 8,
              border: "1px solid var(--si-card-border)",
              backgroundColor: "var(--si-bg)",
            }}
          >
            {PERSONA_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setProfile({ persona: opt.value })}
                style={{
                  ...displayFont,
                  fontSize: 11, fontWeight: 700,
                  padding: "5px 10px", borderRadius: 6,
                  border: "none", cursor: "pointer",
                  backgroundColor: persona === opt.value ? "var(--si-primary)" : "transparent",
                  color: persona === opt.value ? "#fff" : "var(--si-text-muted)",
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => navigate("/si/watchlist")}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              fontSize: 12, fontWeight: 600,
              padding: "6px 12px", borderRadius: 8,
              border: "1px solid var(--si-card-border)",
              color: "var(--si-text-secondary)",
              backgroundColor: "var(--si-card-bg)",
              cursor: "pointer",
            }}
          >
            <Icon icon="solar:bookmark-linear" width={13} />
            Watchlist
            <span
              style={{
                fontSize: 10, fontWeight: 700,
                padding: "1px 6px", borderRadius: 20,
                backgroundColor: "var(--si-primary)", color: "#fff",
              }}
            >
              {watchlistCount}
            </span>
          </button>

          <button
            onClick={() => navigate("/si/search")}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              fontSize: 12, color: "var(--si-text-muted)",
              padding: "6px 14px", borderRadius: 8, width: 240,
              border: "1px solid var(--si-card-border)",
              backgroundColor: "var(--si-card-bg)", cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            <Icon icon="solar:magnifer-linear" width={13} />
            Search accounts, contacts...
          </button>

          <button style={{ position: "relative", padding: 6, color: "var(--si-text-muted)", background: "none", border: "none", cursor: "pointer" }}>
            <Icon icon="solar:bell-linear" width={18} />
            <span style={{ position: "absolute", top: 5, right: 5, width: 7, height: 7, borderRadius: "50%", backgroundColor: "var(--si-primary)" }} />
          </button>

          <button
            onClick={() => navigate("/si/icp")}
            style={{
              display: "flex", alignItems: "center", gap: 6,
              fontSize: 12, fontWeight: 600,
              padding: "6px 14px", borderRadius: 8,
              backgroundColor: "var(--si-primary)", color: "#fff", border: "none", cursor: "pointer",
            }}
          >
            <Icon icon="solar:add-circle-linear" width={13} />
            Add Account
          </button>
        </div>
      </div>

      {/* ── Body ────────────────────────────────────────────────────────── */}
      <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: 16 }}>

        {/* ── HERO BANNER: full width, CTA on the right ────────────────── */}
        <div
          style={{
            width: "100%",
            borderRadius: 14,
            padding: "24px 28px",
            background: "var(--si-hero-gradient)",
            border: "1px solid rgba(239,138,70,0.3)",
            boxShadow: "0 0 40px rgba(239,138,70,0.1), inset 0 1px 0 rgba(255,255,255,0.04)",
            position: "relative",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 24,
            boxSizing: "border-box",
          }}
        >
          <div style={{
            position: "absolute", top: 0, right: 0, bottom: 0,
            width: 220, borderRadius: "0 14px 14px 0",
            background: "radial-gradient(ellipse at top right, rgba(194,80,166,0.22) 0%, rgba(143,78,223,0.14) 40%, transparent 65%)",
            pointerEvents: "none", zIndex: 0,
          }} />

          <div style={{ position: "relative", zIndex: 1, minWidth: 0 }}>
            <span
              style={{
                ...displayFont,
                display: "inline-block",
                fontSize: 9, fontWeight: 800, letterSpacing: "0.08em",
                padding: "3px 8px", borderRadius: 5, marginBottom: 8,
                backgroundColor: heroMessage?.category === "signal" ? "rgba(239,138,70,0.2)" : "rgba(239,68,68,0.18)",
                color: heroMessage?.category === "signal" ? "#F5A467" : "#FCA5A5",
              }}
            >
              {heroMessage ? (heroMessage.category === "signal" ? "FRESH SIGNAL" : "NEEDS ACTION") : "ALL CAUGHT UP"}
            </span>
            <p
              style={{
                ...displayFont,
                fontSize: 20,
                fontWeight: 700,
                color: "#fff",
                lineHeight: 1.45,
                letterSpacing: "-0.01em",
              }}
            >
              {heroMessage
                ? renderHeroText(heroMessage.text, heroMessage.accountName)
                : "No urgent signals or overdue commitments right now — nice work staying on top of things."}
            </p>
            {heroSecondaryNote && (
              <p style={{ fontSize: 12, color: "#8892B0", marginTop: 8, lineHeight: 1.55 }}>
                {heroSecondaryNote}
              </p>
            )}
          </div>

          <button
            onClick={() => heroMessage && navigate(heroMessage.navigateTo ?? `/si/accounts/${heroMessage.accountId}`)}
            disabled={!heroMessage}
            style={{
              position: "relative",
              zIndex: 1,
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 999,
              background: "#111827",
              color: "#fff",
              fontSize: 12,
              fontWeight: 700,
              border: "1px solid rgba(255,255,255,0.14)",
              cursor: "pointer",
              letterSpacing: "0.01em",
              whiteSpace: "nowrap",
            }}
          >
            {heroMessage?.navigateTo ? "View accounts" : "View Opp Playbook"}
            <Icon icon="solar:arrow-right-linear" width={13} />
          </button>
        </div>

        {/* ── THIN METRICS BAR: two labeled groups ─────────────────────── */}
        <div
          style={{
            display: "flex", alignItems: "center", gap: 0,
            backgroundColor: "var(--si-card-bg)",
            border: "1px solid var(--si-card-border)",
            borderRadius: 8,
            padding: "0 16px",
            height: 40,
          }}
        >
          {STAT_GROUPS.map((group, gi) => (
            <Fragment key={group.label}>
              {gi > 0 && (
                <div style={{ width: 1, height: 22, backgroundColor: "var(--si-card-border)", flexShrink: 0, margin: "0 20px" }} />
              )}
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span
                  style={{
                    fontSize: 9, fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    color: "var(--si-text-muted)",
                  }}
                >
                  {group.label}
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
                  {group.stats.map((s, i) => (
                    <Fragment key={s.label}>
                      {i > 0 && (
                        <div style={{ width: 1, height: 16, backgroundColor: "var(--si-card-border)", flexShrink: 0 }} />
                      )}
                      <div
                        style={{
                          display: "flex", alignItems: "center", gap: 6,
                          padding: i === 0 ? "0 16px 0 0" : "0 16px",
                        }}
                      >
                        <span
                          style={{
                            fontSize: 9,
                            textTransform: "uppercase",
                            letterSpacing: "0.07em",
                            color: "var(--si-text-muted)",
                          }}
                        >
                          {s.label}
                        </span>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "var(--si-text-primary)" }}>
                          {s.value}
                        </span>
                        <span style={{ fontSize: 10, color: s.subColor }}>
                          {s.sub}
                        </span>
                      </div>
                    </Fragment>
                  ))}
                </div>
              </div>
            </Fragment>
          ))}
        </div>

        {/* ── ICP CALLOUT BANNER ───────────────────────────────────────── */}
        {!icpBannerDismissed && profile?.icp && (
          <div className="flex items-start justify-between gap-4 rounded-2xl border border-[#E0E7FF] bg-[#EEF2FF] px-5 py-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex-shrink-0">
                <Icon icon="solar:magic-stick-3-bold" className="w-4 h-4 text-[#6366F1]" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#3730A3]">
                  We built your starting ICP from your website.
                </p>
                <p className="text-sm text-[#4338CA] mt-0.5">
                  Your signal feed is already filtered for accounts that fit. Refine your ICP anytime.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <a
                href="/si/icp"
                className="text-sm font-semibold text-[#6366F1] hover:text-[#4F46E5] transition-colors whitespace-nowrap"
              >
                Refine ICP →
              </a>
              <button
                onClick={handleDismissIcpBanner}
                className="text-[#6366F1] hover:text-[#4F46E5] transition-colors"
                aria-label="Dismiss"
              >
                <Icon icon="solar:close-circle-linear" className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ── ACTIONS NEEDED + WATCHLIST SIGNALS: side-by-side ─────────── */}
        <div style={{ display: "flex", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>

        {/* ── ACTIONS NEEDED ──────────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 320 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#EF4444", display: "inline-block" }} />
            <span style={labelStyle}>
              Actions Needed · {ACTIONS_NEEDED_ACCOUNTS.length} accounts · {actionsOverdueCount} overdue
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {ACTIONS_NEEDED_ACCOUNTS.map((acct) => {
              const meta = ACTION_TAG_META[acct.tag];
              const message = actionRowMessages.get(acct.id);
              return (
                <div
                  key={acct.id}
                  style={{ ...cardStyle, padding: "14px 18px", transition: "border-color 0.15s" }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(99,102,241,0.3)")}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--si-card-border)")}
                >
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                    <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flex: 1, minWidth: 0 }}>
                      <AccountInitialBadge name={acct.name} domain={acct.domain} size={34} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <button
                            onClick={() => navigate(`/si/accounts/${acct.id}`)}
                            style={{ ...displayFont, fontSize: 13, fontWeight: 700, color: "var(--si-text-primary)", background: "none", border: "none", padding: 0, cursor: "pointer" }}
                            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--si-primary)")}
                            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--si-text-primary)")}
                          >
                            {acct.name}
                          </button>
                          <span style={{ fontSize: 11, color: "var(--si-text-muted)" }}>{acct.domain}</span>
                          <span
                            style={{
                              ...displayFont,
                              fontSize: 9, fontWeight: 800, letterSpacing: "0.08em",
                              padding: "2px 7px", borderRadius: 5,
                              backgroundColor: meta.bg, color: meta.color,
                              border: `1px solid ${meta.border}`,
                            }}
                          >
                            {acct.tag}
                          </span>
                        </div>
                        <p style={{ fontSize: 12, lineHeight: 1.6, color: "var(--si-text-secondary)", marginTop: 5 }}>
                          {message?.text ?? `${acct.name} needs a follow-up.`}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between",
                      marginTop: 12, paddingTop: 10,
                      borderTop: "1px solid var(--si-card-border)",
                    }}
                  >
                    <button
                      onClick={() => navigate(`/si/accounts/${acct.id}`)}
                      style={{
                        display: "flex", alignItems: "center", gap: 5,
                        ...displayFont, fontSize: 11, fontWeight: 700,
                        padding: "5px 12px", borderRadius: 7, cursor: "pointer",
                        backgroundColor: meta.ctaBg, color: meta.ctaColor,
                        border: `1px solid ${meta.ctaBorder}`,
                      }}
                    >
                      {meta.cta}
                    </button>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 10, color: "var(--si-text-muted)", fontWeight: 500 }}>Urgency</span>
                      <UrgencyDots level={acct.urgency} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── WATCHLIST SIGNALS ───────────────────────────────────────── */}
        <div style={{ flex: 1, minWidth: 320 }}>
          <div>
            <div>
              {/* Section header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 7, height: 7, borderRadius: "50%", backgroundColor: "#F59E0B", display: "inline-block" }} />
                  <span style={labelStyle}>Watchlist Signals · prospecting only</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span
                    style={{
                      ...displayFont,
                      fontSize: 11, fontWeight: 600,
                      padding: "4px 10px", borderRadius: 20,
                      backgroundColor: "var(--si-primary)", color: "#fff",
                    }}
                  >
                    All
                    <span
                      style={{
                        marginLeft: 5, fontSize: 10, fontWeight: 700,
                        padding: "0px 5px", borderRadius: 10,
                        backgroundColor: "rgba(255,255,255,0.2)", color: "#fff",
                      }}
                    >
                      {MOCK_SIGNALS.length}
                    </span>
                  </span>
                  <button
                    onClick={() => navigate("/si/watchlist")}
                    style={{ ...displayFont, fontSize: 12, fontWeight: 600, color: "var(--si-primary)", background: "none", border: "none", cursor: "pointer", marginLeft: 4 }}
                  >
                    View all →
                  </button>
                </div>
              </div>

              {/* Signal cards — top 3 */}
              {sortedSignals.length === 0 ? (
                <div
                  style={{
                    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                    gap: 8, padding: "32px 16px", textAlign: "center",
                    ...cardStyle,
                  }}
                >
                  <Icon icon="solar:radar-2-linear" width={22} style={{ color: "var(--si-text-muted)" }} />
                  <p style={{ fontSize: 12, color: "var(--si-text-muted)" }}>
                    No signals yet — we'll surface them here as they come in.
                  </p>
                </div>
              ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {sortedSignals.slice(0, 3).map((signal) => {
                  const account = MOCK_WATCHLIST_ACCOUNTS.find((a) => a.id === signal.accountId);
                  if (!account) return null;
                  const meta = SIGNAL_META[signal.type] ?? { label: signal.type, color: "#6366F1", bg: "rgba(99,102,241,0.1)" };
                  const urgency = urgencyFromId(signal.id);
                  const message = signalRowMessages.get(`${account.id}-signal-${signal.id}`);
                  // Falls back to raw headline/summary for signals outside the signal-triggered recency window.
                  const rowText = message?.text ?? `${account.accountName} — ${signal.headline ?? signal.summary}. ${signal.summary}`;
                  const dashIdx = rowText.indexOf(" — ");
                  const rowLeadIn = dashIdx >= 0 ? rowText.slice(0, dashIdx) : account.accountName;
                  const rowRest = dashIdx >= 0 ? rowText.slice(dashIdx + 3) : rowText;

                  return (
                    <div
                      key={signal.id}
                      style={{
                        ...cardStyle,
                        padding: "14px 18px",
                        transition: "border-color 0.15s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "rgba(99,102,241,0.3)")}
                      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--si-card-border)")}
                    >
                      {/* Top row */}
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, flex: 1, minWidth: 0 }}>
                          <AccountInitialBadge name={account.accountName} domain={account.domain} size={34} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                              <button
                                onClick={() => navigate(`/si/accounts/${account.id}`)}
                                style={{ ...displayFont, fontSize: 13, fontWeight: 700, color: "var(--si-text-primary)", background: "none", border: "none", padding: 0, cursor: "pointer" }}
                                onMouseEnter={(e) => (e.currentTarget.style.color = "var(--si-primary)")}
                                onMouseLeave={(e) => (e.currentTarget.style.color = "var(--si-text-primary)")}
                              >
                                {account.accountName}
                              </button>
                              <span style={{ fontSize: 11, color: "var(--si-text-muted)" }}>{account.domain}</span>
                              <span
                                style={{
                                  ...displayFont,
                                  fontSize: 9, fontWeight: 800, letterSpacing: "0.08em",
                                  padding: "2px 7px", borderRadius: 5,
                                  backgroundColor: meta.bg, color: meta.color,
                                }}
                              >
                                {meta.label}
                              </span>
                              {signal.signalLevel === "contact" && (
                                <span
                                  style={{
                                    ...displayFont,
                                    fontSize: 9, fontWeight: 700, letterSpacing: "0.06em",
                                    padding: "2px 7px", borderRadius: 5,
                                    backgroundColor: "#F3F4F6", color: "#4B5563",
                                  }}
                                >
                                  CONTACT
                                </span>
                              )}
                            </div>
                            {signal.signalLevel === "contact" && signal.contactName && (
                              <p style={{ fontSize: 11, color: "var(--si-text-muted)", marginTop: 3 }}>
                                {signal.contactName} · {signal.contactTitle}
                              </p>
                            )}
                            <p style={{ fontSize: 12, lineHeight: 1.6, color: "var(--si-text-secondary)", marginTop: 5 }}>
                              <span style={{ fontWeight: 600, color: "var(--si-text-primary)" }}>{rowLeadIn} — </span>
                              {rowRest}
                            </p>
                          </div>
                        </div>
                        <span style={{ fontSize: 11, color: "var(--si-text-muted)", flexShrink: 0, marginTop: 2 }}>
                          {daysAgoLabel(signal.detectedAt)}
                        </span>
                      </div>

                      {/* Bottom row */}
                      <div
                        style={{
                          display: "flex", alignItems: "center", justifyContent: "space-between",
                          marginTop: 12, paddingTop: 10,
                          borderTop: "1px solid var(--si-card-border)",
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <button
                            onClick={() => navigate(`/si/accounts/${account.id}`)}
                            style={{
                              display: "flex", alignItems: "center", gap: 5,
                              ...displayFont, fontSize: 11, fontWeight: 600,
                              padding: "5px 12px", borderRadius: 7, cursor: "pointer",
                              backgroundColor: "var(--si-bg)",
                              color: "var(--si-text-secondary)",
                              border: "1px solid var(--si-card-border)",
                            }}
                          >
                            <Icon icon="solar:buildings-2-linear" width={11} />
                            View Account
                          </button>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontSize: 10, color: "var(--si-text-muted)", fontWeight: 500 }}>Urgency</span>
                          <UrgencyDots level={urgency} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              )}

              {/* View all signals link */}
              <div style={{ textAlign: "center", paddingTop: 12 }}>
                <button
                  onClick={() => navigate("/si/watchlist")}
                  style={{
                    background: "none", border: "none", cursor: "pointer",
                    fontSize: 12, fontWeight: 600, color: "var(--si-primary)",
                  }}
                >
                  View all signals →
                </button>
              </div>
            </div>
          </div>
        </div>

        </div>
      </div>
    </div>
  );
}
