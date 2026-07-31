# Playbook Tab Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the Opportunity Playbook's Overview, Strategy, and Call Prep tabs to match a specified rich layout, and add a new Versions tab showing playbook generation history.

**Architecture:** All changes are self-contained in the SI playbook feature slice. Types are extended additionally (no breaking changes to existing fields). The `PlaybookTabs` component is the main render target; `SIPlaybook` page handles versions state. Mock data is updated to provide realistic content for all new fields.

**Tech Stack:** React 18, TypeScript, Tailwind CSS v3, `@iconify/react` (solar: icon set), Vite + tsc for build verification.

## Global Constraints

- No test runner — verify each task with `npm run build` (must exit 0, zero TypeScript errors)
- Use only `solar:` icons from `@iconify/react`
- CSS custom properties for SI theme: `var(--si-bg)`, `var(--si-card-bg)`, `var(--si-card-border)`, `var(--si-text-primary)`, `var(--si-text-secondary)`, `var(--si-text-muted)`, `var(--si-primary)`, `var(--si-primary-hover)`
- All new fields on `PlaybookData` must be optional (`?`) — existing playbooks without the new fields must still render without errors
- Path alias `@/` = `src/`
- Do not modify any files under `src/components/ui/`

---

### Task 1: Extend TypeScript types

**Files:**
- Modify: `src/lib/si/types.ts`

**Interfaces:**
- Produces: `DealRisk`, `Objection`, `PlaybookVersion` interfaces and updated `PlaybookData` type used by all subsequent tasks

- [ ] **Step 1: Add three new interfaces and extend `PlaybookData`**

Open `src/lib/si/types.ts`. After the `PlaybookPlay` interface (line ~80), insert the three new interfaces. Then add four new optional fields to `PlaybookData`.

Replace the block starting at `export interface PlaybookPlay` through the end of `PlaybookData` with:

```typescript
export interface PlaybookPlay {
  id: string;
  timeHorizon: "This week" | "This month" | "Before close";
  title: string;
  subtitle: string;
  assignee?: string;
  actionLabels: string[];
}

export interface DealRisk {
  category: string;
  risk: string;
  impact: "High" | "Medium" | "Low";
  probability: "High" | "Medium" | "Low";
  owner: string;
  mitigation: string;
}

export interface Objection {
  tag: string;
  text: string;
  documentLabel?: string;
}

export interface PlaybookVersion {
  version: number;
  generatedAt: string;
  sourceMeeting?: string;
}

export interface PlaybookData {
  accountId: string;
  accountName: string;
  thesis: string;
  summary?: string[];
  successCriteria?: string[];
  plays?: PlaybookPlay[];
  dealObjective?: string[];
  dealRisks?: DealRisk[];
  overallRisk?: "High" | "Medium" | "Low";
  objections?: Objection[];
  versions?: PlaybookVersion[];
  dealValue?: string;
  dealStage?: string;
  version?: number;
  sourceMeeting?: string;
  fitHypotheses: Array<{ text: string; priority: "High" | "Med" | "Low" }>;
  landmines: Array<{ text: string; category: string }>;
  talkingPoints: Array<{ text: string }>;
  discoveryQuestions: Array<{ text: string; actionLabel: string; category: string }>;
  nextActions: Array<{ id: string; text: string; due: string; done: boolean }>;
  timeline: Array<{ date: string; event: string; type: "meeting" | "email" | "system" }>;
  stakeholders: Stakeholder[];
  generatedAt: string;
}
```

- [ ] **Step 2: Verify build passes**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run build 2>&1 | tail -20
```

Expected: build completes with no TypeScript errors. The output ends with something like `✓ built in Xs`.

- [ ] **Step 3: Commit**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add src/lib/si/types.ts && git commit -m "feat(playbook): add DealRisk, Objection, PlaybookVersion types to PlaybookData"
```

---

### Task 2: Update mock data for all accounts

**Files:**
- Modify: `src/lib/si/mockData.ts`

**Interfaces:**
- Consumes: `DealRisk`, `Objection`, `PlaybookVersion`, `PlaybookData` from Task 1

- [ ] **Step 1: Update Salesloft playbook — thesis, discoveryQuestions, and new fields**

In `src/lib/si/mockData.ts`, find the `"acc-salesloft"` entry. Make the following replacements:

**1a. Replace the `thesis` string** (currently one sentence) with the multi-paragraph version:

```typescript
thesis:
  "Lattice is evaluating modern sales co-pilot tooling because their new VP of Sales Engineering is leading a GTM tooling refresh within their first 90 days. Internal sentiment is that existing account planning artifacts in SFDC are stale by the time sellers walk into a call.\n\nThis deal ties to two business initiatives: a sales-eng productivity push and a broader AE ramp-time program owned by the CRO. The pilot scope sits cleanly under the VP SE's mandate, which keeps the decision local and fast for v1.\n\nThis is winnable because we have an active champion in Sarah Kim, a concrete pilot scope, and a budget window that aligns with Q3. The main thing to defend is timing — competing Salesforce work could pull attention if we slip past July.",
```

**1b. Replace the `discoveryQuestions` array** with grouped categories matching the Call Prep design:

```typescript
discoveryQuestions: [
  { text: "How do AEs build account plans today, and where does that artifact live?", actionLabel: "Probe gap", category: "Current Workflow" },
  { text: "What does meeting prep look like for a strategic account this week?", actionLabel: "Probe gap", category: "Current Workflow" },
  { text: "Who reviews account strategy, and how often does it actually change?", actionLabel: "Probe gap", category: "Current Workflow" },
  { text: "What's the manager-to-AE feedback loop on deal strategy today?", actionLabel: "Probe gap", category: "Current Workflow" },
  { text: "Which tools have you tried and rolled back in the last 18 months?", actionLabel: "Surface blockers", category: "Tooling Gaps" },
  { text: "What does your sellers' daily tool surface look like at 9 AM?", actionLabel: "Surface blockers", category: "Tooling Gaps" },
  { text: "Where does SFDC fall short for account-level intelligence?", actionLabel: "Identify pain", category: "Tooling Gaps" },
  { text: "What integrations are non-negotiable for adoption?", actionLabel: "Identify pain", category: "Tooling Gaps" },
  { text: "How are you measuring ramp time and deal velocity today?", actionLabel: "Quantify pain", category: "Economic Impact" },
  { text: "What would a 10% lift in win rate on top accounts unlock?", actionLabel: "Quantify pain", category: "Economic Impact" },
  { text: "Who owns the budget decision, and what's their evaluation bar?", actionLabel: "Map to ROI", category: "Economic Impact" },
  { text: "What's the cost of doing nothing for another two quarters?", actionLabel: "Map to ROI", category: "Economic Impact" },
],
```

**1c. Add new fields** before `nextActions` in the Salesloft entry:

```typescript
dealObjective: [
  "Land a 12-seat pilot in sales engineering as a wedge for a 60-seat AE rollout.",
  "Close by Jul 30 to align with their Q3 tooling budget cycle.",
  "Success = pilot team adopts in < 2 weeks, with measurable ramp-time lift before expansion conversation.",
],
dealRisks: [
  {
    category: "Contractual",
    risk: "EU data residency / DPA language not yet agreed with Angela (Security).",
    impact: "High",
    probability: "Medium",
    owner: "Ashok",
    mitigation: "Send redlined DPA + security FAQ by Jun 24; schedule 30-min walkthrough with Angela.",
  },
  {
    category: "Political",
    risk: "Economic buyer (David, CRO) has not joined a live call yet.",
    impact: "High",
    probability: "Medium",
    owner: "Sarah + Ashok",
    mitigation: "Champion-led intro call before Jul 5; pre-brief David with a 1-pager.",
  },
  {
    category: "Timing",
    risk: "Procurement typically takes 3 weeks once redlines are settled; risks slipping past Jul 30.",
    impact: "Medium",
    probability: "Medium",
    owner: "Ashok",
    mitigation: "Start procurement intake in parallel with security review; pre-fill vendor forms.",
  },
  {
    category: "Technical",
    risk: "Competing Salesforce revamp could absorb tooling budget this quarter.",
    impact: "High",
    probability: "Low",
    owner: "Sarah",
    mitigation: "Position pilot as additive to SFDC; share ROI delta vs Salesforce-only plan.",
  },
  {
    category: "Political",
    risk: "RevOps (Jordan) skeptical of yet another seller tool.",
    impact: "Medium",
    probability: "Medium",
    owner: "SE",
    mitigation: "Workshop with Jordan focused on data flow + governance; offer pilot read-only mode.",
  },
],
overallRisk: "Medium",
objections: [
  {
    tag: "Data residency",
    text: "All EU customer data is processed in eu-west-1 with no cross-region transfer. We're happy to share the architecture diagram and updated DPA language ahead of Angela's review.",
    documentLabel: "Security one-pager",
  },
  {
    tag: "Yet another tool",
    text: "We embed in SFDC and Gong, so sellers don't change surface. Pilot can start read-only — zero workflow disruption for the first 30 days.",
    documentLabel: "Integration map",
  },
  {
    tag: "Budget overlap with SFDC revamp",
    text: "We're additive, not competitive. Most customers see ROI inside one quarter on AE ramp alone, which usually frees the SFDC budget conversation rather than competing with it.",
    documentLabel: "ROI calculator",
  },
],
versions: [
  { version: 1, generatedAt: daysAgo(10) },
  { version: 2, generatedAt: daysAgo(6), sourceMeeting: "Discovery call · May 11" },
  { version: 3, generatedAt: daysAgo(3), sourceMeeting: "Demo · May 14" },
  { version: 4, generatedAt: daysAgo(0), sourceMeeting: "Technical deep dive · Jun 21" },
],
```

- [ ] **Step 2: Add minimal new fields to Lattice, Qualified, and Clari**

For each of `"acc-lattice"`, `"acc-qualified"`, and `"acc-clari"`, add a `versions` array and a `dealObjective` before their `nextActions`. Use this template (substitute account-appropriate content):

**Lattice** — add before `nextActions`:
```typescript
dealObjective: [
  "Land a discovery meeting with the new VP of Sales Engineering within 30 days of their start date.",
  "Establish a pilot scope tied to their SE team productivity initiative.",
  "Expand to AE org once pilot demonstrates ramp-time improvement.",
],
versions: [
  { version: 1, generatedAt: daysAgo(1) },
],
```

**Qualified** — add before `nextActions`:
```typescript
dealObjective: [
  "Secure a first call with the new CRO within their first 60 days.",
  "Position as complementary to Salesforce — not competitive.",
  "Tie ROI story to pipeline efficiency metrics the CRO will be evaluated on.",
],
versions: [
  { version: 1, generatedAt: daysAgo(2) },
],
```

**Clari** — add before `nextActions`:
```typescript
dealObjective: [
  "Open a platform-level conversation with the data infrastructure team.",
  "Demonstrate 60% reduction in time-to-value vs. in-house builds.",
  "Align on a 90-day proof-of-value tied to their Series F hiring wave.",
],
versions: [
  { version: 1, generatedAt: daysAgo(0) },
],
```

- [ ] **Step 3: Verify build passes**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run build 2>&1 | tail -20
```

Expected: zero TypeScript errors, build succeeds.

- [ ] **Step 4: Commit**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add src/lib/si/mockData.ts && git commit -m "feat(playbook): add dealObjective, dealRisks, objections, versions to mock playbooks"
```

---

### Task 3: Redesign the Strategy tab

**Files:**
- Modify: `src/components/si/playbook/PlaybookTabs.tsx`

**Interfaces:**
- Consumes: `DealRisk`, `PlaybookData.dealObjective`, `PlaybookData.dealRisks`, `PlaybookData.overallRisk` from Task 1

The Strategy tab gets four sections rendered as cards: Opportunity thesis, Deal objective, Top value hypotheses, Deal risks & landmines (table).

- [ ] **Step 1: Replace the Strategy tab render block**

In `PlaybookTabs.tsx`, find the block `{/* Strategy */}` (currently around line 191) and replace the entire `{activeTab === "Strategy" && ( ... )}` block with the following:

```tsx
{/* Strategy */}
{activeTab === "Strategy" && (
  <div className="flex flex-col gap-6">

    {/* Opportunity thesis */}
    <div
      className="rounded-[14px] overflow-hidden"
      style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}
    >
      <div className="px-5 py-3.5 flex items-center gap-2" style={{ borderBottom: "1px solid var(--si-card-border)" }}>
        <Icon icon="solar:lightbulb-linear" className="w-4 h-4 text-amber-500" />
        <h3 className="text-sm font-semibold text-[--si-text-primary]">Opportunity thesis</h3>
      </div>
      <div className="px-5 py-4 flex flex-col gap-3">
        {playbook.thesis.split("\n\n").map((paragraph, i) => (
          <p key={i} className="text-sm text-[--si-text-secondary] leading-relaxed">{paragraph}</p>
        ))}
      </div>
    </div>

    {/* Deal objective */}
    {playbook.dealObjective && playbook.dealObjective.length > 0 && (
      <div
        className="rounded-[14px] overflow-hidden"
        style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}
      >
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
    <div
      className="rounded-[14px] overflow-hidden"
      style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}
    >
      <div
        className="px-5 py-3.5 flex items-center justify-between"
        style={{ borderBottom: "1px solid var(--si-card-border)" }}
      >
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
              style={{
                backgroundColor: PRIORITY_STYLES[h.priority].bg,
                color: PRIORITY_STYLES[h.priority].text,
              }}
            >
              {h.priority}
            </span>
            <span className="text-sm text-[--si-text-secondary] leading-snug">{h.text}</span>
          </li>
        ))}
      </ul>
    </div>

    {/* Deal risks & landmines */}
    {playbook.dealRisks && playbook.dealRisks.length > 0 && (
      <div
        className="rounded-[14px] overflow-hidden"
        style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}
      >
        <div
          className="px-5 py-3.5 flex items-center justify-between"
          style={{ borderBottom: "1px solid var(--si-card-border)" }}
        >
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
                  <th
                    key={col}
                    className="px-4 py-2.5 text-left font-semibold tracking-wide text-[--si-text-muted] whitespace-nowrap"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {playbook.dealRisks.map((risk, i) => (
                <tr
                  key={i}
                  style={i < playbook.dealRisks!.length - 1 ? { borderBottom: "1px solid var(--si-card-border)" } : {}}
                >
                  <td className="px-4 py-3.5 align-top">
                    <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-medium bg-[--si-card-border] text-[--si-text-secondary]">
                      {risk.category}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-top text-[--si-text-primary] leading-relaxed max-w-[220px]">
                    {risk.risk}
                  </td>
                  <td className="px-4 py-3.5 align-top whitespace-nowrap">
                    <span
                      className="inline-block px-2.5 py-1 rounded-full text-[11px] font-semibold"
                      style={
                        risk.impact === "High"
                          ? { backgroundColor: "#DCFCE7", color: "#15803D" }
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
                          ? { backgroundColor: "#DCFCE7", color: "#15803D" }
                          : risk.probability === "Medium"
                          ? { backgroundColor: "#FEF3C7", color: "#D97706" }
                          : { backgroundColor: "#F3F4F6", color: "#6B7280" }
                      }
                    >
                      {risk.probability}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 align-top text-[--si-text-secondary] whitespace-nowrap">
                    {risk.owner}
                  </td>
                  <td className="px-4 py-3.5 align-top text-[--si-text-secondary] leading-relaxed max-w-[240px]">
                    {risk.mitigation}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}

    {/* Fallback: show old landmines if no dealRisks */}
    {!playbook.dealRisks && playbook.landmines.length > 0 && (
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

  </div>
)}
```

- [ ] **Step 2: Verify build passes**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run build 2>&1 | tail -20
```

Expected: zero TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add src/components/si/playbook/PlaybookTabs.tsx && git commit -m "feat(playbook): redesign Strategy tab with thesis, objectives, hypotheses, and risk table"
```

---

### Task 4: Redesign the Call Prep tab

**Files:**
- Modify: `src/components/si/playbook/PlaybookTabs.tsx`

**Interfaces:**
- Consumes: `Objection`, `PlaybookData.objections`, `PlaybookData.talkingPoints`, `PlaybookData.discoveryQuestions` from Tasks 1 & 2

The Call Prep tab becomes a two-column layout: left column has discovery questions grouped by `category` as ALL-CAPS section labels; right column has talking points then objection handling cards.

- [ ] **Step 1: Replace the Call Prep tab render block**

Find `{/* Call Prep */}` in `PlaybookTabs.tsx` and replace the entire `{activeTab === "Call Prep" && ( ... )}` block with:

```tsx
{/* Call Prep */}
{activeTab === "Call Prep" && (
  <div className="flex gap-8 items-start">

    {/* Left: Discovery questions */}
    <div className="flex-1 min-w-0">
      <h2 className="text-sm font-semibold text-[--si-text-primary] mb-4">Discovery questions</h2>
      {(() => {
        const grouped = playbook.discoveryQuestions.reduce<Record<string, typeof playbook.discoveryQuestions>>((acc, q) => {
          if (!acc[q.category]) acc[q.category] = [];
          acc[q.category].push(q);
          return acc;
        }, {});
        return Object.entries(grouped).map(([category, questions]) => (
          <div key={category} className="mb-5">
            <p className="text-[10px] font-semibold tracking-widest text-[--si-text-muted] uppercase mb-2">
              {category}
            </p>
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
      })()}
    </div>

    {/* Right: Talking points + Objection handling */}
    <div className="w-[360px] flex-shrink-0 flex flex-col gap-6">

      {/* Talking points */}
      <div>
        <h2 className="text-sm font-semibold text-[--si-text-primary] mb-4">Talking points</h2>
        <ul className="flex flex-col gap-3">
          {playbook.talkingPoints.map((tp, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[--si-text-muted] flex-shrink-0" />
              <p className="text-sm text-[--si-text-secondary] leading-relaxed">{tp.text}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Objection handling */}
      {playbook.objections && playbook.objections.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-[--si-text-primary] mb-4">Objection handling</h2>
          <div className="flex flex-col gap-4">
            {playbook.objections.map((obj, i) => (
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
            ))}
          </div>
        </div>
      )}

    </div>
  </div>
)}
```

- [ ] **Step 2: Verify build passes**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run build 2>&1 | tail -20
```

Expected: zero TypeScript errors.

- [ ] **Step 3: Commit**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add src/components/si/playbook/PlaybookTabs.tsx && git commit -m "feat(playbook): redesign Call Prep tab with two-column layout, grouped questions, and objection handling"
```

---

### Task 5: Add Versions tab

**Files:**
- Modify: `src/components/si/playbook/PlaybookTabs.tsx`
- Modify: `src/pages/si/SIPlaybook.tsx`

**Interfaces:**
- Consumes: `PlaybookVersion`, `PlaybookData.versions` from Task 1
- Produces: `versions` state passed from `SIPlaybook` to `PlaybookTabs` as a new prop; `onRegenerate` callback updates versions list

- [ ] **Step 1: Add `versions` and `onRegenerate` props to `PlaybookTabs`**

In `PlaybookTabs.tsx`, update the `PlaybookTabsProps` interface at the top of the file:

```tsx
interface PlaybookTabsProps {
  playbook: PlaybookData;
  accountName?: string;
  onToggleAction: (id: string) => void;
  hasMeetingNotes?: boolean;
  activeTabOverride?: Tab;
  versions?: PlaybookVersion[];
}
```

Also add `PlaybookVersion` to the import at the top of the file:

```tsx
import type { PlaybookData, PlaybookPlay, PlaybookVersion } from "@/lib/si/types";
```

Then destructure `versions` in the function signature:

```tsx
export function PlaybookTabs({ playbook, onToggleAction, hasMeetingNotes = false, activeTabOverride, versions }: PlaybookTabsProps) {
```

- [ ] **Step 2: Add "Versions" to the TABS array**

Find:
```tsx
const TABS = ["Overview", "Strategy", "Call Prep", "Next Actions", "Timeline"] as const;
```

Replace with:
```tsx
const TABS = ["Overview", "Strategy", "Call Prep", "Next Actions", "Timeline", "Versions"] as const;
```

- [ ] **Step 3: Add Versions tab render block**

After the `{/* Timeline */}` block (end of the `{activeTab === "Timeline" && ...}` block), add:

```tsx
{/* Versions */}
{activeTab === "Versions" && (
  <div className="flex flex-col gap-3">
    <div className="flex items-center justify-between mb-2">
      <p className="text-xs text-[--si-text-muted]">
        Each time you regenerate the playbook, a new version is saved here.
      </p>
    </div>
    {(versions ?? playbook.versions ?? []).length === 0 ? (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center">
        <Icon icon="solar:layers-minimalistic-linear" className="w-8 h-8 text-[--si-text-muted]" />
        <p className="text-sm text-[--si-text-secondary]">No versions yet. Generate the playbook to create one.</p>
      </div>
    ) : (
      <div
        className="rounded-[14px] overflow-hidden"
        style={{ border: "1px solid var(--si-card-border)", backgroundColor: "var(--si-card-bg)" }}
      >
        {(versions ?? playbook.versions ?? []).slice().reverse().map((v, i, arr) => {
          const isCurrent = v.version === playbook.version || i === 0;
          return (
            <div
              key={v.version}
              className="px-5 py-3.5 flex items-center justify-between gap-4"
              style={i < arr.length - 1 ? { borderBottom: "1px solid var(--si-card-border)" } : {}}
            >
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Icon icon="solar:layers-minimalistic-linear" className="w-4 h-4 text-[--si-text-muted]" />
                  <span className="text-sm font-semibold text-[--si-text-primary]">v{v.version}</span>
                </div>
                {isCurrent && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
                    Current
                  </span>
                )}
                {v.sourceMeeting && (
                  <span className="flex items-center gap-1 text-xs text-[--si-text-muted]">
                    <Icon icon="solar:calendar-linear" className="w-3 h-3" />
                    {v.sourceMeeting}
                  </span>
                )}
              </div>
              <span className="text-xs text-[--si-text-muted] flex-shrink-0">
                {new Date(v.generatedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
              </span>
            </div>
          );
        })}
      </div>
    )}
  </div>
)}
```

- [ ] **Step 4: Update `SIPlaybook.tsx` to manage versions state and pass it to `PlaybookTabs`**

In `src/pages/si/SIPlaybook.tsx`, find the state declarations and add versions state after the `[isGenerating, setIsGenerating]` line:

```tsx
const [versions, setVersions] = useState<PlaybookData["versions"]>(rawPlaybook.versions ?? []);
```

Then update `handleGenerate` to append a new version when generating:

```tsx
function handleGenerate() {
  setIsGenerating(true);
  setTimeout(() => {
    const nextVersion = (versions?.length ?? 0) + 1;
    setVersions((prev) => [
      ...(prev ?? []),
      { version: nextVersion, generatedAt: new Date().toISOString() },
    ]);
    setIsGenerating(false);
  }, 2000);
}
```

Also add the `PlaybookData` import if it isn't already imported (it is), and update the `useEffect` that resets state on `accountId` change to also reset versions:

```tsx
useEffect(() => {
  setNextActions(rawPlaybook.nextActions);
  setTimeline(rawPlaybook.timeline);
  setVersions(rawPlaybook.versions ?? []);
}, [accountId]); // eslint-disable-line react-hooks/exhaustive-deps
```

Finally, pass `versions` to `PlaybookTabs`:

```tsx
<PlaybookTabs
  playbook={playbook}
  accountName={account?.accountName}
  onToggleAction={handleToggleAction}
  hasMeetingNotes={hasMeetingNotes}
  activeTabOverride={activeTabOverride}
  versions={versions}
/>
```

You'll also need to add the `PlaybookVersion` type import to `SIPlaybook.tsx` for the `useState` generic. Find:

```tsx
import type { PlaybookData } from "@/lib/si/types";
```

The type `PlaybookData["versions"]` already works without importing `PlaybookVersion` separately, so no import change needed.

- [ ] **Step 5: Verify build passes**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run build 2>&1 | tail -20
```

Expected: zero TypeScript errors.

- [ ] **Step 6: Commit**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add src/components/si/playbook/PlaybookTabs.tsx src/pages/si/SIPlaybook.tsx && git commit -m "feat(playbook): add Versions tab with generation history and live state tracking"
```

---

### Task 6: Verify Overview tab alignment

**Files:**
- Modify: `src/components/si/playbook/PlaybookTabs.tsx` (minor cleanup only if gaps found)

The Overview tab already has Summary, Success Criteria, and plays grouped by time horizon. This task verifies it matches the spec exactly and patches any gaps.

- [ ] **Step 1: Check the Overview plays section matches the spec**

The spec shows each play card with:
- Title (bold)
- Subtitle (muted, below title)
- Assignee pill (indigo)
- Action label pills (border, with hover to indigo)

The current render already matches this pattern. Confirm by reading the current `{activeTab === "Overview" && ...}` block and checking the play card JSX at line ~146-170 in `PlaybookTabs.tsx`. If the layout matches, no change is needed.

- [ ] **Step 2: Run dev server and visually verify**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && npm run dev
```

Navigate to `http://localhost:8080/si/playbook/acc-salesloft` and verify:
- Overview: Summary card → Success criteria card → "This week" group (2 plays) → "This month" group (2 plays) → "Before close" group (2 plays)
- Strategy: Thesis prose → Deal objective bullets → Top value hypotheses with badges → Deal risks table (5 rows with Category/Risk/Impact/Probability/Owner/Mitigation columns)
- Call Prep: Two-column layout — left has CURRENT WORKFLOW / TOOLING GAPS / ECONOMIC IMPACT groups; right has talking points + 3 objection cards with amber pills and document references
- Versions: Shows v4 (Current) → v3 → v2 → v1 in descending order

- [ ] **Step 3: Commit if any fixes were made**

```bash
cd "/Users/radhakrishnannarasimhan/Pristine Platform/pristinedata-1" && git add -p && git commit -m "fix(playbook): align Overview tab to spec"
```

(Skip this step if no changes were needed.)
