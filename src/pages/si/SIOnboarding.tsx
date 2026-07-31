import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "@iconify/react";
import { useUserProfileStore } from "@/lib/si/userProfileStore";
import type { ICPConfig, SignalType } from "@/lib/si/types";
import { SIGNAL_TYPES } from "@/lib/si/constants";
import { MOCK_ICP_RESULTS } from "@/lib/si/mockData";
import logoLight from "@/assets/Pristine Data AI Logo.svg";

const ACCOUNT_SUGGESTIONS = MOCK_ICP_RESULTS.map((a) => a.companyName);

// ─── Role category helper ────────────────────────────────────────────────────

function getRoleCategory(role: string): "sdr" | "ae" | "founder" {
  const lower = role.toLowerCase();
  if (lower.includes("sdr") || lower.includes("bdr") || lower.includes("high-volume") || lower.includes("outbound")) {
    return "sdr";
  }
  if (lower.includes("founder") || lower.includes("0 to 1") || lower.includes("0-to-1")) {
    return "founder";
  }
  return "ae";
}

// ─── ICP silent detection ────────────────────────────────────────────────────

function deriveICPFromCompany(industry: string, role: string): ICPConfig {
  const roleCategory = getRoleCategory(role);

  const industryMap: Record<string, Partial<ICPConfig>> = {
    "SaaS": {
      industries: ["SaaS", "Software"],
      employeeMin: 50,
      employeeMax: 1000,
      revenueMin: 5,
      revenueMax: 100,
      geographies: ["North America"],
      jobTitles: ["VP of Sales", "Head of Revenue", "CRO"],
      seniorityLevels: ["VP", "C-Suite", "Director"],
    },
    "Fintech": {
      industries: ["Fintech", "Financial Services"],
      employeeMin: 100,
      employeeMax: 2000,
      revenueMin: 10,
      revenueMax: 200,
      geographies: ["North America", "EMEA"],
      jobTitles: ["CFO", "Head of Finance", "VP Operations"],
      seniorityLevels: ["VP", "C-Suite"],
    },
    "Agency": {
      industries: ["Marketing", "Agency", "Professional Services"],
      employeeMin: 10,
      employeeMax: 500,
      revenueMin: 1,
      revenueMax: 50,
      geographies: ["North America"],
      jobTitles: ["CMO", "Head of Marketing", "Marketing Director"],
      seniorityLevels: ["VP", "Director", "C-Suite"],
    },
    "HealthTech": {
      industries: ["HealthTech", "Healthcare"],
      employeeMin: 50,
      employeeMax: 1000,
      revenueMin: 5,
      revenueMax: 100,
      geographies: ["North America"],
      jobTitles: ["CTO", "VP of Product", "Head of Clinical Operations"],
      seniorityLevels: ["VP", "C-Suite", "Director"],
    },
  };

  const base = industryMap[industry] ?? {
    industries: [industry].filter(Boolean),
    employeeMin: 50,
    employeeMax: 1000,
    revenueMin: 5,
    revenueMax: 100,
    geographies: ["North America"],
    jobTitles: ["VP of Sales", "Head of Revenue"],
    seniorityLevels: ["VP", "Director"],
  };

  if (roleCategory === "sdr") {
    return {
      ...base,
      employeeMin: 20,
      employeeMax: 500,
      seniorityLevels: ["Manager", "Director", "VP"],
    } as ICPConfig;
  }

  return base as ICPConfig;
}

// ─── Mock Enrichment ──────────────────────────────────────────────────────────

interface EnrichedCompany {
  companyName: string;
  industry: string;
  teamSize: string;
  location: string;
}

function mockEnrichDomain(domain: string): EnrichedCompany {
  const root = domain.split(".")[0] ?? domain;
  const companyName = root.charAt(0).toUpperCase() + root.slice(1);
  return {
    companyName,
    industry: "SaaS",
    teamSize: "51-200",
    location: "San Francisco, CA",
  };
}

// ─── Step Dots ────────────────────────────────────────────────────────────────

const STEP_LABELS = ["Account", "Your Profile", "Workspace"];

function StepIndicator({ step }: { step: number }) {
  return (
    <div className="flex items-center w-full max-w-xs">
      {STEP_LABELS.map((label, i) => {
        const n = i + 1;
        const isComplete = n < step;
        const isCurrent = n === step;
        return (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1.5 shrink-0">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${
                  isComplete || isCurrent
                    ? "bg-[#6366F1] text-white"
                    : "bg-white border-2 border-[#E5E7EB] text-[#9CA3AF]"
                }`}
              >
                {isComplete ? <Icon icon="solar:check-circle-bold" className="w-4 h-4" /> : n}
              </div>
              <span
                className={`text-[11px] font-medium whitespace-nowrap ${
                  isCurrent ? "text-[#111827]" : isComplete ? "text-[#6B7280]" : "text-[#9CA3AF]"
                }`}
              >
                {label}
              </span>
            </div>
            {n < STEP_LABELS.length && (
              <div
                className={`flex-1 h-px mx-2 mb-4 transition-colors ${
                  isComplete ? "bg-[#6366F1]" : "bg-[#E5E7EB]"
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ─── Split Layout ─────────────────────────────────────────────────────────────
// Left = white content panel. Right = dark indigo brand panel.

const DOT_GRID: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle, rgba(165,180,252,0.13) 1px, transparent 1px)",
  backgroundSize: "28px 28px",
};

interface SplitLayoutProps {
  children: React.ReactNode;          // left — form / content
  panel: React.ReactNode;             // right — brand hero
  panelTagline?: string;
  mobileTop?: React.ReactNode;        // shown above content on < md
}

function SplitLayout({ children, panel, panelTagline = "Your pipeline, before you ask.", mobileTop }: SplitLayoutProps) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row">

      {/* Mobile brand strip */}
      {mobileTop && (
        <div className="flex md:hidden" style={{ background: "#1E1B4B" }}>
          {mobileTop}
        </div>
      )}

      {/* Left — content */}
      <div className="flex-1 bg-white flex items-center justify-center px-6 py-10 md:py-0 order-first md:order-first">
        <div className="w-full max-w-md">
          {children}
        </div>
      </div>

      {/* Right — brand panel */}
      <div
        className="hidden md:flex md:w-[46%] flex-col justify-between px-12 py-10 relative overflow-hidden"
        style={{ background: "#1E1B4B" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0" style={DOT_GRID} />

        {/* Hero content + logo stacked together, centered */}
        <div className="relative z-10 flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-8 w-full">
            <img src={logoLight} alt="Pristine" className="h-8 w-auto" />
            {panel}
          </div>
        </div>

        {/* Tagline */}
        <p className="relative z-10 text-xs text-indigo-400 text-center">
          {panelTagline}
        </p>
      </div>

    </div>
  );
}

// ─── Step 1 — Email Capture ───────────────────────────────────────────────────

interface Step1Data {
  email: string;
  name: string;
  password: string;
  linkedin: string;
}

interface Step1Props {
  onSubmit: (data: Step1Data) => void;
}

const PERSONAL_DOMAINS = new Set([
  "gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com",
  "aol.com", "protonmail.com", "me.com", "live.com", "msn.com",
  "ymail.com", "googlemail.com", "mac.com",
]);

function isPersonalEmail(e: string): boolean {
  const domain = e.split("@")[1]?.toLowerCase() ?? "";
  return PERSONAL_DOMAINS.has(domain);
}

// ─── Panel Animation Components ───────────────────────────────────────────────

// Step 1 — Floating live signal cards

const LIVE_SIGNALS = [
  { domain: "salesforce.com", initials: "SF", color: "#0EA5E9", bg: "#EFF6FF", name: "Salesforce",  signal: "Hiring 12 SDRs",       icon: "solar:users-group-rounded-bold" },
  { domain: "hubspot.com",    initials: "HS", color: "#F97316", bg: "#FFF7ED", name: "HubSpot",     signal: "Series B · $120M",      icon: "solar:dollar-minimalistic-bold" },
  { domain: "linear.app",     initials: "LN", color: "#6366F1", bg: "#EEF2FF", name: "Linear",      signal: "New VP Sales hired",    icon: "solar:user-plus-rounded-bold" },
  { domain: "vercel.com",     initials: "VR", color: "#10B981", bg: "#ECFDF5", name: "Vercel",      signal: "Tech stack change",     icon: "solar:code-square-bold" },
  { domain: "figma.com",      initials: "FG", color: "#F43F5E", bg: "#FFF1F2", name: "Figma",       signal: "Headcount growing 40%", icon: "solar:graph-up-bold" },
  { domain: "notion.so",      initials: "NT", color: "#8B5CF6", bg: "#F5F3FF", name: "Notion",      signal: "Job posting surge",     icon: "solar:bolt-bold" },
];

const CARD_H  = 64;   // px — fixed card height
const CARD_GAP = 10;  // px — gap between cards
const SLOT     = CARD_H + CARD_GAP; // total vertical space per card
const VISIBLE_CARDS = 5;

function FloatingSignalFeed() {
  // Double the list so the loop is seamless
  const doubled = [...LIVE_SIGNALS, ...LIVE_SIGNALS];
  const loopDistance = LIVE_SIGNALS.length * SLOT; // translate distance for one full cycle
  const duration = LIVE_SIGNALS.length * 2.4;      // seconds — one card every 2.4s

  return (
    <div
      className="w-full overflow-hidden relative"
      style={{ height: VISIBLE_CARDS * SLOT - CARD_GAP }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-4 z-10"
        style={{ background: "linear-gradient(to bottom, rgba(30,27,75,0.5), transparent)" }} />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-4 z-10"
        style={{ background: "linear-gradient(to top, rgba(30,27,75,0.5), transparent)" }} />
      <style>{`
        @keyframes ticker {
          0%   { transform: translateY(0); }
          100% { transform: translateY(-${loopDistance}px); }
        }
      `}</style>

      <div
        className="flex flex-col"
        style={{
          gap: CARD_GAP,
          animation: `ticker ${duration}s linear infinite`,
        }}
      >
        {doubled.map((s, i) => (
          <div
            key={i}
            className="flex items-center gap-3 bg-white/10 border border-white/15 rounded-xl px-3 shrink-0"
            style={{ height: CARD_H }}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 overflow-hidden bg-white"
              style={{ color: s.color }}
            >
              <img
                src={`https://logo.clearbit.com/${s.domain}`}
                alt={s.name}
                className="w-full h-full object-contain p-1"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  if (e.currentTarget.parentElement) {
                    e.currentTarget.parentElement.style.background = s.bg;
                    e.currentTarget.parentElement.textContent = s.initials;
                  }
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-white truncate">{s.name}</p>
              <p className="text-[11px] text-indigo-300 truncate">{s.signal}</p>
            </div>
            <Icon icon={s.icon} className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── 6-box OTP input ──────────────────────────────────────────────────────────

interface OtpBoxesProps {
  value: string[];
  onChange: (next: string[]) => void;
}

function OtpBoxes({ value, onChange }: OtpBoxesProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  function setDigit(i: number, raw: string) {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...value];
    next[i] = digit;
    onChange(next);
    if (digit && i < value.length - 1) refs.current[i + 1]?.focus();
  }

  function handleKeyDown(i: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !value[i] && i > 0) {
      refs.current[i - 1]?.focus();
    }
  }

  return (
    <div className="flex items-center gap-2">
      {value.map((digit, i) => (
        <input
          key={i}
          ref={(el) => (refs.current[i] = el)}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          autoFocus={i === 0}
          onChange={(e) => setDigit(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          className="w-11 h-12 text-center text-lg font-semibold border border-[#E5E7EB] rounded-lg text-[#111827] focus:outline-none focus:border-[#6366F1] transition-colors"
        />
      ))}
    </div>
  );
}

function Step1Email({ onSubmit }: Step1Props) {
  const [email, setEmail]         = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName]   = useState("");
  const [password, setPassword]   = useState("");
  const [linkedin, setLinkedin]   = useState("");
  const [showPw, setShowPw]       = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showOtp, setShowOtp]     = useState(false);
  const [otp, setOtp]             = useState<string[]>(Array(6).fill(""));
  const [justResent, setJustResent] = useState(false);

  const emailValid   = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  const nameValid    = firstName.trim().length > 0 && lastName.trim().length > 0;
  const passwordValid = password.length >= 8;
  const canSubmit    = emailValid && nameValid && passwordValid;
  const otpComplete  = otp.every((d) => d !== "");

  const emailError    = submitted && !emailValid    ? "Enter a valid work email." : submitted && isPersonalEmail(email) ? "Use your work email." : "";
  const nameError     = submitted && !nameValid     ? "First and last name are required." : "";
  const passwordError = submitted && !passwordValid ? "At least 8 characters." : "";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!showOtp) {
      setSubmitted(true);
      if (!canSubmit || isPersonalEmail(email)) return;
      setShowOtp(true);
      return;
    }
    if (!otpComplete) return;
    onSubmit({ email, name: `${firstName.trim()} ${lastName.trim()}`.trim(), password, linkedin: linkedin.trim() });
  }

  function handleResend() {
    setJustResent(true);
    setTimeout(() => setJustResent(false), 2000);
  }

  function handleUseDifferentEmail() {
    setShowOtp(false);
    setOtp(Array(6).fill(""));
  }

  const panel = (
    <div className="flex flex-col items-center gap-6 w-full max-w-[280px]">
      <div className="flex flex-col gap-1.5 text-center">
        <h2 className="text-[2rem] font-bold text-white leading-tight">
          Live signals.<br />Right now.
        </h2>
        <p className="text-xs text-indigo-300">Accounts matching your ICP — already moving</p>
      </div>
      <FloatingSignalFeed />
    </div>
  );

  const mobileTop = (
    <div className="w-full flex items-center justify-between px-6 py-4">
      <img src={logoLight} alt="Pristine" className="h-6 w-auto" />
      <StepIndicator step={1} />
    </div>
  );

  return (
    <SplitLayout panel={panel} mobileTop={mobileTop}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-1">
          <StepIndicator step={1} />
          <h1 className="text-2xl font-semibold text-[#0F0F0F] mt-3">Create your account</h1>
          <p className="text-sm text-[#6B7280]">Start finding pipeline in under 2 minutes</p>
        </div>

        {/* Work email */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-medium text-[#374151]">Work email</label>
          <input
            id="email"
            type="email"
            value={email}
            disabled={showOtp}
            onChange={(e) => { setEmail(e.target.value); setSubmitted(false); }}
            placeholder="you@company.com"
            autoFocus={!showOtp}
            className={`border rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none transition-colors disabled:bg-[#F9FAFB] disabled:text-[#6B7280] ${
              emailError ? "border-red-400 focus:border-red-400" : "border-[#E5E7EB] focus:border-[#6366F1]"
            }`}
          />
          {emailError && <p className="text-xs text-red-500">{emailError}</p>}
        </div>

        {/* First / Last name */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="firstName" className="text-sm font-medium text-[#374151]">First name</label>
            <input
              id="firstName"
              type="text"
              value={firstName}
              disabled={showOtp}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="Alex"
              className={`border rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none transition-colors disabled:bg-[#F9FAFB] disabled:text-[#6B7280] ${
                nameError ? "border-red-400 focus:border-red-400" : "border-[#E5E7EB] focus:border-[#6366F1]"
              }`}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="lastName" className="text-sm font-medium text-[#374151]">Last name</label>
            <input
              id="lastName"
              type="text"
              value={lastName}
              disabled={showOtp}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Smith"
              className={`border rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none transition-colors disabled:bg-[#F9FAFB] disabled:text-[#6B7280] ${
                nameError ? "border-red-400 focus:border-red-400" : "border-[#E5E7EB] focus:border-[#6366F1]"
              }`}
            />
          </div>
          {nameError && <p className="text-xs text-red-500 col-span-2">{nameError}</p>}
        </div>

        {/* LinkedIn — optional */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="linkedin" className="text-sm font-medium text-[#374151]">LinkedIn URL</label>
            <span className="text-xs text-[#9CA3AF]">Optional</span>
          </div>
          <div className="relative">
            <Icon icon="solar:linkedin-bold" className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#9CA3AF]" />
            <input
              id="linkedin"
              type="url"
              value={linkedin}
              disabled={showOtp}
              onChange={(e) => setLinkedin(e.target.value)}
              placeholder="linkedin.com/in/yourname"
              className="w-full border border-[#E5E7EB] rounded-lg pl-9 pr-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#6366F1] transition-colors disabled:bg-[#F9FAFB] disabled:text-[#6B7280]"
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-medium text-[#374151]">Password</label>
          <div className="relative">
            <input
              id="password"
              type={showPw ? "text" : "password"}
              value={password}
              disabled={showOtp}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 8 characters"
              className={`w-full border rounded-lg px-3 py-2.5 pr-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none transition-colors disabled:bg-[#F9FAFB] disabled:text-[#6B7280] ${
                passwordError ? "border-red-400 focus:border-red-400" : "border-[#E5E7EB] focus:border-[#6366F1]"
              }`}
            />
            <button
              type="button"
              disabled={showOtp}
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-[#6B7280] disabled:hover:text-[#9CA3AF]"
            >
              <Icon icon={showPw ? "solar:eye-closed-linear" : "solar:eye-linear"} className="w-4 h-4" />
            </button>
          </div>
          {passwordError && <p className="text-xs text-red-500">{passwordError}</p>}
        </div>

        {/* OTP — appears after Create account is submitted */}
        {showOtp && (
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-1.5 text-xs text-[#166534]">
              <Icon icon="solar:check-circle-bold" className="w-4 h-4 text-[#22C55E]" />
              Code sent to <span className="font-medium">{email}</span>
            </p>
            <OtpBoxes value={otp} onChange={setOtp} />
            <p className="text-xs text-[#6B7280]">
              <button type="button" onClick={handleResend} className="text-[#6366F1] font-medium hover:underline">
                {justResent ? "Code resent!" : "Resend code"}
              </button>
              {" · "}
              <button type="button" onClick={handleUseDifferentEmail} className="text-[#6366F1] font-medium hover:underline">
                Use a different email
              </button>
            </p>
          </div>
        )}

        <div className="flex flex-col gap-3 pt-1">
          <button
            type="submit"
            disabled={showOtp && !otpComplete}
            className="w-full rounded-full bg-[#6366F1] text-white px-6 py-3 text-sm font-semibold hover:bg-[#4F46E5] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {showOtp ? "Verify & continue" : "Create account"}
          </button>
          <p className="text-center text-xs text-[#6B7280]">
            Already have an account?{" "}
            <a href="/sign-in" className="text-[#6366F1] font-medium hover:underline">Sign in</a>
          </p>
        </div>
      </form>
    </SplitLayout>
  );
}

// ─── Role types (shared by Step 2 and wizard) ────────────────────────────────

type RoleId = "ae" | "sdr" | "founder";

interface RoleOption {
  id: RoleId;
  icon: string;
  label: string;
  sublabel: string;
}

const ROLE_OPTIONS: RoleOption[] = [
  {
    id: "ae",
    icon: "solar:user-check-rounded-linear",
    label: "Named accounts",
    sublabel: "Senior AE / AM",
  },
  {
    id: "sdr",
    icon: "solar:users-group-rounded-linear",
    label: "High-volume outbound",
    sublabel: "SDR, BDR, Demand Gen",
  },
  {
    id: "founder",
    icon: "solar:rocket-linear",
    label: "Founder doing sales",
    sublabel: "0 to 1, all hats",
  },
];

// ─── Step 2 — Company Discovery Confirmation (split-screen) ──────────────────

function ICPChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4338CA]">
      {label}
    </span>
  );
}

// Animates a number from 0 to `target` over `duration` ms
function useCountUp(target: number, duration = 1400, decimals = 0): string {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let start: number | null = null;
    let raf: number;
    function step(ts: number) {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(eased * target);
      if (progress < 1) raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return value.toFixed(decimals);
}

interface StatProps { value: number; label: string; suffix?: string; decimals?: number }

function AnimatedStat({ value, label, suffix = "", decimals = 0 }: StatProps) {
  const displayed = useCountUp(value, 1400, decimals);
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="text-4xl font-bold text-white tabular-nums tracking-tight">
        {displayed}{suffix}
      </span>
      <span className="text-xs text-indigo-300 text-center leading-snug">{label}</span>
    </div>
  );
}

interface Step2DiscoveryProps {
  enriched: EnrichedCompany;
  icp: ICPConfig;
  onContinue: (
    role: RoleId,
    accounts: string[],
    signals: SignalType[],
    workspaceName: string,
    defaultWatchContext: string
  ) => void;
}

const STEP2_SIGNAL_KEYS: SignalType[] = ["new_funding", "hiring_surge", "tech_change", "job_posting"];

const CONTENT_COVERAGE: Array<{ category: string; status: "Covered" | "Needs attention" }> = [
  { category: "Product", status: "Covered" },
  { category: "Marketing", status: "Covered" },
  { category: "Sales", status: "Needs attention" },
];

function ContentCoverageCard() {
  return (
    <div className="w-full max-w-[280px] flex flex-col gap-2.5">
      <div className="rounded-xl bg-white/10 border border-white/15 px-4 py-3.5 flex flex-col gap-2.5">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-300">
          Content Coverage
        </span>
        <div className="flex flex-col gap-2">
          {CONTENT_COVERAGE.map((row) => (
            <div key={row.category} className="flex items-center justify-between">
              <span className="text-sm text-white">{row.category}</span>
              <span
                className={`text-xs font-medium ${
                  row.status === "Covered" ? "text-emerald-400" : "text-amber-400"
                }`}
              >
                {row.status}
              </span>
            </div>
          ))}
        </div>
      </div>
      <p className="text-[11px] text-indigo-400 text-center leading-snug">
        Sales playbooks and pitch decks live behind your login, not your website. Add them anytime to sharpen Co-pilot's prep.
      </p>
    </div>
  );
}

// Shared right-panel content for Step 2 (Your Profile) and Step 3 (Workspace) —
// same "we did the work already" framing, different stat value.
function DiscoveryPanel({ statValue }: { statValue: number }) {
  return (
    <div className="flex flex-col items-center gap-6 text-center w-full">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-[2rem] font-bold text-white leading-tight">
          We did your<br />homework.
        </h2>
        <p className="text-xs text-indigo-400">Before you clicked anything.</p>
      </div>

      <div className="relative flex items-center justify-center w-full" style={{ height: 120 }}>
        <AnimatedStat value={statValue} label="Leads scanned" />
      </div>

      <ContentCoverageCard />
    </div>
  );
}

function DiscoveryMobileStat({ statValue }: { statValue: number }) {
  return (
    <div className="w-full flex items-center justify-center px-6 py-4">
      <AnimatedStat value={statValue} label="Leads scanned" />
    </div>
  );
}

function Step2Discovery({ enriched, icp, onContinue }: Step2DiscoveryProps) {
  const [selectedRole, setSelectedRole] = useState<RoleId | null>(null);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [signals, setSignals] = useState<SignalType[]>(STEP2_SIGNAL_KEYS);
  const [workspaceName, setWorkspaceName] = useState(enriched.companyName);
  const [defaultWatchContext, setDefaultWatchContext] = useState("");
  // TODO: Replace mock stats with real enrichment API response
  const companySummary = [
    enriched.companyName,
    enriched.industry,
    `${enriched.teamSize} employees`,
    enriched.location,
  ].join(", ");

  const suggestions = inputValue.trim()
    ? ACCOUNT_SUGGESTIONS.filter(
        (name) =>
          name.toLowerCase().includes(inputValue.trim().toLowerCase()) &&
          !accounts.includes(name)
      ).slice(0, 6)
    : [];

  function addAccount(name: string) {
    const trimmed = name.trim();
    if (!trimmed || accounts.includes(trimmed) || accounts.length >= 20) return;
    setAccounts((prev) => [...prev, trimmed]);
    setInputValue("");
    setShowSuggestions(false);
  }

  function handleAccountKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault();
    addAccount(inputValue);
  }

  function removeAccount(name: string) {
    setAccounts((prev) => prev.filter((a) => a !== name));
  }

  function toggleSignal(key: SignalType) {
    setSignals((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  const panel = <DiscoveryPanel statValue={30234} />;
  const mobileTop = <DiscoveryMobileStat statValue={30234} />;

  return (
    <SplitLayout
      panel={panel}
      mobileTop={mobileTop}
      panelTagline="We started working before you signed up."
    >
      <div className="flex flex-col gap-6">
        <StepIndicator step={2} />

        {/* Status pill */}
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-xs font-medium text-[#166534] self-start">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          Pristine found your company
        </span>

        <h1 className="text-2xl font-semibold text-[#0F0F0F] -mt-1">
          Here's what we found.
        </h1>

        {/* Company summary */}
        <div className="flex items-center gap-1.5 flex-wrap -mt-2">
          <p className="text-sm text-[#6B7280]">{companySummary}</p>
          <button
            type="button"
            className="inline-flex items-center gap-1 text-xs text-[#6366F1] hover:underline shrink-0"
            onClick={() => {/* TODO: inline edit */}}
          >
            <Icon icon="solar:pen-2-linear" className="w-3 h-3" />
            Edit
          </button>
        </div>

        {/* ICP container */}
        <div className="rounded-xl border border-[#E5E7EB] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">Your ICP</span>
            <button type="button" className="text-xs text-[#6366F1] hover:underline" onClick={() => {/* TODO */}}>
              Edit
            </button>
          </div>
          <div className="grid grid-cols-2 gap-y-3 gap-x-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9CA3AF]">Industry</span>
              <div className="flex flex-wrap gap-1">
                {(icp.industries ?? []).slice(0, 2).map((v) => <ICPChip key={v} label={v} />)}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9CA3AF]">Company size</span>
              <div className="flex flex-wrap gap-1">
                <ICPChip label={`${icp.employeeMin ?? 50}–${icp.employeeMax ?? 1000}`} />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9CA3AF]">Geography</span>
              <div className="flex flex-wrap gap-1">
                {(icp.geographies ?? []).slice(0, 1).map((v) => <ICPChip key={v} label={v} />)}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[11px] text-[#9CA3AF]">Job titles</span>
              <div className="flex flex-wrap gap-1">
                {(icp.jobTitles ?? []).slice(0, 2).map((v) => <ICPChip key={v} label={v} />)}
              </div>
            </div>
          </div>
        </div>

        {/* Name */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="workspaceName" className="text-sm font-medium text-[#374151]">Name</label>
          <input
            id="workspaceName"
            type="text"
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            placeholder={enriched.companyName}
            className="border border-[#E5E7EB] rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#6366F1] transition-colors"
          />
        </div>

        {/* Default watch context */}
        <div className="flex flex-col gap-1.5">
          <label htmlFor="defaultWatchContext" className="text-sm font-medium text-[#374151]">Default watch context</label>
          <textarea
            id="defaultWatchContext"
            value={defaultWatchContext}
            onChange={(e) => setDefaultWatchContext(e.target.value)}
            placeholder="Describe what a relevant signal looks like for this list…"
            rows={3}
            className="border border-[#E5E7EB] rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#6366F1] transition-colors resize-none"
          />
        </div>

        {/* Accounts + Signals container */}
        <div className="rounded-xl border border-[#E5E7EB] p-4 flex flex-col gap-4">
          {/* Target Accounts */}
          <div className="flex flex-col gap-2 relative">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">Target accounts</span>
              <span className="text-xs text-[#9CA3AF]">{accounts.length}/20</span>
            </div>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => { setInputValue(e.target.value); setShowSuggestions(true); }}
              onKeyDown={handleAccountKeyDown}
              onFocus={() => setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 120)}
              placeholder='Type a company name — e.g. "Clari"'
              className="border border-[#E5E7EB] rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#6366F1] transition-colors"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="absolute top-[68px] left-0 right-0 z-10 bg-white border border-[#E5E7EB] rounded-lg shadow-lg overflow-hidden">
                {suggestions.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => addAccount(name)}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#111827] hover:bg-[#F3F4F6] transition-colors text-left"
                  >
                    <Icon icon="solar:buildings-2-bold" className="w-4 h-4 text-[#9CA3AF]" />
                    {name}
                  </button>
                ))}
              </div>
            )}
            {accounts.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-1">
                {accounts.map((account) => (
                  <span
                    key={account}
                    className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full bg-[#F3F4F6] text-xs font-medium text-[#374151]"
                  >
                    {account}
                    <button
                      type="button"
                      onClick={() => removeAccount(account)}
                      className="flex items-center justify-center hover:text-[#6B7280] transition-colors"
                      aria-label={`Remove ${account}`}
                    >
                      <Icon icon="solar:close-circle-bold" className="w-3.5 h-3.5 text-[#9CA3AF]" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="h-px bg-[#F3F4F6]" />

          {/* Signals */}
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">Signals you care about</span>
            <div className="grid grid-cols-2 gap-2">
              {STEP2_SIGNAL_KEYS.map((key) => {
                const checked = signals.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${
                      checked ? "border-[#6366F1] bg-[#EEF2FF] text-[#4F46E5]" : "border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSignal(key)}
                      className="w-3.5 h-3.5 rounded accent-[#6366F1]"
                    />
                    <span className="truncate">{SIGNAL_TYPES[key].label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Role selection */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">How do you sell?</span>
          <div className="grid grid-cols-3 gap-2">
            {ROLE_OPTIONS.map((opt) => {
              const isSelected = selectedRole === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedRole(opt.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 px-2 py-3 text-center transition-all ${
                    isSelected ? "border-[#6366F1] bg-indigo-50" : "border-[#E5E7EB] bg-white hover:border-[#A5B4FC]"
                  }`}
                >
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected ? "bg-[#EEF2FF]" : "bg-[#F3F4F6]"}`}>
                    <Icon icon={opt.icon} className={`w-4 h-4 ${isSelected ? "text-[#6366F1]" : "text-[#6B7280]"}`} />
                  </span>
                  <div>
                    <p className={`text-xs font-semibold leading-tight ${isSelected ? "text-[#4338CA]" : "text-[#111827]"}`}>
                      {opt.label}
                    </p>
                    <p className="text-[10px] text-[#9CA3AF] mt-0.5 leading-tight">{opt.sublabel}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={() => selectedRole && onContinue(selectedRole, accounts, signals, workspaceName.trim(), defaultWatchContext.trim())}
            disabled={!selectedRole}
            className="w-full rounded-full bg-[#6366F1] text-white px-6 py-3 text-sm font-semibold hover:bg-[#4F46E5] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Looks right, let's continue
          </button>
          <p className="text-center text-xs text-[#9CA3AF]">
            You can edit all of this later in your settings.
          </p>
        </div>
      </div>
    </SplitLayout>
  );
}

// ─── Step 3 — Workspace (channels + preferences) ─────────────────────────────

type ChannelId = "slack" | "whatsapp" | "teams";
type ChannelStatus = "idle" | "configuring" | "connected";

interface ChannelMeta {
  id: ChannelId;
  name: string;
  icon: string;
  idLabel: string;
  idPlaceholder: string;
  tip: string;
}

const CHANNELS: ChannelMeta[] = [
  {
    id: "slack",
    name: "Slack",
    icon: "logos:slack-icon",
    idLabel: "Slack Channel ID",
    idPlaceholder: "e.g. C0BAQ87HQTS",
    tip: "In Slack, right-click any channel → View channel details → copy the Channel ID at the bottom.",
  },
  {
    id: "whatsapp",
    name: "WhatsApp",
    icon: "logos:whatsapp-icon",
    idLabel: "WhatsApp Business number",
    idPlaceholder: "e.g. +1 415 555 0100",
    tip: "Use the WhatsApp Business number signal alerts should be sent from.",
  },
  {
    id: "teams",
    name: "Teams",
    icon: "logos:microsoft-teams",
    idLabel: "Teams Channel ID",
    idPlaceholder: "e.g. 19:abc123@thread.tacv2",
    tip: "In Teams, open the channel → ⋯ → Get link to channel → copy the ID from the link.",
  },
];

const POLL_FREQUENCY_OPTIONS = ["Real-time", "Hourly", "Daily", "Weekly"];
const SIGNAL_INTENSITY_OPTIONS = ["Focused", "Balanced", "Broad"];
const DELIVERY_MODE_OPTIONS = ["Immediate", "Batched"];
const DIGEST_FREQUENCY_OPTIONS = ["Off", "Daily", "Weekly"];

interface WorkspaceSignalType {
  id: string;
  label: string;
  description: string;
}

const WORKSPACE_SIGNAL_TYPES: WorkspaceSignalType[] = [
  { id: "hiring_headcount", label: "Hiring & headcount", description: "New jobs, hiring surges, layoffs, team growth" },
  { id: "company_news", label: "Company news", description: "Product launches, partnerships, press coverage" },
  { id: "funding_investment", label: "Funding & investment", description: "Funding rounds, investors, valuation news" },
  { id: "leadership_changes", label: "Leadership & exec changes", description: "CEO, CTO, or leadership moves" },
  { id: "website_careers", label: "Website & careers changes", description: "Meaningful changes on careers or company site" },
  { id: "buyer_intent", label: "Buyer intent", description: "Bombora intent surges and topic matches from news, hiring, and web research" },
];

function FieldSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium text-[#374151]">{label}</label>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full appearance-none border border-[#E5E7EB] rounded-lg px-3 py-2.5 pr-9 text-sm text-[#111827] bg-white focus:outline-none focus:border-[#6366F1] transition-colors"
        >
          {options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
        </select>
        <Icon icon="solar:alt-arrow-down-linear" className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#9CA3AF] pointer-events-none" />
      </div>
    </div>
  );
}

export interface WorkspaceStepData {
  connectedChannels: Partial<Record<ChannelId, string>>;
  pollFrequency: string;
  signalIntensity: string;
  deliveryMode: string;
  digestFrequency: string;
  monitoredSignalIds: string[];
}

interface Step3WorkspaceProps {
  onContinue: (data: WorkspaceStepData) => void;
}

function Step3Workspace({ onContinue }: Step3WorkspaceProps) {
  const [status, setStatus] = useState<Record<ChannelId, ChannelStatus>>({ slack: "idle", whatsapp: "idle", teams: "idle" });
  const [channelValues, setChannelValues] = useState<Record<ChannelId, string>>({ slack: "", whatsapp: "", teams: "" });
  const [openChannel, setOpenChannel] = useState<ChannelId | null>(null);
  const [pollFrequency, setPollFrequency] = useState("Daily");
  const [signalIntensity, setSignalIntensity] = useState("Balanced");
  const [deliveryMode, setDeliveryMode] = useState("Immediate");
  const [digestFrequency, setDigestFrequency] = useState("Daily");
  const [monitoredSignalIds, setMonitoredSignalIds] = useState<string[]>(WORKSPACE_SIGNAL_TYPES.map((s) => s.id));

  function startConfiguring(id: ChannelId) {
    if (status[id] === "connected") return;
    setOpenChannel(id);
    setStatus((prev) => ({ ...prev, [id]: "configuring" }));
  }

  function connectChannel(id: ChannelId) {
    const value = channelValues[id].trim();
    if (!value) return;
    setStatus((prev) => ({ ...prev, [id]: "connected" }));
    setOpenChannel(null);
  }

  function toggleSignal(id: string) {
    setMonitoredSignalIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  function handleContinue() {
    const connectedChannels: Partial<Record<ChannelId, string>> = {};
    CHANNELS.forEach((c) => {
      if (status[c.id] === "connected") connectedChannels[c.id] = channelValues[c.id].trim();
    });
    onContinue({ connectedChannels, pollFrequency, signalIntensity, deliveryMode, digestFrequency, monitoredSignalIds });
  }

  const openMeta = openChannel ? CHANNELS.find((c) => c.id === openChannel) : null;

  return (
    <SplitLayout
      panel={<DiscoveryPanel statValue={24071} />}
      mobileTop={<DiscoveryMobileStat statValue={24071} />}
      panelTagline="We started working before you signed up."
    >
      <div className="flex flex-col gap-6">
        <StepIndicator step={3} />

        <h1 className="text-2xl font-semibold text-[#0F0F0F] -mt-1">
          Set up your workspace
        </h1>

        {/* Connect your channels */}
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">
            <Icon icon="solar:link-linear" className="w-3 h-3" />
            Connect your channels
          </span>
          <div className="grid grid-cols-3 gap-2">
            {CHANNELS.map((c) => {
              const s = status[c.id];
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => startConfiguring(c.id)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 px-2 py-4 text-center transition-all ${
                    openChannel === c.id ? "border-[#6366F1]" : "border-[#E5E7EB] hover:border-[#A5B4FC]"
                  }`}
                >
                  <span className="w-10 h-10 rounded-xl bg-white border border-[#F3F4F6] flex items-center justify-center shadow-sm">
                    <Icon icon={c.icon} className="w-5 h-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#111827]">{c.name}</p>
                    {s === "connected" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#22C55E]">
                        <Icon icon="solar:check-circle-bold" className="w-3 h-3" />
                        Connected
                      </span>
                    ) : s === "configuring" ? (
                      <span className="text-xs font-medium text-[#22C55E]">Configuring</span>
                    ) : (
                      <span className="text-xs font-medium text-[#6366F1]">Connect →</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Inline configure panel */}
          {openMeta && (
            <div className="rounded-xl border border-[#E0E7FF] bg-[#F5F3FF] p-4 flex flex-col gap-3 mt-1">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-white border border-[#F3F4F6] flex items-center justify-center shrink-0">
                  <Icon icon={openMeta.icon} className="w-4 h-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#111827]">{openMeta.idLabel}</p>
                  <p className="text-xs text-[#6B7280]">Signal alerts will be posted to this channel</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={channelValues[openMeta.id]}
                  onChange={(e) => setChannelValues((prev) => ({ ...prev, [openMeta.id]: e.target.value }))}
                  placeholder={openMeta.idPlaceholder}
                  className="flex-1 border border-[#E5E7EB] rounded-lg px-3 py-2.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#6366F1] transition-colors bg-white font-mono"
                />
                <button
                  type="button"
                  onClick={() => connectChannel(openMeta.id)}
                  className="shrink-0 rounded-lg bg-[#111827] text-white px-4 py-2.5 text-sm font-semibold hover:bg-[#1F2937] transition-colors"
                >
                  Connect
                </button>
              </div>
              <p className="flex items-start gap-1.5 text-xs text-[#6B7280]">
                <Icon icon="solar:clock-circle-linear" className="w-3.5 h-3.5 mt-px shrink-0" />
                {openMeta.tip}
              </p>
            </div>
          )}
        </div>

        {/* Preferences */}
        <FieldSelect label="Poll frequency" value={pollFrequency} options={POLL_FREQUENCY_OPTIONS} onChange={setPollFrequency} />
        <FieldSelect label="Signal intensity" value={signalIntensity} options={SIGNAL_INTENSITY_OPTIONS} onChange={setSignalIntensity} />
        <FieldSelect label="Delivery mode" value={deliveryMode} options={DELIVERY_MODE_OPTIONS} onChange={setDeliveryMode} />
        <FieldSelect label="Digest frequency" value={digestFrequency} options={DIGEST_FREQUENCY_OPTIONS} onChange={setDigestFrequency} />

        {/* Signal types to monitor */}
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-[#9CA3AF]">Signal types to monitor</span>
          <div className="grid grid-cols-2 gap-2">
            {WORKSPACE_SIGNAL_TYPES.map((sig) => {
              const checked = monitoredSignalIds.includes(sig.id);
              return (
                <label
                  key={sig.id}
                  className={`flex items-start gap-2 px-3 py-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                    checked ? "border-[#6366F1] bg-[#EEF2FF]" : "border-[#E5E7EB] hover:bg-[#F9FAFB]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSignal(sig.id)}
                    className="w-3.5 h-3.5 mt-0.5 rounded accent-[#6366F1] shrink-0"
                  />
                  <span className="flex flex-col min-w-0">
                    <span className={`text-sm font-semibold ${checked ? "text-[#4338CA]" : "text-[#111827]"}`}>{sig.label}</span>
                    <span className="text-xs text-[#9CA3AF] leading-snug">{sig.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        {/* CTA */}
        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={handleContinue}
            className="w-full rounded-full bg-[#6366F1] text-white px-6 py-3 text-sm font-semibold hover:bg-[#4F46E5] transition-colors"
          >
            Continue
          </button>
          <p className="text-center text-xs text-[#9CA3AF]">
            You can edit all of this later in your settings.
          </p>
        </div>
      </div>
    </SplitLayout>
  );
}

// ─── Step 4 — Loading Screen ──────────────────────────────────────────────────

const FINAL_MESSAGES = [
  "Reading your website...",
  "Building your ICP...",
  "Finding accounts with active signals...",
  "Preparing your first playbook...",
  "Your workspace is ready.",
];

interface Step4Props {
  role: RoleId;
  workspaceName: string;
  onDone: () => void;
}

const COVERAGE_DOCS = ["Product Features", "Solution Overview", "Customer Success Stories", "Thought Leadership"];
const COVERAGE_DOC_STYLES = [
  "bg-amber-50 text-amber-700",
  "bg-amber-50 text-amber-700",
  "bg-rose-50 text-rose-700",
  "bg-rose-50 text-rose-700",
];

function CoveragePreviewCard({ workspaceName }: { workspaceName: string }) {
  return (
    <div className="w-full rounded-xl border border-[#E5E7EB] bg-white p-4 flex flex-col gap-3 text-left">
      <div className="flex items-start gap-2.5">
        <Icon icon="solar:document-text-linear" className="w-4 h-4 text-[#6B7280] mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-semibold text-[#111827]">Coverage preview</p>
          <p className="text-xs text-[#6B7280] mt-0.5">
            4 documents may have limited public data — generation continues in the background
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        {COVERAGE_DOCS.map((doc, i) => (
          <span
            key={doc}
            className={`inline-flex w-fit items-center px-2.5 py-1 rounded-full text-xs font-medium ${COVERAGE_DOC_STYLES[i]}`}
          >
            {workspaceName} {doc}
          </span>
        ))}
      </div>
      <p className="text-xs text-[#9CA3AF]">
        Track live progress in <span className="font-semibold text-[#374151]">Content IQ</span> after you enter.
      </p>
    </div>
  );
}

// ─── Confetti ─────────────────────────────────────────────────────────────────

const CONFETTI_COLORS = ["#6366F1", "#818CF8", "#A5B4FC", "#10B981", "#34D399", "#FCD34D"];
const CONFETTI_COUNT = 56;

function ConfettiBurst({ show }: { show: boolean }) {
  if (!show) return null;
  const particles = Array.from({ length: CONFETTI_COUNT }, (_, i) => ({
    id: i,
    x: 10 + Math.random() * 80,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    w: 4 + Math.random() * 5,
    h: Math.random() > 0.5 ? 3 + Math.random() * 3 : 5 + Math.random() * 5,
    round: Math.random() > 0.6,
    delay: Math.random() * 0.5,
    dur: 1.4 + Math.random() * 1.2,
    rot: Math.random() * 800 - 400,
    drift: (Math.random() - 0.5) * 80,
  }));

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 50 }}>
      <style>{`
        @keyframes cf {
          0%   { transform: translate(0, -20px) rotate(0deg) scale(1); opacity: 1; }
          70%  { opacity: 1; }
          100% { transform: translate(var(--dx), 110vh) rotate(var(--rot)) scale(0.6); opacity: 0; }
        }
      `}</style>
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: "-20px",
            width: p.w,
            height: p.h,
            borderRadius: p.round ? "50%" : 2,
            backgroundColor: p.color,
            "--rot": `${p.rot}deg`,
            "--dx": `${p.drift}px`,
            animation: `cf ${p.dur}s cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay}s forwards`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

// ─── Step 4 Loading ───────────────────────────────────────────────────────────

function Step4Loading({ role, workspaceName, onDone }: Step4Props) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [textVisible, setTextVisible] = useState(true);
  const [complete, setComplete] = useState(false);
  const [showButton, setShowButton] = useState(false);

  void role;

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];

    // Each transition: fade out → swap → fade in
    const transitions = [700, 1500, 2300, 3000];
    transitions.forEach((t, i) => {
      timers.push(setTimeout(() => {
        setTextVisible(false);
        timers.push(setTimeout(() => {
          setMsgIndex(i + 1);
          setTextVisible(true);
        }, 220));
      }, t));
    });

    timers.push(setTimeout(() => setComplete(true), 3400));
    timers.push(setTimeout(() => setShowButton(true), 3900));
    return () => timers.forEach(clearTimeout);
  }, []);

  const isReady = msgIndex === FINAL_MESSAGES.length - 1 && complete;

  return (
    <>
      <ConfettiBurst show={showButton} />

      <div className="min-h-screen bg-[#F8F8FA] flex flex-col items-center justify-center px-6">
        <div className="flex flex-col items-center gap-10 w-full max-w-md text-center">

          {/* Icon — hero, no box, glow via shadow */}
          <div
            className={`transition-all duration-700 ${isReady ? "scale-110" : "scale-100"}`}
            style={{
              filter: isReady
                ? "drop-shadow(0 0 24px rgba(99,102,241,0.45))"
                : "drop-shadow(0 0 8px rgba(99,102,241,0.2))",
            }}
          >
            <Icon
              icon={isReady ? "solar:verified-check-bold" : "solar:magic-stick-3-bold"}
              className={`w-16 h-16 transition-all duration-500 ${
                isReady ? "text-[#6366F1]" : "text-[#6366F1] animate-pulse"
              }`}
            />
          </div>

          {/* Single cycling message */}
          <div className="flex flex-col gap-2 min-h-[64px] items-center justify-center">
            <p
              className={`transition-all duration-300 ${
                textVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-1"
              } ${
                isReady
                  ? "text-2xl font-semibold text-[#0F0F0F] tracking-tight"
                  : "text-base text-[#4B5563]"
              }`}
              style={{ transitionProperty: "opacity, transform" }}
            >
              {FINAL_MESSAGES[msgIndex]}
            </p>
            {isReady && (
              <p className="text-sm text-[#6B7280] transition-all duration-500 opacity-100">
                Everything is set up and ready for <span className="font-semibold text-[#374151]">{workspaceName}</span>
              </p>
            )}
          </div>

          {isReady && (
            <div className={`w-full transition-all duration-500 ${showButton ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
              <CoveragePreviewCard workspaceName={workspaceName} />
            </div>
          )}

          {/* Thin progress track */}
          {!isReady && (
            <div className="w-full max-w-[200px] h-0.5 bg-[#E5E7EB] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#6366F1] rounded-full transition-all duration-700 ease-out"
                style={{ width: `${((msgIndex + 1) / FINAL_MESSAGES.length) * 100}%` }}
              />
            </div>
          )}

          {/* CTA */}
          <div className={`w-full transition-all duration-500 ${showButton ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"}`}>
            {showButton && (
              <button
                type="button"
                onClick={onDone}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#111827] text-white px-6 py-3.5 text-sm font-semibold hover:bg-[#1F2937] transition-colors duration-200 shadow-lg shadow-indigo-200"
              >
                Enter your workspace
                <Icon icon="solar:arrow-right-linear" className="w-4 h-4" />
              </button>
            )}
          </div>

        </div>
      </div>
    </>
  );
}

// ─── Root Component ───────────────────────────────────────────────────────────

type WizardStep = 1 | 2 | 3 | 4;

export default function SIOnboarding() {
  const navigate = useNavigate();
  const setProfile = useUserProfileStore((s) => s.setProfile);

  const [step, setStep] = useState<WizardStep>(1);
  const [enriched, setEnriched] = useState<EnrichedCompany>({
    companyName: "Your Company",
    industry: "B2B SaaS",
    teamSize: "11-50",
    location: "San Francisco, CA",
  });
  const [role, setRole] = useState<RoleId>("ae");
  const [workspaceName, setWorkspaceName] = useState("Your Company");

  // ICP silent detection — fires once when loading screen mounts
  useEffect(() => {
    if (step !== 4) return;
    const profile = useUserProfileStore.getState().profile;
    if (!profile) return;
    const detectedICP = deriveICPFromCompany(
      profile.industry ?? "",
      profile.role ?? ""
    );
    useUserProfileStore.getState().setProfile({ icp: detectedICP });
  }, [step]);

  // ICP derived from enriched company for the discovery screen (no role yet)
  const discoveryICP = deriveICPFromCompany(enriched.industry, "");

  function handleStep1(data: Step1Data) {
    const domain = data.email.split("@")[1] ?? "";
    const result = mockEnrichDomain(domain);
    setEnriched(result);
    setProfile({
      email: data.email,
      name: data.name,
      ...(data.linkedin ? { linkedin: data.linkedin } : {}),
    });
    setStep(2);
  }

  function handleStep2Continue(
    selectedRole: RoleId,
    accounts: string[],
    signals: SignalType[],
    workspaceNameInput: string,
    defaultWatchContext: string
  ) {
    setRole(selectedRole);
    const finalWorkspaceName = workspaceNameInput || enriched.companyName;
    setWorkspaceName(finalWorkspaceName);
    setProfile({
      company: enriched.companyName,
      industry: enriched.industry,
      role: selectedRole,
      watchedDomains: accounts,
      signalPreferences: signals,
      workspaceName: finalWorkspaceName,
      ...(defaultWatchContext ? { defaultWatchContext } : {}),
    });
    setStep(3);
  }

  function handleStep3Continue(data: WorkspaceStepData) {
    setProfile({
      connectedChannels: data.connectedChannels,
      pollFrequency: data.pollFrequency,
      signalIntensity: data.signalIntensity,
      deliveryMode: data.deliveryMode,
      digestFrequency: data.digestFrequency,
      monitoredSignalIds: data.monitoredSignalIds,
    });
    setStep(4);
  }

  function handleDone() {
    setProfile({ onboardingCompleted: true });
    navigate("/si/dashboard");
  }

  if (step === 1) return <Step1Email onSubmit={handleStep1} />;
  if (step === 2)
    return (
      <Step2Discovery
        enriched={enriched}
        icp={discoveryICP}
        onContinue={handleStep2Continue}
      />
    );
  if (step === 3) return <Step3Workspace onContinue={handleStep3Continue} />;
  return <Step4Loading role={role} workspaceName={workspaceName} onDone={handleDone} />;
}
