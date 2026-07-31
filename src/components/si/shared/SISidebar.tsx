import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { useEffect, useRef, useState } from "react";
import { useUserProfileStore } from "@/lib/si/userProfileStore";

const PLAN_LABELS: Record<string, string> = {
  free: "Free",
  starter: "Starter",
  pro: "Pro",
};

const NAV_SECTIONS = [
  {
    label: "SALES CO-PILOT",
    items: [
      { label: "Dashboard", route: "/si/dashboard", icon: "solar:home-2-linear", activeIcon: "solar:home-2-bold" },
      { label: "Playbook", route: "/si/playbook", icon: "solar:notebook-bookmark-linear", activeIcon: "solar:notebook-bookmark-bold" },
      { label: "Watchlist", route: "/si/watchlist", icon: "solar:bell-bing-linear", activeIcon: "solar:bell-bing-bold" },
      { label: "Search", route: "/si/search", icon: "solar:magnifer-linear", activeIcon: "solar:magnifer-bold" },
    ],
  },
];

export function SISidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const profile = useUserProfileStore((s) => s.profile);
  const credits = useUserProfileStore((s) => s.credits);
  const [isDark, setIsDark] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function toggleDark() {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }
  const name = profile?.name ?? "";
  const email = profile?.email ?? "";

  const isActive = (route: string) =>
    location.pathname.startsWith(route + "/") || location.pathname === route;

  const initials = name
    ? name.split(" ").map((n) => n[0]).join("").toUpperCase().slice(0, 2)
    : "U";

  const remainingCredits = Math.max(credits.total - credits.used, 0);
  const creditsLow = credits.used / credits.total >= 0.8;

  return (
    <aside
      className="flex flex-col items-center h-screen w-16 flex-shrink-0 border-r"
      style={{
        backgroundColor: "var(--si-sidebar-bg)",
        borderColor: "var(--si-sidebar-border)",
      }}
    >
      {/* Logo mark */}
      <div className="flex items-center justify-center w-full py-4 border-b" style={{ borderColor: "var(--si-sidebar-border)" }}>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold flex-shrink-0"
          style={{ background: "var(--si-gradient-accent)" }}
        >
          P
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-3 w-full flex flex-col items-center gap-1">
        {NAV_SECTIONS.flatMap((section) => section.items).map((item) => {
          const active = isActive(item.route);
          return (
            <NavLink
              key={item.route}
              to={item.route}
              title={item.label}
              className="flex items-center justify-center w-10 h-10 rounded-md transition-all"
              style={{
                color: active ? "var(--si-sidebar-active-text)" : "var(--si-sidebar-text)",
                backgroundColor: active ? "var(--si-sidebar-active-bg)" : "transparent",
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "rgba(239,138,70,0.12)";
                  (e.currentTarget as HTMLElement).style.color = "var(--si-sidebar-text-hover)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLElement).style.color = "var(--si-sidebar-text)";
                }
              }}
            >
              <Icon
                icon={active ? item.activeIcon : item.icon}
                width={19}
                className="flex-shrink-0"
              />
            </NavLink>
          );
        })}
      </nav>

      {/* Dark mode toggle */}
      <div className="py-2">
        <button
          onClick={toggleDark}
          className="flex items-center justify-center w-10 h-10 rounded-md transition-colors hover:bg-white/10"
          style={{ color: "var(--si-sidebar-text)" }}
          title={isDark ? "Switch to light mode" : "Switch to dark mode"}
        >
          <Icon icon={isDark ? "solar:sun-linear" : "solar:moon-linear"} width={17} className="flex-shrink-0" />
        </button>
      </div>

      {/* Bottom: user + settings dropdown */}
      <div className="border-t py-3 relative flex justify-center w-full" style={{ borderColor: "var(--si-sidebar-border)" }} ref={profileRef}>
        <button
          onClick={() => setProfileOpen((v) => !v)}
          className="flex items-center justify-center rounded-full hover:opacity-90 transition-opacity"
          title={name || "My Account"}
        >
          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-semibold flex-shrink-0" style={{ backgroundColor: "var(--si-primary)" }}>
            {initials}
          </div>
        </button>

        {profileOpen && (
          <div
            className="absolute bottom-2 left-full ml-2 w-56 rounded-lg border shadow-lg py-1 z-50"
            style={{ borderColor: "var(--si-sidebar-border)", backgroundColor: "var(--si-card-bg)" }}
          >
            <div className="px-3 py-2 border-b" style={{ borderColor: "var(--si-sidebar-border)" }}>
              <p className="text-xs font-semibold text-[--si-text-primary] truncate">{name || "My Account"}</p>
              {email && <p className="text-xs text-[--si-text-muted] truncate">{email}</p>}
            </div>
            <button
              onClick={() => { navigate("/si/settings?tab=credits"); setProfileOpen(false); }}
              className="w-full flex items-center justify-between gap-2 px-3 py-2 hover:bg-black/5 transition-colors"
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: credits.plan === "pro" ? "#6366F1" : "var(--si-text-secondary)" }}>
                <Icon icon={credits.plan === "pro" ? "solar:crown-bold" : credits.plan === "starter" ? "solar:rocket-bold" : "solar:star-outline"} width={12} />
                {PLAN_LABELS[credits.plan]} plan
              </span>
              <span className="text-xs" style={{ color: creditsLow ? "#EF4444" : "var(--si-text-muted)" }}>
                {remainingCredits.toLocaleString()} / {credits.total.toLocaleString()} credits
              </span>
            </button>
            <button
              onClick={() => { navigate("/si/settings"); setProfileOpen(false); }}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-[--si-text-secondary] hover:text-[--si-text-primary] hover:bg-black/5 transition-colors"
            >
              <Icon icon="solar:settings-linear" className="h-4 w-4" />
              Settings
            </button>
            <div className="border-t mt-1 pt-1" style={{ borderColor: "var(--si-sidebar-border)" }}>
              <button
                onClick={() => navigate("/sign-in")}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <Icon icon="solar:logout-2-linear" className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
