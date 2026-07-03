import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { MOCK_PLAYBOOK_LIST, MOCK_WATCHLIST_ACCOUNTS } from "@/lib/si/mockData";

type StatusChip = "all" | "Active" | "Inactive" | "Closed-Won" | "Closed-Lost";

const STATUS_CHIPS: Array<{ key: StatusChip; label: string }> = [
  { key: "all", label: "All" },
  { key: "Active", label: "Active" },
  { key: "Inactive", label: "Inactive" },
  { key: "Closed-Won", label: "Closed-Won" },
  { key: "Closed-Lost", label: "Closed-Lost" },
];

const SIGNAL_META: Record<string, { label: string; color: string; bg: string }> = {
  new_funding:       { label: "NEW FUNDING",   color: "var(--si-signal-funding)",    bg: "rgba(217,119,6,0.1)"   },
  intent_surge:      { label: "INTENT SURGE",  color: "var(--si-signal-intent)",     bg: "rgba(124,58,237,0.1)"  },
  hiring_surge:      { label: "HIRING SURGE",  color: "var(--si-signal-hiring)",     bg: "rgba(37,99,235,0.1)"   },
  tech_change:       { label: "TECH CHANGE",   color: "var(--si-signal-tech)",       bg: "rgba(5,150,105,0.1)"   },
  leadership_change: { label: "LEADERSHIP",    color: "var(--si-signal-leadership)", bg: "rgba(219,39,119,0.1)"  },
  expansion:         { label: "EXPANSION",     color: "var(--si-signal-expansion)",  bg: "rgba(234,88,12,0.1)"   },
};

const accountMap = new Map(MOCK_WATCHLIST_ACCOUNTS.map((a) => [a.id, a]));

function formatRelative(iso: string): string {
  const now = new Date("2026-05-17T00:00:00.000Z");
  const date = new Date(iso);
  const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return `${Math.floor(diffDays / 7)}w ago`;
}

function urgencyFromId(id: string): number {
  const n = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return (n % 3) + 3;
}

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

function AccountInitialBadge({ name, domain, size = 34 }: { name: string; domain?: string; size?: number }) {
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

export default function SIPlaybookList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusChip>("all");

  const filtered = useMemo(() => {
    return MOCK_PLAYBOOK_LIST.filter((pb) => {
      if (search && !pb.accountName.toLowerCase().includes(search.toLowerCase())) return false;
      if (statusFilter !== "all" && pb.status !== statusFilter) return false;
      return true;
    });
  }, [search, statusFilter]);

  const activeCount = MOCK_PLAYBOOK_LIST.filter((p) => p.status === "Active").length;

  return (
    <div data-theme="si" className="p-6 flex flex-col gap-5">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-[--si-text-muted] mb-1">Playbooks</p>
          <div className="flex items-baseline gap-2">
            <h1 className="text-2xl font-bold text-[--si-text-primary]">Active Playbooks</h1>
            <span className="text-sm text-[--si-text-muted] font-normal">· {activeCount} active</span>
          </div>
        </div>
        <div className="relative w-56 mt-1">
          <Icon icon="solar:magnifier-linear" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[--si-text-muted] w-4 h-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search playbooks…"
            className="border border-[--si-card-border] rounded-lg pl-8 pr-3 py-1.5 text-sm text-[--si-text-primary] placeholder:text-[--si-text-muted] focus:outline-none focus:ring-1 focus:ring-[--si-primary] w-full bg-[--si-card-bg]"
          />
        </div>
      </div>

      {/* Status filter chips */}
      <div className="flex items-center gap-2">
        {STATUS_CHIPS.map((chip) => (
          <button
            key={chip.key}
            onClick={() => setStatusFilter(chip.key)}
            className={
              statusFilter === chip.key
                ? "bg-[--si-primary] text-white rounded-full px-3 py-1 text-sm font-medium transition-colors"
                : "border border-[--si-card-border] rounded-full px-3 py-1 text-sm text-[--si-text-secondary] hover:bg-gray-50 transition-colors"
            }
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-[12px] border border-[--si-card-border] bg-[--si-card-bg] p-12 flex flex-col items-center gap-3 text-center">
          <Icon icon="solar:notebook-bookmark-linear" className="w-10 h-10 text-[--si-text-muted]" />
          <p className="text-sm text-[--si-text-secondary] max-w-sm">
            {search || statusFilter !== "all"
              ? "No playbooks match your filters."
              : "No active playbooks yet. Open an account from your watchlist and click Start Playbook."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((pb) => {
            const account = accountMap.get(pb.accountId);
            const topSignal = account?.signals
              .slice()
              .sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime())[0];
            const meta = topSignal ? SIGNAL_META[topSignal.type] : undefined;
            const urgency = urgencyFromId(pb.id);

            return (
              <div
                key={pb.id}
                className="rounded-[12px] px-[18px] py-[14px]"
                style={{
                  border: "1px solid var(--si-card-border)",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
                  backgroundColor: "var(--si-card-bg)",
                }}
              >
                {/* Top row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <AccountInitialBadge name={pb.accountName} domain={account?.domain} size={34} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          onClick={() => navigate(`/si/accounts/${pb.accountId}`)}
                          className="text-[13px] font-bold text-[--si-text-primary] hover:text-[--si-primary] transition-colors"
                        >
                          {pb.accountName}
                        </button>
                        {account?.domain && (
                          <span className="text-[11px] text-[--si-text-muted]">{account.domain}</span>
                        )}
                        {meta && (
                          <span
                            className="text-[9px] font-extrabold tracking-wide px-[7px] py-[2px] rounded-[5px]"
                            style={{ backgroundColor: meta.bg, color: meta.color }}
                          >
                            {meta.label}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            pb.status === "Active"
                              ? "bg-emerald-50 text-emerald-600"
                              : pb.status === "Closed-Won"
                              ? "bg-indigo-50 text-indigo-600"
                              : pb.status === "Closed-Lost"
                              ? "bg-red-50 text-red-500"
                              : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          {pb.status}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-[--si-text-secondary] mt-[5px]">
                        <span className="font-semibold text-[--si-text-primary]">Next step: </span>
                        {pb.nextAction}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-[--si-text-muted] flex-shrink-0 mt-0.5">
                    {formatRelative(pb.lastUpdated)}
                  </span>
                </div>

                {/* Bottom row */}
                <div
                  className="flex items-center justify-between mt-3 pt-[10px]"
                  style={{ borderTop: "1px solid var(--si-card-border)" }}
                >
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => navigate(`/si/accounts/${pb.accountId}`)}
                      className="flex items-center gap-[5px] text-[11px] font-semibold px-3 py-[5px] rounded-[7px]"
                      style={{
                        backgroundColor: "var(--si-bg)",
                        color: "var(--si-text-secondary)",
                        border: "1px solid var(--si-card-border)",
                      }}
                    >
                      <Icon icon="solar:buildings-2-linear" width={11} />
                      View Account
                    </button>
                    <button
                      onClick={() => navigate(`/si/playbook/${pb.accountId}`)}
                      className="flex items-center gap-[5px] text-[11px] font-bold px-3 py-[5px] rounded-[7px]"
                      style={{
                        backgroundColor: "rgba(99,102,241,0.08)",
                        color: "var(--si-primary)",
                        border: "1px solid rgba(99,102,241,0.18)",
                      }}
                    >
                      <Icon icon="solar:document-text-linear" width={11} />
                      View Playbook
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-[--si-text-muted]">Urgency</span>
                    <UrgencyDots level={urgency} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
