import { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { Icon } from "@iconify/react";
import { MOCK_WATCHLIST_ACCOUNTS, MOCK_PLAYBOOKS, MOCK_ACCOUNT_DETAILS, TIMELINE_TODAY } from "@/lib/si/mockData";
import { SIGNAL_TYPES } from "@/lib/si/constants";
import { useUserProfileStore } from "@/lib/si/userProfileStore";
import type { Stakeholder, AccountMeeting, MutualActionItem, SignalType, PlaybookData, PlaybookVersion } from "@/lib/si/types";
import { AddStakeholderModal, ROLE_STYLES } from "@/components/si/shared/AddStakeholderModal";
import { TimelineItem } from "@/components/si/playbook/TimelineItem";
import { ScheduleMeetingModal } from "@/components/si/playbook/ScheduleMeetingModal";
import { AddMeetingNotesModal } from "@/components/si/playbook/AddMeetingNotesModal";

// ── style maps ────────────────────────────────────────────────────────────────

const TAG_STYLES: Record<string, string> = {
  indigo: "bg-indigo-50 text-indigo-700 border border-indigo-100",
  green:  "bg-emerald-50 text-emerald-700 border border-emerald-100",
  amber:  "bg-amber-50 text-amber-700 border border-amber-100",
  rose:   "bg-rose-50 text-rose-700 border border-rose-100",
  gray:   "bg-gray-100 text-gray-600 border border-gray-200",
};


const HEALTH_STYLES = {
  "On track": "bg-emerald-50 text-emerald-700",
  "At risk":  "bg-amber-50 text-amber-700",
  "Blocked":  "bg-rose-50 text-rose-700",
};

const ACTION_STATUS = {
  done:   { textClass: "line-through text-[--si-text-muted]", label: "Done",   labelClass: "text-[--si-text-muted]" },
  due:    { textClass: "text-[--si-text-primary]",            label: "Due",    labelClass: "text-amber-600 font-medium" },
  target: { textClass: "text-[--si-text-primary]",            label: "Target", labelClass: "text-[--si-text-muted]" },
};

const PRIORITY_COLOR: Record<string, string> = {
  High: "#10B981",
  Med: "#F59E0B",
  Low: "#94A3B8",
};

const STRATEGY_PRIORITY_STYLES: Record<"High" | "Med" | "Low", { bg: string; text: string }> = {
  High: { bg: "#E0E7FF", text: "#3730A3" },
  Med: { bg: "#FEF3C7", text: "#D97706" },
  Low: { bg: "#F3F4F6", text: "#6B7280" },
};

// ── sub-components ────────────────────────────────────────────────────────────

function MeetingCard({ meeting }: { meeting: AccountMeeting }) {
  return (
    <div className="flex gap-4 py-5" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
      <div className="text-right flex-shrink-0 w-[90px]">
        <p className="text-xs font-semibold text-[--si-text-primary]">{meeting.date} · {meeting.durationMin}m</p>
        <p className="text-[11px] text-[--si-text-muted] mt-0.5 leading-snug">{meeting.meetingType}</p>
      </div>
      <div className="flex-shrink-0 pt-1.5">
        <div className="w-2.5 h-2.5 rounded-full bg-[--si-primary] ring-[3px] ring-[--si-primary]/15" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-[--si-text-primary] mb-0.5">{meeting.title}</p>
        <p className="text-xs text-[--si-text-muted] mb-2.5">{meeting.attendees}</p>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {meeting.tags.map((t) => (
            <span key={t.label} className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${TAG_STYLES[t.color]}`}>
              {t.label}
            </span>
          ))}
        </div>
        <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{meeting.summary}</p>
        <div className="flex items-center gap-4 mt-3">
          <button className="flex items-center gap-1 text-[11px] text-[--si-text-muted] hover:text-[--si-primary] transition-colors">
            <Icon icon="solar:document-text-linear" className="w-3.5 h-3.5" />
            View raw notes
          </button>
          <button className="flex items-center gap-1 text-[11px] text-[--si-text-muted] hover:text-[--si-primary] transition-colors">
            <Icon icon="solar:restart-linear" className="w-3.5 h-3.5" />
            Regenerate summary
          </button>
        </div>
      </div>
    </div>
  );
}

function DealSnapshotCard({ snapshot }: { snapshot: NonNullable<typeof MOCK_ACCOUNT_DETAILS[string]["dealSnapshot"]> }) {
  return (
    <div className="rounded-[14px] overflow-hidden h-full flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
      <div className="px-4 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
        <span className="text-sm font-semibold text-[--si-text-primary]">Deal snapshot</span>
        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${HEALTH_STYLES[snapshot.health]}`}>
          ● {snapshot.health}
        </span>
      </div>
      <div className="px-4 py-4 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-0.5">Amount</p>
            <p className="text-sm font-semibold text-[--si-text-primary]">{snapshot.amount}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-0.5">Stage · probability</p>
            <p className="text-sm font-semibold text-[--si-text-primary]">{snapshot.stageProbability}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-0.5">Next milestone</p>
            <p className="text-sm font-medium text-[--si-text-primary]">{snapshot.nextMilestone}</p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-0.5">Meetings logged</p>
            <p className="text-sm text-[--si-text-primary]">
              <span className="font-semibold">{snapshot.meetingsLogged}</span>
              <span className="text-[--si-text-muted]"> · {snapshot.meetingsPeriod}</span>
            </p>
          </div>
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-0.5">Team</p>
          <p className="text-xs text-[--si-text-secondary]">{snapshot.team}</p>
        </div>
        {snapshot.pathLabel && (
          <span className="self-start text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
            {snapshot.pathLabel}
          </span>
        )}
      </div>
    </div>
  );
}

function MutualActionPlanCard({ items, onToggle }: { items: MutualActionItem[]; onToggle: (id: string) => void }) {
  return (
    <div className="rounded-[14px] overflow-hidden h-full flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
      <div className="px-4 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
        <span className="text-sm font-semibold text-[--si-text-primary]">Mutual action plan</span>
        <span className="text-[11px] text-[--si-text-muted]">Auto-updated after each meeting</span>
      </div>
      <div className="px-4 py-4 flex flex-col gap-3.5">
        {items.map((item) => {
          const s = ACTION_STATUS[item.status];
          return (
            <div key={item.id} className="flex items-start gap-2.5">
              <button
                onClick={() => onToggle(item.id)}
                className={`mt-0.5 w-4 h-4 rounded flex-shrink-0 flex items-center justify-center border cursor-pointer transition-colors ${
                  item.status === "done" ? "bg-[--si-primary] border-[--si-primary]" : "border-[--si-card-border] hover:border-[--si-primary]"
                }`}
              >
                {item.status === "done" && <Icon icon="solar:check-read-linear" className="w-2.5 h-2.5 text-white" />}
              </button>
              <div className="flex-1 min-w-0">
                <p className={`text-[13px] leading-snug ${s.textClass}`}>{item.text}</p>
                <p className="text-[11px] text-[--si-text-muted] mt-0.5">
                  {item.assignee} · <span className={s.labelClass}>{s.label}</span> · {item.dateLabel}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

const tabs = ["Actions", "Deep Dive", "Intel", "Strategy", "Call Prep", "Versions"] as const;
type Tab = typeof tabs[number];

export default function SIAccountView() {
  const { accountId } = useParams<{ accountId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const connectedNotetaker = useUserProfileStore((s) => s.profile?.connectedNotetaker);
  const [imgError, setImgError] = useState(false);
  const activeTabOverride = (location.state as { activeTabOverride?: Tab } | null)?.activeTabOverride;
  const [activeTab, setActiveTab] = useState<Tab>(activeTabOverride ?? "Actions");
  const [showAddModal, setShowAddModal] = useState(false);
  const [localStakeholders, setLocalStakeholders] = useState<Stakeholder[]>([]);
  const [showPastEvents, setShowPastEvents] = useState(false);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const account = MOCK_WATCHLIST_ACCOUNTS.find((a) => a.id === accountId);
  const rawPlaybook = accountId ? MOCK_PLAYBOOKS[accountId] : undefined;
  const details = accountId ? MOCK_ACCOUNT_DETAILS[accountId] : undefined;

  const [timeline, setTimeline] = useState<PlaybookData["timeline"] | undefined>(rawPlaybook?.timeline);
  const [actionPlanItems, setActionPlanItems] = useState<MutualActionItem[] | undefined>(details?.mutualActionPlan);
  const [versions, setVersions] = useState<PlaybookVersion[] | undefined>(rawPlaybook?.versions);

  useEffect(() => {
    setTimeline(rawPlaybook?.timeline);
    setActionPlanItems(details?.mutualActionPlan);
    setVersions(rawPlaybook?.versions);
  }, [accountId]); // eslint-disable-line react-hooks/exhaustive-deps

  const playbook = rawPlaybook ? { ...rawPlaybook, timeline: timeline ?? rawPlaybook.timeline } : undefined;

  function handleGenerate() {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setVersions((prev) => {
        const list = prev ?? rawPlaybook?.versions ?? [];
        const nextVersion = (list[list.length - 1]?.version ?? rawPlaybook?.version ?? 0) + 1;
        return [...list, { version: nextVersion, generatedAt: new Date().toISOString() }];
      });
    }, 2000);
  }

  function handleSaveNotes(notes: string) {
    setTimeline((prev) => [
      ...(prev ?? rawPlaybook?.timeline ?? []),
      { date: new Date().toISOString(), event: `Meeting notes added: "${notes.slice(0, 140)}${notes.length > 140 ? "…" : ""}"`, type: "meeting" as const },
    ]);
    setShowNotesModal(false);
  }

  function handleToggleActionItem(id: string) {
    const original = details?.mutualActionPlan?.find((item) => item.id === id);
    const current = actionPlanItems?.find((item) => item.id === id);
    if (!current) return;
    const nowDone = current.status !== "done";
    const nextStatus = nowDone ? "done" : original?.status ?? "target";

    setActionPlanItems((prev) => prev?.map((item) => (item.id === id ? { ...item, status: nextStatus } : item)));

    if (nowDone) {
      setTimeline((prev) => [
        ...(prev ?? rawPlaybook?.timeline ?? []),
        { date: new Date().toISOString(), event: `Action plan item completed: "${current.text}"`, type: "system" as const },
      ]);
    }
  }

  if (!account) {
    return (
      <div data-theme="si" className="p-6">
        <p className="text-sm text-[--si-text-secondary]">Account not found.</p>
      </div>
    );
  }

  const stakeholders = [...(playbook?.stakeholders ?? []), ...localStakeholders];
  const hasMeetings = (details?.meetings ?? []).length > 0;
  const recentSignals = account.signals.slice(0, 5);

  return (
    <div className="flex h-screen" data-theme="si">
      {showAddModal && (
        <AddStakeholderModal
          onClose={() => setShowAddModal(false)}
          onAdd={(s) => setLocalStakeholders((prev) => [...prev, s])}
        />
      )}
      <ScheduleMeetingModal
        open={showScheduleModal}
        onClose={() => setShowScheduleModal(false)}
        onScheduled={() => setShowScheduleModal(false)}
      />
      <AddMeetingNotesModal
        open={showNotesModal}
        onClose={() => setShowNotesModal(false)}
        onSave={handleSaveNotes}
        connectedNotetaker={connectedNotetaker}
        onConnectNotetaker={() => navigate("/si/settings?tab=integrations&category=notetaker")}
      />

      {/* ── Left sidebar: identity + signals only ── */}
      <div
        className="w-[280px] flex-shrink-0 border-r border-[--si-card-border] overflow-y-auto flex flex-col"
        style={{ backgroundColor: "var(--si-card-bg)" }}
      >
        {/* Account identity */}
        <div className="p-5 border-b border-[--si-card-border]">
          <div className="flex items-center gap-3 mb-3">
            {!imgError ? (
              <img
                src={`https://www.google.com/s2/favicons?sz=48&domain=${account.domain}`}
                alt={account.accountName}
                className="w-10 h-10 rounded-xl object-contain flex-shrink-0 bg-gray-50 p-0.5 border border-[--si-card-border]"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="w-10 h-10 rounded-xl flex-shrink-0 flex items-center justify-center text-base font-bold text-white bg-indigo-500">
                {account.accountName.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-base font-semibold text-[--si-text-primary] leading-tight truncate">{account.accountName}</p>
              <p className="text-xs text-[--si-text-muted] mt-0.5">{account.domain}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mb-3">
            {[account.revenue, account.employees, account.industry].map((v) => (
              <span key={v} className="text-xs text-[--si-text-muted]">{v}</span>
            ))}
            <span className="text-xs text-[--si-text-muted] w-full">{account.location}</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
            style={{
              backgroundColor: account.intentLabel === "Hot" ? "#FEF3C7" : account.intentLabel === "Warm" ? "#FFF7ED" : "#F3F4F6",
              color: account.intentLabel === "Hot" ? "#D97706" : account.intentLabel === "Warm" ? "#EA580C" : "#6B7280",
            }}>
            <span className="w-1.5 h-1.5 rounded-full inline-block"
              style={{ backgroundColor: account.intentLabel === "Hot" ? "#D97706" : account.intentLabel === "Warm" ? "#EA580C" : "#9CA3AF" }} />
            {account.intentLabel} · {account.intentScore}
          </div>
        </div>

        {/* Recent signals */}
        <div className="p-5 border-b border-[--si-card-border] flex flex-col gap-2.5">
          <p className="text-[10px] font-semibold text-[--si-text-muted] uppercase tracking-widest mb-0.5">Recent Signals</p>
          {recentSignals.length === 0 ? (
            <p className="text-xs text-[--si-text-muted]">No signals yet.</p>
          ) : (
            recentSignals.map((signal) => {
              const config = SIGNAL_TYPES[signal.type as SignalType];
              return (
                <div
                  key={signal.id}
                  className="flex flex-col gap-1 rounded-lg px-3 py-2.5"
                  style={{ border: `1px solid ${config?.color ?? "#6366F1"}30`, backgroundColor: (config?.color ?? "#6366F1") + "0a" }}
                >
                  <span className="text-[11px] font-bold" style={{ color: config?.color ?? "#6366F1" }}>
                    {config?.label ?? signal.type}
                  </span>
                  <p className="text-[11px] text-[--si-text-secondary] leading-relaxed line-clamp-3">{signal.summary}</p>
                </div>
              );
            })
          )}
        </div>

        {/* Contacts */}
        <div className="p-5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between mb-0.5">
            <p className="text-[10px] font-semibold text-[--si-text-muted] uppercase tracking-widest">
              Contacts{stakeholders.length > 0 ? ` · ${stakeholders.length}` : ""}
            </p>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-1 text-[11px] font-semibold text-[--si-primary] hover:opacity-80 transition-opacity"
            >
              <Icon icon="solar:add-circle-linear" className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
          {stakeholders.length === 0 ? (
            <p className="text-xs text-[--si-text-muted]">No contacts added yet.</p>
          ) : (
            stakeholders.map((s) => (
              <div key={s.id} className="flex items-center gap-2.5">
                <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[11px] font-bold text-white ${
                  s.role === "Champion" ? "bg-emerald-500" : s.role === "Economic Buyer" ? "bg-indigo-500" : s.role === "Blocker" ? "bg-rose-500" : "bg-gray-400"
                }`}>
                  {s.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[--si-text-primary] truncate">{s.name}</p>
                  <p className="text-[11px] text-[--si-text-muted] truncate">{s.title}</p>
                </div>
                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0 ${ROLE_STYLES[s.role]}`}>
                  {s.role === "Blocker" ? "Blocker" : s.role === "Economic Buyer" ? "EB" : s.role}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Right: scrollable content ── */}
      <div className="flex-1 overflow-y-auto">

        {/* Sticky top bar */}
        <div
          className="sticky top-0 z-10 px-6 pt-5 pb-0 border-b border-[--si-card-border]"
          style={{ backgroundColor: "var(--si-bg)" }}
        >
          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-xs text-[--si-text-muted] mb-2">
            <button onClick={() => navigate("/si/watchlist")} className="hover:text-[--si-text-secondary] transition-colors">Accounts</button>
            <Icon icon="solar:alt-arrow-right-linear" className="w-3 h-3" />
            <span className="text-[--si-text-secondary]">{account.accountName}</span>
            <Icon icon="solar:alt-arrow-right-linear" className="w-3 h-3" />
            <span className="text-[--si-text-secondary]">Account</span>
          </div>

          {/* Title + actions */}
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h1 className="text-xl font-semibold text-[--si-text-primary]">
                {account.accountName} · {activeTab}
              </h1>
              {(details?.dealStage || details?.dealValue || details?.champion) && (
                <div className="flex items-center flex-wrap gap-x-4 gap-y-1 mt-1.5">
                  {details?.dealValue && details?.targetCloseDate && (
                    <span className="flex items-center gap-1 text-xs text-[--si-text-muted]">
                      <Icon icon="solar:dollar-minimalistic-linear" className="w-3.5 h-3.5" />
                      {details.dealValue} · Target close {details.targetCloseDate}
                    </span>
                  )}
                  {details?.champion && (
                    <span className="flex items-center gap-1 text-xs text-[--si-text-muted]">
                      <Icon icon="solar:user-rounded-linear" className="w-3.5 h-3.5" />
                      Champion · {details.champion}
                    </span>
                  )}
                  {details?.playbookVersion && (
                    <button
                      onClick={() => setActiveTab("Versions")}
                      className="flex items-center gap-1 text-xs text-[--si-text-muted] hover:text-[--si-primary] transition-colors"
                    >
                      <Icon icon="solar:layers-minimalistic-linear" className="w-3.5 h-3.5" />
                      Playbook v{details.playbookVersion}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button className="inline-flex items-center gap-2 rounded-full border border-[--si-card-border] text-[--si-text-primary] px-3.5 py-2 text-xs font-medium hover:bg-[--si-card-bg] transition-colors">
                <Icon icon="solar:arrow-right-up-linear" className="w-3.5 h-3.5" />
                Open in Salesforce
              </button>
              <button
                onClick={() => setShowScheduleModal(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[--si-card-border] text-[--si-text-primary] px-3.5 py-2 text-xs font-medium hover:bg-[--si-card-bg] transition-colors"
              >
                <Icon icon="solar:calendar-add-linear" className="w-3.5 h-3.5" />
                Schedule meeting
              </button>
              <button
                onClick={() => setShowNotesModal(true)}
                className="inline-flex items-center gap-2 rounded-full border border-[--si-card-border] text-[--si-text-primary] px-3.5 py-2 text-xs font-medium hover:bg-[--si-card-bg] transition-colors"
              >
                <Icon icon="solar:notes-linear" className="w-3.5 h-3.5" />
                Add notes
              </button>
              <button
                onClick={handleGenerate}
                disabled={isGenerating}
                className="inline-flex items-center gap-2 rounded-full bg-[--si-primary] text-white px-3.5 py-2 text-xs font-medium hover:bg-[--si-primary-hover] transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isGenerating ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Generating…
                  </>
                ) : (
                  <>
                    <Icon icon="solar:magic-stick-3-linear" className="w-3.5 h-3.5" />
                    Regenerate
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-0">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`text-sm px-4 py-2.5 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === tab
                    ? "border-[--si-primary] text-[--si-primary] font-semibold"
                    : "border-transparent text-[--si-text-secondary] hover:text-[--si-text-primary]"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* ── Tab content ── */}
        <div className="p-6 flex flex-col gap-5">

          {/* ── Actions ── */}
          {activeTab === "Actions" && (
            <div className="flex flex-col gap-5">

              {/* Account Brief — full width */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <div className="flex items-center gap-2">
                    <Icon icon="solar:document-text-linear" className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Account Brief</h3>
                  </div>
                  {hasMeetings && details?.accountSummaryWithMeetings ? (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">Summarized from timeline + notes</span>
                  ) : (
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Business context only</span>
                  )}
                </div>
                <div className="px-5 py-4">
                  {hasMeetings && details?.accountSummaryWithMeetings ? (
                    details.accountSummaryWithMeetings.split("\n\n").map((p, i) => (
                      <p key={i} className="text-[13px] text-[--si-text-secondary] leading-relaxed mb-3 last:mb-0">{p}</p>
                    ))
                  ) : details?.accountSummaryWithoutMeetings ? (
                    details.accountSummaryWithoutMeetings.split("\n\n").map((p, i) => (
                      <p key={i} className="text-[13px] text-[--si-text-secondary] leading-relaxed mb-3 last:mb-0">{p}</p>
                    ))
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No summary available yet.</p>
                  )}
                </div>
              </div>

              {/* Deal Snapshot + Action Plan — one row */}
              <div className="grid grid-cols-2 gap-5 items-stretch">
                {/* Deal Snapshot */}
                {details?.dealSnapshot ? (
                  <DealSnapshotCard snapshot={details.dealSnapshot} />
                ) : (
                  <div className="rounded-[14px] overflow-hidden flex items-center justify-center py-10" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                    <p className="text-sm text-[--si-text-muted]">No deal snapshot available yet.</p>
                  </div>
                )}

                {/* Action Plan */}
                {actionPlanItems && actionPlanItems.length > 0 ? (
                  <MutualActionPlanCard items={actionPlanItems} onToggle={handleToggleActionItem} />
                ) : (
                  <div className="rounded-[14px] overflow-hidden flex items-center justify-center py-10" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                    <p className="text-sm text-[--si-text-muted]">No action plan available yet.</p>
                  </div>
                )}
              </div>

              {/* Timeline — full width, past collapsed, upcoming visible */}
              <div className="rounded-[14px] overflow-hidden flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:clock-circle-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Timeline</h3>
                </div>
                <div className="px-5 py-4 flex-1">
                  {playbook?.timeline && playbook.timeline.length > 0 ? (
                    (() => {
                      const sorted = [...playbook.timeline].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                      const todayMs = new Date(TIMELINE_TODAY).getTime();
                      const dividerIndex = sorted.findIndex((item) => new Date(item.date).getTime() <= todayMs);
                      const insertAt = dividerIndex === -1 ? sorted.length : dividerIndex;
                      const futureItems = sorted.slice(0, insertAt);
                      const pastItems = sorted.slice(insertAt);
                      return (
                        <>
                          {futureItems.length > 0 ? (
                            futureItems.map((item, i) => (
                              <TimelineItem key={i} item={item} isLast={i === futureItems.length - 1} />
                            ))
                          ) : (
                            <p className="text-sm text-[--si-text-muted]">No upcoming events.</p>
                          )}

                          {pastItems.length > 0 && (
                            <div className="mt-2">
                              <button
                                onClick={() => setShowPastEvents((v) => !v)}
                                className="flex items-center gap-1.5 text-xs font-medium text-[--si-text-muted] hover:text-[--si-text-primary] transition-colors mb-2"
                              >
                                <Icon icon={showPastEvents ? "solar:alt-arrow-up-linear" : "solar:alt-arrow-down-linear"} className="w-3.5 h-3.5" />
                                {showPastEvents ? "Hide" : "Show"} {pastItems.length} past event{pastItems.length === 1 ? "" : "s"}
                              </button>
                              {showPastEvents && pastItems.map((item, i) => (
                                <TimelineItem key={i} item={item} isLast={i === pastItems.length - 1} />
                              ))}
                            </div>
                          )}
                        </>
                      );
                    })()
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No timeline events yet.</p>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* ── Deep Dive ── */}
          {activeTab === "Deep Dive" && (
            <div className="flex flex-col gap-5">

              {/* Company Profile */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:buildings-2-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Company Profile</h3>
                </div>
                <div className="px-5 py-4 flex flex-col gap-4">
                  <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">
                    {details?.companyOverview ?? "Company overview not yet generated."}
                  </p>
                  {details?.productOffering && (
                    <div style={{ borderTop: "1px solid var(--si-card-border)", paddingTop: "1rem" }}>
                      <p className="text-[10px] font-bold uppercase tracking-widest text-[--si-text-muted] mb-1.5">Product</p>
                      <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{details.productOffering}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Competitive Landscape + ICP side by side */}
              <div className="grid grid-cols-2 gap-5 items-stretch">

                {/* Competitive Landscape */}
                <div className="rounded-[14px] overflow-hidden flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:chart-2-linear" className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Competitive Landscape</h3>
                  </div>
                  {details?.competitors && details.competitors.length > 0 ? (
                    <div className="p-4 grid grid-cols-2 gap-2.5 flex-1">
                      {details.competitors.map((c, i) => (
                        <div key={i} className="flex items-start gap-2.5 rounded-xl px-3 py-3"
                          style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-bg)" }}>
                          {c.domain ? (
                            <img
                              src={`https://www.google.com/s2/favicons?sz=32&domain=${c.domain}`}
                              alt={c.name}
                              className="w-6 h-6 rounded-md object-contain flex-shrink-0 bg-white p-0.5 border border-[--si-card-border] mt-0.5"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-md flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white bg-gray-400 mt-0.5">
                              {c.name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[12px] font-semibold text-[--si-text-primary] truncate">{c.name}</p>
                            <p className="text-[11px] text-[--si-text-muted] leading-snug mt-0.5">{c.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="px-5 py-10 text-center flex-1 flex items-center justify-center">
                      <p className="text-sm text-[--si-text-muted]">Competitive research not yet generated.</p>
                    </div>
                  )}
                </div>

                {/* ICP */}
                <div className="rounded-[14px] overflow-hidden flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:target-linear" className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">ICP</h3>
                    <span className="ml-auto text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-500">Who they sell to</span>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-2.5 flex-1">
                    {(() => {
                      const fg = details?.icpFirmographics;
                      const tiles: Array<{ icon: string; label: string; value: string }> = fg
                        ? [
                            { icon: "solar:dollar-minimalistic-linear", label: "Revenue", value: fg.revenue },
                            { icon: "solar:users-group-rounded-linear", label: "Employees", value: fg.employees },
                            { icon: "solar:widget-5-linear", label: "Industry", value: fg.industries.join(", ") },
                            { icon: "solar:map-point-linear", label: "Geography", value: fg.geographies.join(", ") },
                            ...(fg.jobTitles?.length ? [{ icon: "solar:user-id-linear", label: "Job Titles", value: fg.jobTitles.join(", ") }] : []),
                            ...(fg.seniorityLevels?.length ? [{ icon: "solar:medal-star-linear", label: "Seniority", value: fg.seniorityLevels.join(", ") }] : []),
                          ]
                        : [
                            { icon: "solar:dollar-minimalistic-linear", label: "Revenue", value: account.revenue },
                            { icon: "solar:users-group-rounded-linear", label: "Employees", value: account.employees },
                            { icon: "solar:widget-5-linear", label: "Industry", value: account.industry },
                            { icon: "solar:map-point-linear", label: "Location", value: account.location },
                          ];
                      return tiles.map((f) => (
                        <div key={f.label} className="flex items-center gap-2.5 rounded-xl px-3 py-3"
                          style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-bg)" }}>
                          <Icon icon={f.icon} className="w-4 h-4 text-indigo-400 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[9px] font-bold uppercase tracking-widest text-[--si-text-muted]">{f.label}</p>
                            <p className="text-[12px] font-semibold text-[--si-text-primary] truncate">{f.value}</p>
                          </div>
                        </div>
                      ));
                    })()}
                  </div>
                </div>
              </div>

              {/* Social Voice */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:chat-round-dots-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Social Voice</h3>
                </div>

                {details?.socialVoiceSummary ? (
                  <div className="px-5 py-4">
                    <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{details.socialVoiceSummary}</p>
                  </div>
                ) : (
                  <div className="px-5 py-8 text-center">
                    <p className="text-sm text-[--si-text-muted]">No social voice summary available yet.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ── Intel ── */}
          {activeTab === "Intel" && (
            <div className="flex flex-col gap-5">

              {/* Why This Account */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:lightbulb-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Why This Account</h3>
                </div>
                <div className="px-5 py-4">
                  {playbook?.thesis ? (
                    <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{playbook.thesis}</p>
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No thesis generated yet.</p>
                  )}
                </div>
              </div>

              {/* Fit Signals + SO/Challenges side by side */}
              <div className="grid grid-cols-2 gap-5 items-stretch">

                {/* Fit Signals */}
                <div className="rounded-[14px] overflow-hidden flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:target-linear" className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Fit Signals</h3>
                  </div>
                  <div className="px-5 py-4 flex-1">
                    {playbook?.fitHypotheses && playbook.fitHypotheses.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {playbook.fitHypotheses.map((h, i) => (
                          <div key={i} className="flex items-start gap-2.5">
                            <span
                              className="mt-0.5 shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded"
                              style={{ backgroundColor: PRIORITY_COLOR[h.priority] + "18", color: PRIORITY_COLOR[h.priority] }}
                            >
                              {h.priority}
                            </span>
                            <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{h.text}</p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-[--si-text-muted]">No fit signals identified yet.</p>
                    )}
                  </div>
                </div>

                {/* SO/Challenges */}
                <div className="rounded-[14px] overflow-hidden flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">SO/Challenges</h3>
                  </div>
                  <div className="px-5 py-4 flex-1">
                    {details?.strategicObjectives && details.strategicObjectives.length > 0 ? (
                      <ul className="flex flex-col gap-2.5">
                        {details.strategicObjectives.map((obj, i) => (
                          <li key={i} className="flex items-start gap-2.5">
                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[--si-primary] flex-shrink-0" />
                            <span className="text-[13px] text-[--si-text-secondary] leading-relaxed">{obj}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-[--si-text-muted]">Strategic objectives not yet generated.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Competitor Activity */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:shield-warning-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Competitor Activity</h3>
                </div>
                <div className="px-5 py-4">
                  {playbook?.competitorActivity && playbook.competitorActivity.length > 0 ? (
                    <div className="flex flex-col gap-3">
                      {playbook.competitorActivity.map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5">
                          <span className="mt-0.5 shrink-0 text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-600">
                            {item.tag}
                          </span>
                          <p className="text-[13px] text-[--si-text-secondary] leading-relaxed">{item.text}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No competitor activity signals yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Strategy ── */}
          {activeTab === "Strategy" && (
            <div className="flex flex-col gap-5">

              {/* Opportunity thesis */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:lightbulb-linear" className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Opportunity thesis</h3>
                </div>
                <div className="px-5 py-4 flex flex-col gap-3">
                  {playbook?.thesis ? (
                    playbook.thesis.split("\n\n").map((paragraph, i) => (
                      <p key={i} className="text-sm text-[--si-text-secondary] leading-relaxed">{paragraph}</p>
                    ))
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No thesis generated yet.</p>
                  )}
                </div>
              </div>

              {/* Deal objective */}
              {playbook?.dealObjective && playbook.dealObjective.length > 0 && (
                <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:target-linear" className="w-4 h-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Deal objective</h3>
                  </div>
                  <ul className="px-5 py-4 flex flex-col gap-3">
                    {playbook.dealObjective.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-indigo-400 flex-shrink-0" />
                        <p className="text-sm text-[--si-text-secondary] leading-relaxed">{item}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Top value hypotheses */}
              {playbook?.fitHypotheses && (
                <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <div className="flex items-center gap-2">
                      <Icon icon="solar:graph-up-linear" className="w-4 h-4 text-emerald-500" />
                      <h3 className="text-sm font-semibold text-[--si-text-primary]">Top value hypotheses</h3>
                    </div>
                    {playbook.overallRisk && (
                      <span className="flex items-center gap-1.5 text-xs text-[--si-text-muted]">
                        Overall risk:
                        <span
                          className="font-semibold"
                          style={{ color: playbook.overallRisk === "High" ? "#DC2626" : playbook.overallRisk === "Medium" ? "#D97706" : "#6B7280" }}
                        >
                          {playbook.overallRisk}
                        </span>
                      </span>
                    )}
                  </div>
                  <ul className="px-5 py-4 flex flex-col gap-3">
                    {playbook.fitHypotheses.map((h, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span
                          className="mt-0.5 inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-[4px] flex-shrink-0"
                          style={{ backgroundColor: STRATEGY_PRIORITY_STYLES[h.priority].bg, color: STRATEGY_PRIORITY_STYLES[h.priority].text }}
                        >
                          {h.priority}
                        </span>
                        <span className="text-sm text-[--si-text-secondary] leading-snug">{h.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Deal risks & landmines */}
              {playbook?.dealRisks && playbook.dealRisks.length > 0 && (
                <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <div className="flex items-center gap-2">
                      <Icon icon="solar:danger-triangle-linear" className="w-4 h-4 text-rose-500" />
                      <h3 className="text-sm font-semibold text-[--si-text-primary]">Deal risks &amp; landmines</h3>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[--si-card-border] text-[--si-text-muted]">
                      {playbook.dealRisks.length} tracked
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                          {["CATEGORY", "RISK", "IMPACT", "PROBABILITY", "OWNER", "MITIGATION"].map((col) => (
                            <th key={col} className="px-4 py-2.5 text-left font-semibold tracking-wide text-[--si-text-muted] whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {playbook.dealRisks.map((risk, i) => (
                          <tr key={i} style={i < playbook.dealRisks!.length - 1 ? { borderBottom: "1px solid var(--si-card-border)" } : {}}>
                            <td className="px-4 py-3.5 align-top">
                              <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-medium bg-[--si-card-border] text-[--si-text-secondary]">
                                {risk.category}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top text-[--si-text-primary] leading-relaxed max-w-[220px]">{risk.risk}</td>
                            <td className="px-4 py-3.5 align-top whitespace-nowrap">
                              <span
                                className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold"
                                style={
                                  risk.impact === "High"
                                    ? { backgroundColor: "#FEE2E2", color: "#DC2626" }
                                    : risk.impact === "Medium"
                                    ? { backgroundColor: "#FEF3C7", color: "#D97706" }
                                    : { backgroundColor: "#F3F4F6", color: "#6B7280" }
                                }
                              >
                                {risk.impact}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top whitespace-nowrap">
                              <span
                                className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold"
                                style={
                                  risk.probability === "High"
                                    ? { backgroundColor: "#FEE2E2", color: "#DC2626" }
                                    : risk.probability === "Medium"
                                    ? { backgroundColor: "#FEF3C7", color: "#D97706" }
                                    : { backgroundColor: "#F3F4F6", color: "#6B7280" }
                                }
                              >
                                {risk.probability}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-top text-[--si-text-secondary] whitespace-nowrap">{risk.owner}</td>
                            <td className="px-4 py-3.5 align-top text-[--si-text-secondary] leading-relaxed max-w-[240px]">{risk.mitigation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Fallback: show old landmines if no dealRisks */}
              {playbook && !playbook.dealRisks && playbook.landmines.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-[--si-text-secondary] uppercase tracking-wide mb-2">Landmines</h3>
                  <ul className="flex flex-col gap-2">
                    {playbook.landmines.map((l, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="inline-block mt-0.5 text-[10px] font-medium px-1.5 py-0.5 rounded-[4px] flex-shrink-0" style={{ backgroundColor: "#F3F4F6", color: "#6B7280" }}>
                          {l.category}
                        </span>
                        <span className="text-sm text-[--si-text-primary] leading-snug">{l.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {!playbook && (
                <p className="text-sm text-[--si-text-muted]">No strategy generated yet.</p>
              )}
            </div>
          )}

          {/* ── Call Prep ── */}
          {activeTab === "Call Prep" && (
            <div className="flex flex-col gap-5">

              {/* Discovery — full width */}
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:question-circle-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Discovery questions</h3>
                </div>
                <div className="px-5 py-4">
                  {playbook?.discoveryQuestions && playbook.discoveryQuestions.length > 0 ? (
                    (() => {
                      const grouped = playbook.discoveryQuestions.reduce<Record<string, typeof playbook.discoveryQuestions>>((acc, q) => {
                        if (!acc[q.category]) acc[q.category] = [];
                        acc[q.category].push(q);
                        return acc;
                      }, {});
                      const entries = Object.entries(grouped);
                      return entries.map(([category, questions], idx) => (
                        <div key={category} className={idx < entries.length - 1 ? "mb-5" : ""}>
                          <p className="text-[10px] font-semibold tracking-widest text-[--si-text-muted] uppercase mb-2">{category}</p>
                          <ul className="flex flex-col gap-2">
                            {questions.map((q, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[--si-text-muted] flex-shrink-0" />
                                <p className="text-sm text-[--si-text-secondary] leading-relaxed">{q.text}</p>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ));
                    })()
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No discovery questions generated yet.</p>
                  )}
                </div>
              </div>

              {/* Talking Points + Objection Handling — one row */}
              <div className="grid grid-cols-2 gap-5 items-stretch">

                {/* Talking Points */}
                <div className="rounded-[14px] overflow-hidden h-full flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:chat-round-line-linear" className="w-4 h-4 text-emerald-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Talking points</h3>
                  </div>
                  <ul className="px-5 py-4 flex flex-col gap-3">
                    {playbook?.talkingPoints && playbook.talkingPoints.length > 0 ? (
                      playbook.talkingPoints.map((tp, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[--si-text-muted] flex-shrink-0" />
                          <p className="text-sm text-[--si-text-secondary] leading-relaxed">{tp.text}</p>
                        </li>
                      ))
                    ) : (
                      <p className="text-sm text-[--si-text-muted]">No talking points generated yet.</p>
                    )}
                  </ul>
                </div>

                {/* Objection Handling */}
                <div className="rounded-[14px] overflow-hidden h-full flex flex-col" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                  <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                    <Icon icon="solar:shield-warning-linear" className="w-4 h-4 text-amber-500" />
                    <h3 className="text-sm font-semibold text-[--si-text-primary]">Objection handling</h3>
                  </div>
                  <div className="px-5 py-4 flex flex-col gap-4">
                    {playbook?.objections && playbook.objections.length > 0 ? (
                      playbook.objections.map((obj, i) => (
                        <div key={i} className="flex flex-col gap-2">
                          <span
                            className="self-start px-3 py-1 rounded-full text-[11px] font-semibold border"
                            style={{ borderColor: "#D97706", color: "#D97706", backgroundColor: "transparent" }}
                          >
                            {obj.tag}
                          </span>
                          <p className="text-sm text-[--si-text-secondary] leading-relaxed">{obj.text}</p>
                          {obj.documentLabel && (
                            <div className="flex items-center gap-1.5 text-xs text-[--si-text-muted]">
                              <Icon icon="solar:document-linear" className="w-3.5 h-3.5" />
                              <span>{obj.documentLabel}</span>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-[--si-text-muted]">No objections logged yet.</p>
                    )}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* ── Versions ── */}
          {activeTab === "Versions" && (
            <div className="flex flex-col gap-5">
              <div className="rounded-[14px] overflow-hidden" style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}>
                <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
                  <Icon icon="solar:layers-minimalistic-linear" className="w-4 h-4 text-indigo-500" />
                  <h3 className="text-sm font-semibold text-[--si-text-primary]">Versions</h3>
                </div>
                <div className="px-5 py-4 flex flex-col gap-3">
                  {versions && versions.length > 0 ? (
                    [...versions]
                      .sort((a, b) => b.version - a.version)
                      .map((v) => (
                        <div
                          key={v.version}
                          className="flex items-center justify-between rounded-lg px-4 py-3"
                          style={{ border: "1px solid var(--si-card-border)" }}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-semibold text-[--si-text-primary]">v{v.version}</span>
                            {v.sourceMeeting && (
                              <span className="text-xs text-[--si-text-muted]">{v.sourceMeeting}</span>
                            )}
                          </div>
                          <span className="text-xs text-[--si-text-muted]">
                            {new Date(v.generatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          </span>
                        </div>
                      ))
                  ) : (
                    <p className="text-sm text-[--si-text-muted]">No previous versions yet — versions are created each time the playbook is regenerated.</p>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
