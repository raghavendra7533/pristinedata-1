# SI Onboarding — Workspace Step (Channels + Preferences + Completion)

## Context

Follow-up to `2026-07-31-si-onboarding-screenshot-match-design.md`. The user
supplied three more reference screenshots covering the wizard's third step
("Workspace"), which today is just `Step4Loading` — a cycling-message loader
that jumps straight to a simple "Everything is set up" completion screen.
The screenshots show a proper form step (channel connections + delivery
preferences + signal-type checklist) plus a redesigned completion screen.

## Scope

Touches only:
- `src/pages/si/SIOnboarding.tsx`
- `src/lib/si/userProfileStore.ts` (new optional profile fields)

## Flow change

`Step2Discovery` submit → **new `Step3Workspace`** (split-layout form) →
existing `Step4Loading` (cycling messages, unchanged mechanically) →
redesigned completion state (still inside `Step4Loading`, replacing its
current final-state markup) → `onDone`.

`WizardStep` becomes `1 | 2 | 3 | 4`. Step indicator (`StepIndicator`) shows
step 3 ("Workspace") as current on the new form; the loading/completion
screens keep their existing full-bleed layout with no stepper (as today).

## 1. `Step3Workspace` component

Split-layout (reuse `SplitLayout`), left content:

### Connect your channels
Three cards in a row: Slack, WhatsApp, Teams. Each shows a brand-colored icon
badge, name, and a status line:
- Not connected: "Connect →" (indigo link-style button)
- Configuring (expanded): "Configuring" (green text)
- Connected: "Connected" (green text, checkmark)

Clicking "Connect →" on a card:
- Sets that channel's local state to "configuring"
- Collapses any other channel's open panel (only one open at a time)
- Renders an inline panel below the row (bordered, light-purple-tinted
  background) with:
  - Icon + "`{Channel}` Channel ID" title, "Signal alerts will be posted to
    this channel" subtitle
  - Text input, placeholder `e.g. C0BAQ87HQTS` (Slack-flavored placeholder
    reused for all three — mock only)
  - Dark "Connect" button (same visual weight as primary CTAs elsewhere:
    `bg-[#111827]` per the SI-platform dark-pill convention established in
    the dashboard hero, NOT the indigo primary, matching the screenshot's
    near-black button)
  - Help tip row: clock icon + "In Slack, right-click any channel → **View
    channel details** → copy the Channel ID at the bottom." (copy adapts
    per channel: Slack/Teams wording; WhatsApp gets a generic "paste your
    WhatsApp Business number" tip since channel IDs don't apply)
- Submitting the inline Connect button (any non-empty value) sets that
  channel to "connected" and collapses the panel. No real validation.

### Preference dropdowns
Four `<select>` elements, each full-width, same visual treatment as other
wizard inputs (border, rounded-lg, focus ring):
- **Poll frequency**: Real-time / Hourly / **Daily** (default) / Weekly
- **Signal intensity**: Focused / **Balanced** (default) / Broad
- **Delivery mode**: **Immediate** (default) / Batched
- **Digest frequency**: Off / **Daily** (default) / Weekly

### Signal types to monitor
2-column grid of 6 checkbox cards (checked by default), local constant
`WORKSPACE_SIGNAL_TYPES` (id/label/description) — NOT the shared
`SignalType` enum:

| id | label | description |
|---|---|---|
| hiring_headcount | Hiring & headcount | New jobs, hiring surges, layoffs, team growth |
| company_news | Company news | Product launches, partnerships, press coverage |
| funding_investment | Funding & investment | Funding rounds, investors, valuation news |
| leadership_changes | Leadership & exec changes | CEO, CTO, or leadership moves |
| website_careers | Website & careers changes | Meaningful changes on careers or company site |
| buyer_intent | Buyer intent | Bombora intent surges and topic matches from news, hiring, and web research |

Same checkbox-card visual pattern as Step 2's "Signals you care about"
(border, indigo highlight when checked) but 2 lines (label + description)
instead of one.

### Right panel
Reuses the exact JSX pattern from `Step2Discovery`'s panel ("We did your
homework." / "Before you clicked anything." heading, single `AnimatedStat`,
`ContentCoverageCard`, tagline "We started working before you signed up.")
with a different stat value (24,071) — implemented by extracting a shared
`DiscoveryPanel` helper (props: `statValue`) used by both `Step2Discovery`
and `Step3Workspace`, rather than duplicating the JSX block.

### CTA
"Continue" button (same primary pill style), always enabled (no required
fields on this step — matches the mock/no-validation pattern used
throughout). Calls `onContinue` with the collected channel/preference state.

## 2. `Step4Loading` completion redesign

Keep the existing cycling-message sequence and confetti mechanics
unchanged. Replace the final-state JSX (currently: check icon, "Your
workspace is ready." + "Everything is set up and ready for you.", CTA) with:

- Same check icon treatment (unchanged)
- Headline: "Your workspace is ready." (unchanged)
- Subtext: "Everything is set up and ready for **{workspaceName}**" — bold
  the workspace/company name, sourced from
  `profile.workspaceName ?? profile.company`
- New **Coverage preview** card (white, bordered, rounded-xl, max-w-sm):
  - Small document icon + "Coverage preview" title
  - "4 documents may have limited public data — generation continues in the
    background" subtext
  - 4 pills, 2x2 or stacked (screenshot shows stacked/wrapped), text
    `${workspaceName} Product Features`, `${workspaceName} Solution
    Overview`, `${workspaceName} Customer Success Stories`, `${workspaceName}
    Thought Leadership` — alternating yellow (`bg-amber-50 text-amber-700`)
    and pink (`bg-rose-50 text-rose-700`) per the screenshot's 2-yellow /
    2-pink pattern
  - Footer note: "Track live progress in **Content IQ** after you enter."
- CTA: "Enter your workspace →" (existing button, add trailing arrow icon)

## 3. Profile store additions

New optional fields on `UserProfile` in `userProfileStore.ts`:
```ts
connectedChannels?: Partial<Record<"slack" | "whatsapp" | "teams", string>>; // channel -> id/handle
pollFrequency?: string;
signalIntensity?: string;
deliveryMode?: string;
digestFrequency?: string;
monitoredSignalIds?: string[]; // WORKSPACE_SIGNAL_TYPES ids
```
Set via `setProfile` when `Step3Workspace`'s Continue is clicked, before
advancing to `Step4Loading`.

## Out of scope / non-goals

- No real Slack/WhatsApp/Teams OAuth or API calls — everything mock/local
  state, consistent with the rest of the app.
- No changes to Step 1 or Step 2 beyond extracting the shared
  `DiscoveryPanel` helper.
- Content IQ page itself is not touched — the "Track live progress in
  Content IQ" line is copy-only, not a working link requirement beyond
  standard `<a>`/route styling if a route already exists (if none, render
  as plain bold text, not a broken link).

## Testing

- `npx tsc --noEmit` must pass.
- Manual headless-Chrome screenshots of: Step 3 initial state, Step 3 with
  a channel panel expanded, and the redesigned completion screen — compared
  against the three reference screenshots.
