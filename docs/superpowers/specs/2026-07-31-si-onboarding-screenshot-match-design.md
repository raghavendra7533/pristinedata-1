# SI Onboarding — Match Reference Screenshots

## Context

`src/pages/si/SIOnboarding.tsx` implements the SI product's 3-step signup wizard
(Account → Your Profile → Workspace). The user supplied three reference
screenshots of the intended final design. This spec captures the deltas
between current behavior and the screenshots, scoped to an exact match.

## Scope

Touches only:
- `src/pages/si/SIOnboarding.tsx`
- `src/lib/si/types.ts` (two new optional profile fields)

Step 3 (`Step4Loading`) is unchanged — no screenshot covers it.

## Changes

### 1. Step indicator

Replace `OnboardingDots` with `StepIndicator`: three numbered circles labeled
"Account", "Your Profile", "Workspace", joined by a connecting line.
- Current step: filled purple (`#6366F1`), white number, bold label.
- Completed step: filled purple, white checkmark instead of number.
- Future step: gray circle/border, gray label.
Used on steps 1 and 2 (mobile top strip too).

### 2. Step 1 form — fields

- Split `name: string` into local `firstName` / `lastName` state, rendered as
  a two-column grid ("First name" / "Last name"), placeholders "Alex" / "Smith".
- Reorder fields: Work email → First/Last name → LinkedIn profile → Password
  (LinkedIn moves above Password).
- `Step1Data.name` continues to exist downstream (profile store, greeting,
  etc.) — built as `` `${firstName} ${lastName}`.trim() `` at submit time so
  no other file needs to change.

### 3. Step 1 right panel

Add a subtext line under the "Live signals. Right now." heading:
"Accounts matching your ICP — already moving" (same style as the Step 2
panel's existing tagline-under-heading pattern).

### 4. OTP sub-step

Once "Create account" is submitted and validation passes:
- Email, First/Last name, LinkedIn, Password inputs become `disabled` (grayed
  per existing shadcn/tailwind disabled styling) — they stay visible so the
  user can see what they entered.
- A green-check confirmation line appears: "Code sent to `{email}`".
- OTP input becomes 6 individual single-digit boxes with auto-advance to the
  next box on input and auto-submit-ready state when all 6 are filled.
  Backspace on an empty box moves focus to the previous box.
- Below the boxes: "Resend code · Use a different email" — Resend just resets
  a local `justResent` flag for 2s (cosmetic, no real send). "Use a different
  email" resets `showOtp` back to false so the fields re-enable.
- Submit button label stays "Verify & continue"; it's enabled once all 6 OTP
  boxes are filled (no real OTP validation — any 6 digits pass, matching the
  existing mock-only pattern where the single OTP field had no validation
  either).

### 5. Step 2 "Your Profile"

- Rename the "Add accounts" section label to "Target accounts" (keep the
  `{accounts.length}/20` counter, same input/chip behavior).
- Add two new fields, positioned between the ICP box and the
  Target-accounts/Signals container, matching screenshot order:
  - **Name** — text input, prefilled with `enriched.companyName`, editable.
    Label "Name" (workspace/list name — same field a user could rename their
    Pristine workspace to).
  - **Default watch context** — textarea, placeholder "Describe what a
    relevant signal looks like for this list…", optional, 3 rows.
- Both persist to the profile store as new optional fields on submit:
  `workspaceName` and `defaultWatchContext` (added to `UserProfile` in
  `src/lib/si/types.ts`).
- Existing "Signals you care about" checkboxes and "How do you sell?" role
  cards are kept unchanged, positioned below the new fields (per user
  decision — screenshot crop doesn't show them, so no reason to remove).

### 6. Step 2 right panel

Replace the two-stat (`Leads scanned` + `Documents classified`) + radar-ring
layout with a single large `AnimatedStat` for "Leads scanned" only, target
value 30,234 (matches screenshot). Radar rings removed. `RadarRings` and the
now-unused second stat are deleted if nothing else references them.

## Out of scope / non-goals

- No backend/API wiring — everything stays mock, consistent with the rest of
  the codebase (`useUserProfileStore` local persistence only).
- No changes to Step 3 loading screen.
- No changes to sign-in (`SISignIn.tsx`) or other onboarding-adjacent pages.

## Testing

- `npx tsc --noEmit` must pass.
- Manual verification via headless-Chrome screenshot of `/si/onboarding` at
  each of the 3 states (initial step 1, OTP sub-step, step 2) compared
  side-by-side against the reference screenshots.
