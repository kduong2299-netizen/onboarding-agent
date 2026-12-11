# AJ Voice & Conversational Agent — Behavior Specification

This document specifies all implemented behaviors, decision rules, safety guardrails, voice/language pipelines, About Me generation logic, standalone tools, and UI synchronization mechanics of the **AJ Onboarding Agent** across the backend (`api/_lib/ajService.ts`, `server.ts`, `api/aj/*`) and frontend (`src/App.tsx`, `src/components/OnboardingWorkspace.tsx`, `src/components/AddJanzzReuseView.tsx`, `src/components/CvImportView.tsx`, `src/utils/onboardingEngine.ts`, `src/data/fieldRegistry.ts`).

---

## 1. Agent Architecture & Runtime Models

AJ runs on a stateless REST API (`POST /api/aj/*`) backed by the `@google/genai` SDK, paired with a client-side state orchestrator in `src/App.tsx` that enforces hard validation, privacy boundaries, derived field rules, and live form synchronization.

### 1.1 API Endpoints
| Endpoint | Purpose | Primary Model | Fallback Strategy |
| :--- | :--- | :--- | :--- |
| `GET /api/health` | Runtime readiness & API key check (`GEMINI_API_KEY` variants + `ELEVENLABS_API_KEY`) | — | — |
| `POST /api/aj/voice-turn` | Audio clip transcription + automatic language detection + conversational extraction | `gemini-3.5-transcribe` (ASR) -> `gemini-3.1-flash-lite` (NLU) | ASR fallback to `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`) if no `browserTranscript`; NLU fallback matrix below |
| `POST /api/aj/converse` | Text or voice-transcript conversational turn & cross-journey field extraction | `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`) | Automatic quota & transient retry fallback |
| `POST /api/aj/tts` | Natural spoken voice synthesis (`audio/mpeg`) using a single consistent persona voice across all 6 languages | ElevenLabs `eleven_flash_v2_5` (`language_code`: `en \| id \| vi \| de \| fr \| it`) | Auto-discovers first available `/v1/voices` ID if default ID unavailable; client falls back to `window.speechSynthesis` |
| `POST /api/aj/parse-cv` | Structured CV extraction powering the standalone **CV Import** menu tool (`CvImportView`) | `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`) | Automatic quota & transient retry fallback |
| `POST /api/aj/about-me` | Grounded "About me" generation & instruction-based refinement | `gemini-3.1-flash-lite` (`ThinkingLevel.MINIMAL`) | Automatic quota & transient retry fallback |

### 1.2 Resilience, Quota Handling & Error Mapping
- **Automatic Quota Fallback (`429` / `RESOURCE_EXHAUSTED` / `free_tier_requests`)**: Immediately retries the structured JSON request using `gemini-4-hydrogen` (`ThinkingLevel.LOW`).
- **Transient Overload Retry (`503` / `UNAVAILABLE` / high-demand)**: Retries sequentially with backoff: `250ms` -> `gemini-4-hydrogen` (`LOW`), then `700ms` -> `gemini-3.1-flash-lite` (`MINIMAL`).
- **API-Safe JSON Guarantees**: Every `/api/*` route in `server.ts` explicitly intercepts unmatched routes (`404` JSON) and runtime errors (`extractReadableError`) so clients never receive HTML error pages (`<!doctype ...`). Missing API keys surface actionable deployment guidance.

---

## 2. Persona, Localization & Vocabulary Rules

### 2.1 Tone & Response Shape
- AJ acts as a warm, human-centered career onboarding assistant (not a rigid form or generic chatbot).
- Every conversational turn returns structured JSON (`ajMessage`, optional `helperText`, optional `suggestedReplies`, `extractedFields`, `confirmationsDetected`, `nextTargetKeys`).
- `ajMessage` is capped at **1–2 crisp, natural sentences** localized to the active UI language (`en`, `id`, `vi`, `de`, `fr`, `it`).

### 2.2 Market Configuration
Three regional markets (`CH`, `ID`, `VN`) are configured in `MARKET_CONFIG` for localized presets, default cities, salary currency hints, and language defaults (`DE/FR/IT/EN` for `CH`, `ID/EN` for `ID`, `VI/EN` for `VN`).

### 2.3 User-Facing Vocabulary Constraint
In prompt instructions (`buildConverseInstruction`), AJ is **explicitly forbidden** from saying internal system terms such as `"Tier 1"`, `"Tier 2"`, `"Tier 3"`, `"T1/T2/T3"`, `"cards"`, or `"bottom sheet"`. Instead, AJ refers to:
- `"essentials"` / `"details"` for progressive groups
- `"the form"` (or `"Profile form"` / `"JANZZ form"`) for manual editing surfaces

---

## 3. Conversation & Extraction Behaviors

### 3.1 Context Injection Per Turn
On every `/api/aj/converse` and `/api/aj/voice-turn` request, the client (`buildAgentContextPayload`) sends:
- `market`, `language`, `activeJourney` (`profile` | `janzz`), and internal priority index `activeTier` (`1 | 2 | 3`)
- `currentTargetKeys` (focused field or top 2 missing essentials)
- `knownFieldsSummary` (all saved fields across **both** Profile and active JANZZ)
- `missingFieldsSummary` (unfilled non-sensitive keys in priority order)
- `isSecondJanzz` (whether `activeJanzz.index >= 2`)
- `recentHistory` (last 4 transcript messages for conversational continuity)

### 3.2 Core Extraction & Confirmation Rules
1. **Opportunistic Cross-Journey Extraction**: If a user volunteers facts spanning multiple sections or journeys in one utterance (e.g., `"I'm Budi in Jakarta, looking for a full-time ICU nurse role with 6 years experience"`), AJ extracts **every** matching field across both `profile` and `janzz` in a single response.
2. **Alias Normalization (`normalizeFieldKey`)**: The client maps 60+ LLM field aliases (such as `city` -> `residence`, `email`/`phone` -> `contact`, `job`/`role` -> `occupation`, `permit`/`visa` -> `workPermit`, `skills` -> `mainSkills`, `workplace` -> `desiredWorkPlace`, `languages` -> `oralLanguage`, `salary` -> `desiredSalary`) to canonical `FieldKey`s in `FIELD_REGISTRY`.
3. **Never Re-Ask Known Fields**: AJ never re-asks fields already present in `knownFieldsSummary`.
4. **Journey-End Confirmation (Per-Field Draft vs. Confirmed Deprecated)**:
   - Confidence-based per-field `Draft` vs. `Confirmed` gating and per-field `Confirm` buttons are **deprecated**.
   - Extracted and manually edited non-sensitive fields save immediately (`status: 'confirmed'`, `confirmed: true`) and flash with a live sync indicator (`justUpdatedKeys`) in the form.
   - Instead of confirming field by field, **confirmation happens once at the end of each journey**:
     - **Profile Journey End (`profile -> janzz`)**: User confirms the full Profile via **"Confirm Profile & continue to JANZZ"** (`profile.journeyConfirmed = true`), validating that required Profile essentials are filled.
     - **JANZZ Journey End (`JanzzReviewView`)**: User reviews Profile, JANZZ details, and About Me, checks the final confirmation box, and clicks **"Confirm & publish JANZZ"** (`janzz.journeyConfirmed = true`, `publishStatus: 'published'`).
5. **Grouped Questioning**: AJ combines 1–2 related missing essentials in a single natural question and tracks `nextTargetKeys` to guide focus in the form.
6. **Multi-JANZZ Reuse (`JANZZ #2+`) — Separate UX/UI (`AddJanzzReuseView`)**:
   - Creating a second or subsequent JANZZ routes to a dedicated **`AddJanzzReuseView`** screen (`activeScreen: 'add_janzz'`) instead of prompting inline inside the conversation or form.
   - Users optionally pre-fill the new target role, select which existing JANZZ to copy from, check which shared fields (`workPermit`, `oralLanguage`, `writtenLanguage`, `educationQualification`, `educationDetails`) to carry over (`source: 'reused'`), or start fresh.
   - Once created, AJ opens the new JANZZ workspace (`isSecondJanzz: true`) and focuses only on what differs (occupation, contract, location, salary) without re-asking reused fields.

---

## 4. Voice, Audio, TTS & Language Behaviors

### 4.1 Gated Microphone Permission & Tap-to-Speak Flow
- **Permission Gating**: Microphone access is never requested on page load. When `micPermission === 'unknown'` and the user taps the mic button for the first time, AJ displays the **Microphone Permission Explainer** (`showMicExplainer: true`).
- **Tap-to-Record / Tap-to-Stop**:
  - First tap starts `MediaRecorder` (`audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, or `audio/ogg;codecs=opus`), real-time Web Audio API frequency visualization (`micLevel`), and optional parallel `SpeechRecognition` for live interim transcript preview.
  - Second tap stops recording and immediately sends the captured audio (plus `browserTranscript` hint) to `/api/aj/voice-turn`.
  - **Auto-Stop Safety Cap**: Recordings automatically stop and send at **60 seconds**.
  - **Empty/Silent Audio Protection**: Clips smaller than `300` bytes with no speech hint prompt `"No clear audio detected — tap to record again or use Type instead."`

### 4.2 Multimodal Transcription & Auto Language Switching
1. **Primary Speech Recognition**: `/api/aj/voice-turn` transcribes raw audio directly via `gemini-3.5-transcribe`, returning `{ transcript, detectedLanguage }` (`en | id | vi | de | fr | it`). If `gemini-3.5-transcribe` fails and no `browserTranscript` is available, it retries audio transcription with `gemini-3.1-flash-lite`.
2. **One-Tap Language Switch Notice**: If `detectedLanguage` is supported and differs from the active UI `language`, AJ automatically switches the UI/conversation language to match the user's spoken language and displays a persistent banner (`languageAutoNotice`) allowing **one-tap revert** back to the previous language.
3. **Graceful Speech Recognition Fallback**:
   - If browser mic permission is denied or unavailable, `inputPanelMode` switches cleanly to `'type'` (`micPermission: 'denied' | 'unavailable'`) without interrupting progress.
   - If the server returns an empty transcript (`!resp.transcript || !resp.turn`), AJ opens `Type instead` automatically and posts a gentle fallback message (`"I didn't catch clear speech just now — no worries, I opened Type instead so you can keep going smoothly."`).

### 4.3 Text-to-Speech (TTS) & Barge-In
- When `ttsEnabled` is on and `mode === 'talk'`, every AJ response is synthesized via server-side `POST /api/aj/tts` powered by **ElevenLabs (`eleven_flash_v2_5`)** using a **single consistent persona voice** across all supported languages (`en`, `id`, `vi`, `de`, `fr`, `it` passed via `language_code`).
- **Autoplay & Gesture Unlock**: Interactive triggers (`Talk`, `Send`, `Allow microphone & speak`, and the voice toggle) unlock a reused `<audio>` element on user gesture for Safari/iOS compatibility, then stream the synthesized MP3 Blob cleanly.
- **Graceful Fallback**: If `/api/aj/tts` returns an error (e.g., quota/key/network issue) or audio playback is blocked, AJ seamlessly falls back to `window.speechSynthesis` (`en-US`, `id-ID`, `vi-VN`, `de-CH`, `fr-CH`, `it-CH`).
- **Barge-In**: Tapping the mic button, toggling to manual form mode, submitting a message, or tapping **"Tap to interrupt AJ"** immediately invokes `stopSpeech()`, incrementing the request sequence, aborting any in-flight `/api/aj/tts` fetch via `AbortController`, halting `<audio>` playback, revoking object URLs, and cancelling `window.speechSynthesis`.

---

## 5. CV Import & Review — Deprecated from Onboarding (Standalone Tool)

Inline CV upload/paste cards inside AJ's conversation stage and `"Here's what I found"` / `"From CV"` / `"Check this"` per-field review workflows are **deprecated** from the main onboarding flow.
- **Standalone Menu Feature (`CvImportView`, `activeScreen: 'cv_import'`)**: CV parsing is available as a separate tool via **Menu -> Tools -> CV Import** (`NavigationDrawer`).
- Users can upload a CV (**PDF, PNG/JPG, `.txt`, `.md`**), paste plain resume text, or test market sample CVs via `POST /api/aj/parse-cv`.
- Extracted Profile and JANZZ fields are previewed cleanly on the standalone page (with `sensitivePrivate` fields filtered out), and the user may optionally click **"Apply extracted fields to Profile & JANZZ"** to populate the workspace forms directly.

---

## 6. Trust, Privacy, Validation & Matching Guardrails

| Guardrail | Scope | Exact Behavior |
| :--- | :--- | :--- |
| **Voice Identifier Spelling Reminder** | `fullName`, `contact`, `links` (`typedOnly: true`) | When spoken by voice (`source === 'voice'`), AJ saves the spoken text for convenience, attaches an advisory notice (`forceTypingReason: "Spoken by voice — double-check spelling in the form before confirming Profile."`), and reminds the user to double-check spelling before confirming the Profile journey. |
| **Sensitive / Private Never-Ask Boundary** | `maritalStatus`, `religion`, `socialTag` (`sensitivePrivate: true`) | System prompt explicitly forbids AJ from asking about them; both `applyAjTurnResponse` and `CvImportView` application silently discard any extracted values; manual form includes explicit `"Prefer not to say"` choices. |
| **Age Compliance (`birthdate`)** | Profile `birthdate` (`checkAgeFromBirthdate`) | `< 18` years flags `status: 'needs_look'`, `flaggedMinorReview: true`, and proposes the `Underage youth` review flag. `>= 50` years proposes the optional `Aged 50+` tag. |
| **Profile Journey Confirmation Gate** | Profile -> JANZZ transition (`onAnswerDp1('continue')`) | Blocks transition if any of `profileName`, `fullName`, `residence`, or `contact` is empty; focuses/opens the mobile edit sheet on the missing essential field. On success, sets `profile.journeyConfirmed = true`. |
| **Minimum Viable JANZZ Matching** | `computeDynamicMatches` | Requires non-empty `occupation`, `desiredWorkPlace`, `contractType`, plus `paidExperience`, `mainSkills`, or `firstJobMode` before returning ranked matches. |
| **Grounded About Me** | `getConfirmedAboutMeSources` & `/api/aj/about-me` | Only saved non-sensitive Profile & JANZZ fields (excluding internal `title`, `profileName`, `profilePicture`) are passed to Gemini so nothing fabricated or private enters the summary. |

---

## 7. Dynamic Priority, Derived Fields & Ontology Disambiguation

### 7.1 Automatic Derived Fields (`applyFieldUpdate` & `recomputeTierStatuses`)
- **Profile Handle (`profileName`)**: Automatically derived from `fullName` + `occupation` (e.g., `budi.santoso-nurse`) when `fullName` is entered and `profileName` is still empty.
- **JANZZ Title (`title`)**: Automatically derived (`"<Occupation> · <City>"` or `"<Occupation>"`) whenever `occupation` changes and `title` has `source === 'inferred'`.
- **Highest Education (`highestEducation`)**: When `educationQualification` or `educationDetails` is updated on a JANZZ and Profile `highestEducation` is still empty, derives a standardized ISCED level (`ISCED 3` to `ISCED 8`).

### 7.2 Dynamic Field Promotion (`getEffectiveTier`)
Although the UI groups fields into plain sections (`Essentials`, `Additional details`, `Background & optional personal details`) without exposing tier numbers, the agent engine dynamically shifts field priority (`getEffectiveTier`) based on context:
- **First-Job Mode (`firstJobMode` / `indicatesFirstJob`)**: Swaps `educationQualification` up into essentials (priority 1) and defers `paidExperience` to priority 2; also proposes the optional `First job` tag.
- **Vehicle / Machine Mode (`vehicleMode` / `impliesVehicle` / `detectVehicleOccupation`)**: Automatically promotes `vehicleMachine` (driving licenses, forklift/machine certificates) into essentials (priority 1) for roles matching `driver`, `chauffeur`, `forklift`, `truck`, `courier`, `logistics`, `crane`, `excavator`, `machine operator`, or `transport`.
- **Market-Specific Language Priority**: In `CH`, `oralLanguage` is priority 1 (essential for multilingual cantons); in `ID` and `VN`, `oralLanguage` is priority 2 (supporting detail).

### 7.3 Two-Level Occupation Disambiguation & Dual Directions
- **Broad Title Disambiguation**: Broad occupations (`nurse`, `driver`, `developer`, `engineer`, etc.) set `needsOntologyDisambiguation: true` and present a **2-level interactive chip picker** (`ontologyPrompt` — e.g., `Registered Nurse` -> `Registered Nurse — ICU / Critical Care`), backed by built-in `ONTOLOGY_TREES` fallbacks (`nurse`, `driver`, `developer`) in addition to model-provided candidates. Users may also keep their exact phrasing (`onKeepRawOntology`) or type a custom title.
- **Dual Career Directions**: When a user expresses two distinct occupations (`twoDirectionsDetected`), AJ notes the split so a separate focused JANZZ can be created via `AddJanzzReuseView`.

---

## 8. About Me Generation, Review & Publishing Flow

1. **About Me Generation (`JanzzFinishView` + `POST /api/aj/about-me`)**:
   - Writes a natural **2–4 sentence** first-person summary grounded strictly in saved Profile & JANZZ details (`occupation`, `paidExperience`, `mainSkills`, `desiredWorkPlace`, `availability`, `oralLanguage`, `workPermit`, etc.) in the active UI language.
   - Returns `{ aboutMe, usedFieldKeys }` so the UI displays **source attribution chips** showing exactly which details were used.
   - Supports **Regenerate**, **direct manual editing**, and **instruction-based refinement** (e.g., `"Make it shorter"`, `"Emphasize ICU experience"`).
   - **Explicit Acceptance Required**: Editing or regenerating sets `aboutMe.accepted = false`; the user must explicitly accept before proceeding to Review & Publish.
2. **Cover Photo Step**: Supports custom image upload with 16:9 crop and preview, curated preset backgrounds, or explicit skip.
3. **Journey-End Review & Publish (`JanzzReviewView`)**:
   - Summarizes Profile details, Essential and Additional JANZZ fields, About Me, and Cover Photo.
   - Requires checking the accuracy confirmation box and clicking **"Confirm & publish JANZZ"** to confirm the full JANZZ journey (`journeyConfirmed: true`) and transition `publishStatus` from `'draft'` to `'published'`.
   - If the user skips the Finish step to view job matches early, `getFinishingTouchesStatus` triggers a persistent **"Finishing touches"** reminder card on the Matches and Overview Dashboard until About Me is accepted and the JANZZ is published.

---

## 9. Synchronization, Persistence & Deferred Return

- **Bidirectional Conversation <-> Form Sync**:
  - Every field update from voice or text highlights the updated form field for `2.8s` (`justUpdatedKeys`) and triggers a live status toast.
  - Desktop displays a synchronized two-column layout (AJ conversation left, structured form right); mobile and Mobile Preview mode (`< 1024px`) switch to a conversation-first stage where tapping any field opens a focused **bottom-sheet modal** (`MobileFieldSheet.tsx`) for manual editing.
  - Users can switch freely between **Talk with AJ** (`mode: 'talk'`) and **Fill manually** (`mode: 'fill_myself'`, which mutes TTS) without losing context.
- **Autosave & Resume (`localStorage` key `janzz_aj_onboarding_v4`)**:
  - Automatically persists session state after the first interaction/edit.
  - `buildResumeGreeting` adapts the resume prompt to the exact checkpoint (Profile essentials / journey-end confirmation, JANZZ essentials, Finish step, or pending decision point).
  - Top navigation includes **Hamburger Menu** (cross-screen drawer including **CV Import** tool), **Reset** (clears session and starts fresh), and **Prototype States** selector (covering 13 interactive states, including `Add JANZZ #2+ (Reuse UX)`, `Standalone CV Import Tool`, and `Simulate +8h return`).
- **8-Hour Deferred Resurfacing (`simulatedHoursElapsed >= 8`)**:
  - Skipped/parked fields (`status === 'parked'`) are suppressed during the active session (`getNextUnfilledFields`) and resurfaced **at most once** (`deferredCount < 1`) when returning after 8+ hours (`simulate_8h_return`).
