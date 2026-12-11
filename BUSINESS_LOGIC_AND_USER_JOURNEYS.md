# Business Logic & User Journeys Specification

This document specifies all implemented business rules, domain entities, field registries, dynamic priority/scoring logic, validation gates, and end-to-end user journeys in the **JANZZ Onboarding Application** (`src/App.tsx`, `src/data/fieldRegistry.ts`, `src/utils/onboardingEngine.ts`, and UI views).

---

## 1. Domain Model & Core Entities

### 1.1 Two-Journey Separation (`Profile` vs. `JANZZ`)
The system strictly separates reusable candidate identity from job-specific search intent:
- **Profile (`ProfileState`)**: One persistent, reusable candidate record shared across all job searches (identity, contact, location, education background, optional personal/private attributes). Confirmed as a whole journey (`journeyConfirmed`, `confirmedAt`) before advancing into JANZZ.
- **JANZZ (`JanzzRecord`)**: One or more independent job searches owned by the candidate (role, contract type, skills, work permits, work location, salary, About Me, cover photo, publish state). Each JANZZ has its own `id`, sequential `index` (`#1`, `#2`, ...), journey confirmation (`journeyConfirmed`, `confirmedAt`), and lifecycle (`publishStatus: 'draft' | 'published'`).

### 1.2 Field Lifecycle States & Sources
Every captured field (`FieldEntry`) tracks:
- **`source`**: `'voice' | 'typed' | 'reused' | 'inferred' | 'chip' | 'cv'` (from standalone CV Import tool if applied)
- **`status`**: `'empty' | 'listening' | 'confirmed' | 'needs_look' | 'parked'`
- **Deprecated Per-Field Draft/Confirmation Gating**: Confidence-based `Draft` vs. `Confirmed` status per field is deprecated. Saved non-sensitive values take effect immediately without per-field `Confirm` buttons, and explicit confirmation happens at the **end of each journey** (`Profile -> JANZZ` and `JANZZ Review & Publish`).

---

## 2. Complete Field Schema & Dynamic Rules (`FIELD_REGISTRY`)

The system manages **36 structured fields** (**16 Profile** + **20 JANZZ**) grouped internally into 3 progressive layers (`Essentials`, `More details`, `Background & private`), rendered in the UI without exposing tier numbering.

### 2.1 Profile Fields (16)
| Section | Field Key | Label | Rules & Constraints |
| :--- | :--- | :--- | :--- |
| **Essentials** | `profileName` | Unique profile name | **Required** for Profile completion; auto-proposed from `fullName` + `occupation` (e.g. `budi.santoso-nurse`) if empty. |
| **Essentials** | `fullName` | Full name | **Required**, **`typedOnly: true`** (advisory notice reminds user to double-check spelling when captured by voice before confirming Profile). |
| **Essentials** | `residence` | Country & city | **Required**; suggested as default work location preset in `desiredWorkPlace`. |
| **Essentials** | `contact` | Contact (WhatsApp / Email) | **Required**, **`typedOnly: true`** (advisory notice reminds user to double-check spelling when captured by voice before confirming Profile). |
| **More details** | `streetState` | Street & state / canton | Optional local neighborhood/canton refinement. |
| **More details** | `nationalities` | Nationality(ies) | Optional; supports permit/visa context. |
| **More details** | `highestEducation` | Highest education level | Auto-derived (`source: 'inferred'`) using ISCED 3–8 derivation when JANZZ education changes and this field is empty. |
| **More details** | `links` | Portfolio or LinkedIn links | **`typedOnly: true`**; optional URLs with advisory spelling notice if spoken. |
| **More details** | `profilePicture` | Profile picture | Supports mock/file attachment (`hasFileAttach: true`). |
| **Background & private** | `achievements` | Achievements & documents | Supports document attachment (`hasFileAttach: true`). |
| **Background & private** | `memberships` | Memberships | Optional associations/guilds. |
| **Background & private** | `hobbies` | Hobbies & interests | Optional personal interests. |
| **Background & private** | `placeOfBirth` | Place of birth | Optional civil detail. |
| **Background & private** | `birthdate` | Birthdate | Evaluated by `checkAgeFromBirthdate`: **< 18 years** flags `status: 'needs_look'`, `flaggedMinorReview: true`, proposes `Underage youth` review tag; **>= 50 years** proposes optional `Aged 50+` tag. |
| **Private (Never-Ask)** | `maritalStatus` | Marital status | `sensitivePrivate: true`. Never asked by AJ; excluded from AI extraction & About Me; offers equal `"Prefer not to say"` option. |
| **Private (Never-Ask)** | `religion` | Religion | `sensitivePrivate: true`. Never asked by AJ; excluded from AI extraction & About Me; offers equal `"Prefer not to say"` option. |

### 2.2 JANZZ Fields (20)
| Section | Field Key | Label | Rules & Constraints |
| :--- | :--- | :--- | :--- |
| **Essentials** | `title` | JANZZ title | Auto-generated (`"<Occupation> · <City>"` or `"<Occupation>"`) whenever `occupation` is set and `title.source === 'inferred'`. |
| **Essentials** | `occupation` | Occupation | **Required**; triggers 2-level ontology disambiguation chips (`hasOntologyChips: true`) when broad; triggers `vehicleMode` automatically if matching vehicle/machine keywords. |
| **Essentials** | `paidExperience` | Paid work experience | **Required** (unless `firstJobMode: true`, in which case it shifts from Essentials to More details). |
| **Essentials** | `contractType` | Contract type | **Required**; structured single-select (`Permanent (Full-time)`, `Part-time`, `Temporary / Fixed-term`, `Internship / First job`). |
| **Essentials** | `mainSkills` | Main skills | **Required** (alongside or substituting `paidExperience`); multi-chip input. |
| **Essentials** | `workPermit` | Work permit & authorizations | Market-specific quick presets (`AUTHORIZATION_PRESETS[market]`) + file attachment (`hasFileAttach: true`); reusable across JANZZ #2+ via `AddJanzzReuseView`. |
| **Essentials** | `desiredWorkPlace` | Desired place of work | **Required**; supports quick preset from Profile `residence`. |
| **Essentials** | `availability` | Availability | Structured mode (`As soon as possible` vs. `Specific date` + optional note). |
| **Essentials** | `oralLanguage` | Oral language level | Multi-chip input; **Essential in `CH`**, **More details in `ID` and `VN`** (`getEffectiveTier`); reusable across JANZZ #2+. |
| **More details** | `vehicleMachine` | Vehicle / machine licenses | **Promoted to Essentials** automatically when `vehicleMode: true` (occupation includes `driver`, `chauffeur`, `forklift`, `truck`, `courier`, `logistics`, `crane`, `excavator`, `machine operator`, or `transport`). |
| **More details** | `specializations` | Specializations | Multi-chip input. |
| **More details** | `functionsRoles` | Functions & roles | Responsibilities / team functions. |
| **More details** | `targetIndustries` | Target industries | Multi-chip input. |
| **More details** | `educationQualification` | Education & qualification | **Swapped into Essentials** when `firstJobMode: true` (`educationQualification` replaces `paidExperience`); reusable across JANZZ #2+. |
| **More details** | `fullSkillsLevels` | Full skills with proficiency | Proficiency breakdown. |
| **More details** | `writtenLanguage` | Written language level | Multi-chip input; reusable across JANZZ #2+. |
| **More details** | `desiredSalary` | Desired salary | Compensation range (localized currency hint: `CHF`, `IDR / CHF`, `VND`). |
| **Background & private** | `educationDetails` | Education details (dates & GPA) | Study dates/GPA; triggers Profile `highestEducation` ISCED derivation; reusable across JANZZ #2+. |
| **Background & private** | `earlierJobs` | Earlier jobs | Prior employment history. |
| **Private (Never-Ask)** | `socialTag` | Social tag | `sensitivePrivate: true`. Never asked by AJ; excluded from AI extraction & About Me; options: `First job`, `Aged 50+`, `Special`, `Underage youth`, `Prefer not to say`. |

---

## 3. Core Business Logic Rules

### 3.1 Completion & Journey-End Confirmation Gates (`isTierComplete`)
- **Profile Essentials Complete**: True when all 4 required keys (`profileName`, `fullName`, `residence`, `contact`) have non-empty values.
- **JANZZ Essentials Complete**: True when `occupation`, `desiredWorkPlace`, and `contractType` have non-empty values **and**:
  - In standard mode: `paidExperience` **or** `mainSkills` is filled.
  - In `firstJobMode`: `educationQualification` **or** `mainSkills` is filled.
- **Additional / Background Sections Complete**: True when `filledCount >= min(3, nonSensitiveFieldsInSection)`.
- **Profile Journey-End Gate (`onAnswerDp1('continue')`)**: Prevents transitioning into the JANZZ journey if any of `profileName`, `fullName`, `residence`, or `contact` is empty; focuses/opens that field in the form/mobile sheet. When satisfied, sets `profile.journeyConfirmed = true` and `profile.confirmedAt`.
- **JANZZ Journey-End Gate (`JanzzReviewView`)**: Full JANZZ confirmation occurs once at Review & Publish via the confirmation checkbox + **"Confirm & publish JANZZ"**, setting `janzz.journeyConfirmed = true`, `janzz.confirmedAt`, and `publishStatus = 'published'`.

### 3.2 Standalone CV Import Feature (`CvImportView`)
- **Decoupled from Main Onboarding**: Inline CV upload/paste cards, `"Here's what I found"` cards, `"From CV"` badges, and `"Check this"` review counters are deprecated from the main onboarding flow.
- **Separate Menu Tool**: Accessed via **Menu -> Tools -> CV Import** (`activeScreen: 'cv_import'`).
- **Behavior**: Users upload a PDF/image/text file, paste text, or run a sample (`CH`, `ID`, `VN`) through `POST /api/aj/parse-cv`. Extracted fields are previewed grouped by `Profile` vs. `JANZZ` (excluding `sensitivePrivate` keys) and can optionally be applied into the workspace forms (`handleApplyCvResultToWorkspace`).

### 3.3 Market & Localization Rules (`MARKET_CONFIG`)
Switching market (`CH`, `ID`, `VN`):
1. Automatically aligns UI `language` to the first supported language of the new market if the current language is not supported in that market.
2. Recomputes section priorities (`oralLanguage` becomes Essential in `CH`, optional More detail in `ID`/`VN`).
3. Switches `AUTHORIZATION_PRESETS` and default city suggestions (`Zurich`, `Jakarta`, `Ho Chi Minh City`).

### 3.4 Dynamic Job Matching & Scoring Engine (`computeDynamicMatches`)
1. **Minimum Viable JANZZ**: Matches remain locked until non-empty `occupation`, `desiredWorkPlace`, `contractType`, and (`paidExperience` or `mainSkills` or `firstJobMode`) exist.
2. **Scoring Formula (Base `62`, capped at `99`, top 4 returned)**:
   - `+20`: `occupation` aligns with job title (direct token or nurse/forklift/driver/developer semantic match).
   - `+10`: `desiredWorkPlace` matches job city or country (`Switzerland`/`CH`, `Zurich`, `Jakarta`, `Ho Chi Minh`); otherwise `+4` if job belongs to active `market`.
   - `+4`: `contractType` matches job contract type.
   - `+3`: `workPermit` satisfies Swiss work authorization requirement when applicable.
   - `+3`: `mainSkills` token (`length > 2`) appears in job title or match reasons.

### 3.5 About Me, Cover Photo & Publishing Rules
- **About Me Grounding (`getConfirmedAboutMeSources`)**:
  - Collects non-empty, non-`sensitivePrivate` fields from active JANZZ + Profile (excluding internal metadata `title`, `profileName`, `profilePicture`).
  - Any manual edit, instruction refinement, or regeneration resets `aboutMe.accepted = false`.
  - Explicit checkbox confirmation + **"Accept & save About me"** click is required to enable **Review & publish**.
- **Cover Photo (`CoverPhotoConfig`)**:
  - Supports custom image upload with live 16:9 zoom (`1.0x–2.0x`) and X/Y pan (`0–100%`) controls, 3 curated gradient presets, or explicit **"Skip cover photo"** (`skipped: true`).
- **Publishing (`JanzzReviewView`)**:
  - Publishing (`publishStatus: 'published'`, `journeyConfirmed: true`) requires: filled `occupation`, `desiredWorkPlace`, `contractType`, accepted `aboutMe`, and checking the journey-end confirmation box.
  - Users can revert a published JANZZ back to `'draft'` (`Move back to Draft`) or keep it as Draft (`Keep as Draft`) anytime.
- **Finishing Touches Reminder (`getFinishingTouchesStatus`)**:
  - Skipping Finish (`onSkipToMatches`) saves the JANZZ as `'draft'` with `finishSkipped: true` and renders a persistent **Finishing touches** card on both **Job Matches** and **Overview Dashboard** until About Me is accepted and the JANZZ is published.

### 3.6 Multi-JANZZ Creation & Field Reuse (`AddJanzzReuseView`)
- **Separate UX/UI (`activeScreen: 'add_janzz'`)**: Triggered from Top Navigation **Add JANZZ**, Hamburger Menu, Matches **Decision Point 3**, or Overview Dashboard **Add JANZZ**.
- Candidates can:
  1. Enter or pick a new target role (`targetOccupation`) or leave blank to speak with AJ.
  2. Choose a source JANZZ (when multiple exist) and selectively toggle reusable shared fields (`workPermit`, `oralLanguage`, `writtenLanguage`, `educationQualification`, `educationDetails`) to carry over (`source: 'reused'`).
  3. Click **"Create JANZZ #N"** (with reuse) or **"Start completely fresh"** (empty search).
- **Protected Deletion (`pendingRemoval`)**: Removing any field value, chip, or JANZZ record triggers a confirmation modal before mutation (deleting a JANZZ is disabled when only 1 exists).

### 3.7 Persistence & 8-Hour Deferred Return (`localStorage` + `getNextUnfilledFields`)
- Session state autosaves to `localStorage` (`janzz_aj_onboarding_v4`) once the user goes beyond the blank welcome turn.
- Skipped/parked fields (`status === 'parked'`) are withheld during active onboarding and resurfaced **at most once** (`deferredCount < 1`) when `simulatedHoursElapsed >= 8`.

---

## 4. End-to-End User Journeys

### Journey 1: Conversation-First Entry & Voice / Form Sync
1. User lands directly on the **Onboarding Workspace** (no separate lobby), with AJ's welcome prompt, visible **Market & Language selectors**, and persistent privacy notice.
2. User chooses their interaction style anytime:
   - **Talk with AJ**: Tap-to-record / tap-to-stop voice input (with gated permission explainer on first mic tap) or **"Type instead"** inline text fallback.
   - **Fill manually**: Switches directly into form-focused editing (muting TTS) while preserving all shared state.
3. **Responsive Experience**:
   - **Desktop (`>= 1024px`)**: Split two-column view (AJ conversation stage on the left, live-synced structured form on the right).
   - **Mobile (`< 1024px` or Mobile Preview)**: Conversation-first stage with top **Talk / Form** toggle; tapping any row in the Form tab opens **`MobileFieldSheet`**, a focused bottom-sheet modal for editing, chip management, or file attachment.

### Journey 2: Profile Essentials -> Profile Journey-End Confirmation
1. User completes the 4 Profile Essentials (`profileName`, `fullName`, `residence`, `contact`) via voice, text, or manual form.
2. **Decision Point 1** appears in the form:
   - **Confirm Profile & continue to JANZZ** -> Gate validates all 4 essentials are non-empty, marks `profile.journeyConfirmed = true`, and transitions to `chapter_janzz_key` (or directly into JANZZ Essentials).
   - **Add more Profile details** -> Expands optional `Additional Profile details` (`streetState`, `nationalities`, `highestEducation`, `links`, `profilePicture`).
   - **Later** -> Navigates to `paused` screen (`Progress saved safely`), preserving checkpoint for return.

### Journey 3: JANZZ Core Search -> Decision Point 2
1. Inside JANZZ Essentials, user provides core role criteria (`occupation`, `paidExperience`/`educationQualification`, `contractType`, `mainSkills`, `desiredWorkPlace`, plus `workPermit`, `availability`, and `oralLanguage` in `CH` or `vehicleMachine` for driver/operator roles).
2. Broad occupation inputs prompt 2-level ontology selection chips.
3. Once core search fields are ready, **Decision Point 2** appears:
   - **See your job matches** -> Navigates directly to **Job Matches** (displaying Finishing Touches reminder if Finish/Publish is incomplete).
   - **Add more job details** -> Navigates via `chapter_janzz_contract` and expands `Additional job details` (`specializations`, `functionsRoles`, `targetIndustries`, `writtenLanguage`, `desiredSalary`, etc.).
   - **Later** -> Saves session to `paused` screen.

### Journey 4: Finish Step (About Me + Cover Photo) -> JANZZ Journey-End Review & Publish
1. From JANZZ Form, user clicks **Continue to Finish & About me** -> opens `JanzzFinishView` (`About + Cover`).
2. AJ generates an initial `About me` exclusively from saved Profile + JANZZ fields, displaying clickable **source chips** (clicking any chip jumps directly to edit that field).
3. User can **Edit** inline, **Regenerate**, or submit **instruction-based edits** (e.g., *"Make it shorter"*), optionally upload/crop a 16:9 **Cover photo** (or pick a theme / skip), and explicitly check + click **Accept & save About me**.
   - *(Optional exit)* Clicking **Skip to matches** leaves the JANZZ in `Draft` and places a **Finishing touches** banner on Matches & Dashboard.
4. Clicking **Review & publish** opens `JanzzReviewView`:
   - Displays About Me, Cover Photo, Essential Search Details, Profile Details, and Additional Details with per-field **Edit** buttons.
   - User checks the journey-end accuracy confirmation and clicks **Confirm & publish JANZZ** (`publishStatus: 'published'`, `janzz.journeyConfirmed: true`), or **Keep as Draft**.

### Journey 5: Multi-JANZZ Reuse Flow (`AddJanzzReuseView`)
1. From Job Matches **Decision Point 3**, Overview Dashboard **Add JANZZ**, Top Nav, or Hamburger Menu, user clicks **Add JANZZ**.
2. Dedicated `AddJanzzReuseView` opens, letting the user enter an optional new target role, select a source JANZZ, selectively choose shared fields (`workPermit`, `oralLanguage`, `writtenLanguage`, `educationQualification`, `educationDetails`) to reuse, and click **Create JANZZ #N** (or **Start completely fresh**).
3. User lands cleanly in the new JANZZ workspace pre-populated with only the chosen reused fields.

### Journey 6: Standalone CV Import Tool (`CvImportView`)
1. User opens **Menu -> Tools -> CV Import** from any screen.
2. User uploads a CV file, pastes text, or loads a market sample (`CH`, `ID`, `VN`), previews the structured Profile and JANZZ extraction, and optionally clicks **Apply extracted fields to Profile & JANZZ**.

### Journey 7: Job Matches, Overview Dashboard & Global Navigation
1. **Job Matches (`MatchesView`)**: Displays top 4 scored opportunities (`62%–99% fit`), transparent match reasons, Finishing Touches reminder (if draft), and **Decision Point 3 ("Want another JANZZ?")** linking to `AddJanzzReuseView`.
2. **Overview Dashboard (`DashboardView`)**: Central hub displaying the single reusable **Profile card** (with `Confirmed` indicator once confirmed), all **JANZZ job search cards** (`Draft` / `Published` status, match counts, Edit / Finish & Publish / Remove actions), and Finishing Touches banner.
3. **Global Hamburger Menu (`NavigationDrawer`) & Top-Nav Reset**: Available across every primary screen to jump directly between `Talk with AJ`, `Profile`, `JANZZ`, `About + Cover`, `Review & Publish`, `Job Matches`, `Overview Dashboard`, standalone **CV Import**, individual saved JANZZs, or **Reset** to a brand-new session.
4. **Prototype States Inspector**: Header dropdown supporting instant preview of all **13 PRD states** (`1. Conversation-first entry` through `13. Simulate +8h return`).
