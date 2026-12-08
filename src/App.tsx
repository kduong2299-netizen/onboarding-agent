/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FIELD_REGISTRY,
  MARKET_CONFIG,
  ONTOLOGY_TREES,
  UI_COPY,
} from './data/fieldRegistry';
import {
  AjTurnResponse,
  AppLanguage,
  CvExtractionResponse,
  FieldEntry,
  FieldKey,
  InteractionMode,
  JanzzRecord,
  JourneyType,
  MarketCode,
  OnboardingSessionState,
  OntologyChipOption,
  TierNumber,
} from './types/onboarding';
import {
  checkAgeFromBirthdate,
  clearSavedSession,
  createEmptyJanzz,
  createInitialSession,
  deriveHighestEducation,
  detectVehicleOccupation,
  generateJanzzTitle,
  getActiveJanzz,
  getNextUnfilledFields,
  isTierComplete,
  loadSavedSession,
  proposeProfileName,
  saveSession,
} from './utils/onboardingEngine';
import { ChapterScreen } from './components/ChapterScreen';
import { CvVerificationView } from './components/CvVerificationView';
import { LobbyScreen } from './components/LobbyScreen';
import { ManualEditModal } from './components/ManualEditModal';
import { DashboardView, MatchesView } from './components/MatchesAndDashboard';
import { OnboardingWorkspace } from './components/OnboardingWorkspace';
import { AjMascot } from './components/AjMascot';

async function safeFetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(url, options);
  const raw = await resp.text();
  let parsed: Record<string, unknown> | null = null;
  try {
    parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : null;
  } catch {
    if (resp.status === 404) {
      throw new Error(
        `API route ${url} returned 404. Redeploy with the /api serverless functions and verify GEMINI_API_KEY is set.`
      );
    }
    if (resp.status === 413) {
      throw new Error('Audio clip or CV file is too large (max ~4 MB). Please send a shorter clip.');
    }
    throw new Error(`AJ service returned an unexpected response (HTTP ${resp.status}). Please tap Retry.`);
  }
  if (!resp.ok) {
    const errMsg =
      parsed && typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error
        : `AJ request failed (HTTP ${resp.status})`;
    throw new Error(errMsg);
  }
  if (!parsed) {
    throw new Error('AJ returned an empty response. Please try again.');
  }
  return parsed as unknown as T;
}

function normalizeFieldKey(rawKey: string, activeJourney: JourneyType): FieldKey | null {
  if (!rawKey) return null;
  const direct = FIELD_REGISTRY.find((r) => r.key === rawKey);
  if (direct) return direct.key;

  const normalized = rawKey.trim().toLowerCase().replace(/[\s-]+/g, '_');
  const caseMatch = FIELD_REGISTRY.find((r) => r.key.toLowerCase() === normalized.replace(/_/g, ''));
  if (caseMatch) return caseMatch.key;

  const aliasMap: Record<string, FieldKey> = {
    name: 'fullName',
    full_name: 'fullName',
    candidate_name: 'fullName',
    profile_name: 'profileName',
    handle: 'profileName',
    username: 'profileName',
    city: 'residence',
    residence_city: 'residence',
    home_city: 'residence',
    current_city: 'residence',
    current_location: 'residence',
    location: activeJourney === 'profile' ? 'residence' : 'desiredWorkPlace',
    email: 'contact',
    phone: 'contact',
    phone_number: 'contact',
    whatsapp: 'contact',
    contact_info: 'contact',
    contact_details: 'contact',
    street: 'streetState',
    state: 'streetState',
    canton: 'streetState',
    street_state: 'streetState',
    nationality: 'nationalities',
    citizenship: 'nationalities',
    education: activeJourney === 'profile' ? 'highestEducation' : 'educationQualification',
    highest_education: 'highestEducation',
    education_level: 'highestEducation',
    education_qualification: 'educationQualification',
    education_details: 'educationDetails',
    link: 'links',
    portfolio: 'links',
    linkedin: 'links',
    website: 'links',
    github: 'links',
    job: 'occupation',
    role: 'occupation',
    job_title: 'occupation',
    position: 'occupation',
    profession: 'occupation',
    target_role: 'occupation',
    experience: 'paidExperience',
    work_experience: 'paidExperience',
    years_of_experience: 'paidExperience',
    paid_experience: 'paidExperience',
    contract: 'contractType',
    contract_type: 'contractType',
    employment_type: 'contractType',
    skills: 'mainSkills',
    key_skills: 'mainSkills',
    main_skills: 'mainSkills',
    full_skills: 'fullSkillsLevels',
    permit: 'workPermit',
    visa: 'workPermit',
    authorization: 'workPermit',
    authorizations: 'workPermit',
    work_permit: 'workPermit',
    work_authorization: 'workPermit',
    workplace: 'desiredWorkPlace',
    work_location: 'desiredWorkPlace',
    desired_location: 'desiredWorkPlace',
    desired_work_place: 'desiredWorkPlace',
    preferred_location: 'desiredWorkPlace',
    start_date: 'availability',
    availability_date: 'availability',
    when_available: 'availability',
    language: 'oralLanguage',
    languages: 'oralLanguage',
    spoken_language: 'oralLanguage',
    spoken_languages: 'oralLanguage',
    oral_language: 'oralLanguage',
    oral_languages: 'oralLanguage',
    written_language: 'writtenLanguage',
    written_languages: 'writtenLanguage',
    vehicle: 'vehicleMachine',
    license: 'vehicleMachine',
    driving_license: 'vehicleMachine',
    vehicle_machine: 'vehicleMachine',
    salary: 'desiredSalary',
    expected_salary: 'desiredSalary',
    desired_salary: 'desiredSalary',
    industry: 'targetIndustries',
    industries: 'targetIndustries',
    target_industries: 'targetIndustries',
    specialization: 'specializations',
    specialty: 'specializations',
    function: 'functionsRoles',
    functions: 'functionsRoles',
    functions_roles: 'functionsRoles',
    earlier_jobs: 'earlierJobs',
    past_jobs: 'earlierJobs',
    birth_place: 'placeOfBirth',
    place_of_birth: 'placeOfBirth',
    date_of_birth: 'birthdate',
    dob: 'birthdate',
  };

  return aliasMap[normalized] || null;
}

export default function App() {
  const [savedSession, setSavedSession] = useState<OnboardingSessionState | null>(() =>
    loadSavedSession()
  );
  const [state, setState] = useState<OnboardingSessionState>(() => createInitialSession('ID'));
  const stateRef = useRef<OnboardingSessionState>(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const [ajMood, setAjMood] = useState<'idle' | 'listening' | 'thinking' | 'speaking' | 'happy'>('idle');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isAgentBusy, setIsAgentBusy] = useState(false);
  const [busyStageLabel, setBusyStageLabel] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [justUpdatedKeys, setJustUpdatedKeys] = useState<FieldKey[]>([]);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvError, setCvError] = useState<string | null>(null);
  const [cvSummary, setCvSummary] = useState('');
  const [suggestedReplies, setSuggestedReplies] = useState<string[]>([]);
  const [manualEditTarget, setManualEditTarget] = useState<{
    journey: JourneyType;
    key: FieldKey;
  } | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<{
    type: 'field' | 'janzz';
    journey?: JourneyType;
    key?: FieldKey;
    itemText?: string;
    janzz?: JanzzRecord;
    label: string;
  } | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setActionToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 3200);
  }, []);

  const markFieldsSynced = useCallback((keys: FieldKey[]) => {
    const unique = Array.from(new Set(keys));
    if (unique.length === 0) return;
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    setJustUpdatedKeys(unique);
    highlightTimerRef.current = window.setTimeout(() => {
      setJustUpdatedKeys([]);
    }, 2800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  // Autosave whenever user has progressed beyond Lobby (FR-50)
  useEffect(() => {
    if (state.activeScreen !== 'lobby') {
      saveSession(state);
    }
  }, [state]);

  // Browser TTS voice readout with instant barge-in (< 200ms) (FR-30, FR-35)
  const stopSpeech = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setAjMood((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const speakText = useCallback(
    (text: string, lang: AppLanguage) => {
      if (!ttsEnabled || stateRef.current.mode !== 'talk') return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const langMap: Record<AppLanguage, string> = {
          en: 'en-US',
          id: 'id-ID',
          vi: 'vi-VN',
          de: 'de-CH',
          fr: 'fr-CH',
          it: 'it-CH',
        };
        utter.lang = langMap[lang] || 'en-US';
        utter.rate = 1.04;
        utter.onstart = () => {
          setIsSpeaking(true);
          setAjMood('speaking');
        };
        utter.onend = () => {
          setIsSpeaking(false);
          setAjMood('idle');
        };
        utter.onerror = () => {
          setIsSpeaking(false);
          setAjMood('idle');
        };
        window.speechSynthesis.speak(utter);
      } catch {
        setIsSpeaking(false);
      }
    },
    [ttsEnabled]
  );

  const pushAjMessage = useCallback(
    (
      text: string,
      helperText?: string,
      replies: string[] = [],
      langOverride?: AppLanguage
    ) => {
      setState((prev) => ({
        ...prev,
        transcript: [
          ...prev.transcript,
          {
            id: `aj-${Date.now()}`,
            speaker: 'aj',
            text,
            helperText,
            timestamp: Date.now(),
          },
        ],
      }));
      setSuggestedReplies(replies);
      speakText(text, langOverride || stateRef.current.language);
    },
    [speakText]
  );

  // Sync tier completion checkmarks automatically
  const recomputeTierStatuses = (next: OnboardingSessionState): OnboardingSessionState => {
    const pT1 = isTierComplete('profile', 1, next);
    const pT2 = isTierComplete('profile', 2, next);
    const pT3 = isTierComplete('profile', 3, next);

    const updatedProfile = {
      ...next.profile,
      tierStatus: {
        1: pT1 ? 'done' : next.activeJourney === 'profile' && next.activeTier === 1 ? 'active' : 'pending',
        2: pT2 ? 'done' : next.activeJourney === 'profile' && next.activeTier === 2 ? 'active' : 'pending',
        3: pT3 ? 'done' : next.activeJourney === 'profile' && next.activeTier === 3 ? 'active' : 'pending',
      } as Record<TierNumber, 'pending' | 'active' | 'done'>,
    };

    const updatedJanzzs = next.janzzs.map((j) => {
      const jT1 = isTierComplete('janzz', 1, next, j);
      const jT2 = isTierComplete('janzz', 2, next, j);
      const jT3 = isTierComplete('janzz', 3, next, j);

      // Auto-generate title whenever occupation or desiredWorkPlace updates
      const nextFields = { ...j.fields };
      if (nextFields.occupation?.value && (!nextFields.title || nextFields.title.source === 'inferred')) {
        nextFields.title = {
          key: 'title',
          value: generateJanzzTitle(j),
          status: 'confirmed',
          source: 'inferred',
          confirmed: true,
        };
      }

      return {
        ...j,
        fields: nextFields,
        tierStatus: {
          1: jT1 ? 'done' : next.activeJourney === 'janzz' && next.activeTier === 1 ? 'active' : 'pending',
          2: jT2 ? 'done' : next.activeJourney === 'janzz' && next.activeTier === 2 ? 'active' : 'pending',
          3: jT3 ? 'done' : next.activeJourney === 'janzz' && next.activeTier === 3 ? 'active' : 'pending',
        } as Record<TierNumber, 'pending' | 'active' | 'done'>,
      };
    });

    return { ...next, profile: updatedProfile, janzzs: updatedJanzzs };
  };

  // Apply a field update cleanly across Profile or active JANZZ
  const applyFieldUpdate = (
    prev: OnboardingSessionState,
    journey: JourneyType,
    key: FieldKey,
    entry: FieldEntry
  ): OnboardingSessionState => {
    if (journey === 'profile') {
      const nextFields = { ...prev.profile.fields, [key]: entry };
      // Propose unique profileName automatically once fullName is saved (PRD §4.1)
      if (key === 'fullName' && entry.value && !nextFields.profileName?.value) {
        const activeJ = getActiveJanzz(prev);
        nextFields.profileName = {
          key: 'profileName',
          value: proposeProfileName(entry.value, activeJ.fields.occupation?.value),
          status: entry.confirmed ? 'confirmed' : 'draft',
          source: 'inferred',
          confirmed: entry.confirmed,
        };
      }
      const nextState = recomputeTierStatuses({
        ...prev,
        profile: { ...prev.profile, fields: nextFields },
      });
      const activeJ = getActiveJanzz(nextState);
      const remaining = getNextUnfilledFields(
        nextState.activeJourney,
        nextState.activeTier,
        nextState,
        activeJ
      ) as FieldKey[];
      return {
        ...nextState,
        listeningTargetKey: remaining[0] || null,
      };
    } else {
      const nextJanzzs = prev.janzzs.map((j) => {
        if (j.id !== prev.activeJanzzId) return j;
        const nextFields = { ...j.fields, [key]: entry };
        let vehicleMode = j.vehicleMode;
        if (key === 'occupation' && detectVehicleOccupation(entry.value)) {
          vehicleMode = true;
        }
        return { ...j, vehicleMode, fields: nextFields };
      });

      // FR-41: Derive highestEducation for Profile when JANZZ educationQualification/Details set
      let nextProfileFields = prev.profile.fields;
      if (
        (key === 'educationQualification' || key === 'educationDetails') &&
        entry.value.trim() &&
        !prev.profile.fields.highestEducation?.confirmed
      ) {
        nextProfileFields = {
          ...prev.profile.fields,
          highestEducation: {
            key: 'highestEducation',
            value: deriveHighestEducation(entry.value),
            status: 'draft',
            source: 'inferred',
            confirmed: false,
          },
        };
      }

      const nextState = recomputeTierStatuses({
        ...prev,
        profile: { ...prev.profile, fields: nextProfileFields },
        janzzs: nextJanzzs,
      });
      const activeJ = getActiveJanzz(nextState);
      const remaining = getNextUnfilledFields(
        nextState.activeJourney,
        nextState.activeTier,
        nextState,
        activeJ
      ) as FieldKey[];
      return {
        ...nextState,
        listeningTargetKey: remaining[0] || null,
      };
    }
  };

  // Lobby: Start fresh onboarding
  const handleStartFresh = () => {
    const initial = createInitialSession(state.market);
    initial.language = state.language;
    initial.mode = state.mode;
    initial.micPermission = state.micPermission;
    initial.activeScreen = 'chapter_profile';
    initial.activeJourney = 'profile';
    initial.activeTier = 1;
    setState(initial);
    setApiError(null);
  };

  // Lobby: CV processing via Gemini /api/aj/parse-cv
  const processCvPayload = async (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }) => {
    setCvLoading(true);
    setCvError(null);
    try {
      const parsed = await safeFetchJson<CvExtractionResponse>('/api/aj/parse-cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          market: state.market,
          language: state.language,
        }),
      });
      let next = createInitialSession(state.market);
      next.language = state.language;
      next.mode = state.mode;
      next.micPermission = state.micPermission;
      next.cvUploadedName = payload.fileName;
      next.activeScreen = 'cv_reading';

      for (const item of parsed.extracted || []) {
        const resolvedKey = normalizeFieldKey(String(item.key), 'janzz');
        const reg = resolvedKey ? FIELD_REGISTRY.find((r) => r.key === resolvedKey) : null;
        if (!reg) continue;
        const entry: FieldEntry = {
          key: reg.key,
          value: item.value,
          items: item.items && item.items.length > 0 ? item.items : undefined,
          status: item.confidence < 0.7 ? 'needs_look' : 'draft',
          source: 'cv',
          confidence: item.confidence,
          confirmed: false, // FR-02: AJ verifies CV values, never accepts silently
        };
        next = applyFieldUpdate(next, reg.journey, reg.key, entry);
      }

      if (parsed.firstJobInferred) {
        next.janzzs = next.janzzs.map((j) => ({ ...j, firstJobMode: true }));
        next.socialTagProposal = {
          tag: 'First job',
          reason: 'Your CV shows you are seeking your first full-time role.',
        };
      }
      if (parsed.vehicleInferred) {
        next.janzzs = next.janzzs.map((j) => ({ ...j, vehicleMode: true }));
      }
      if (parsed.detectedDirections && parsed.detectedDirections.length >= 2) {
        next.splitProposal = {
          roleA: parsed.detectedDirections[0],
          roleB: parsed.detectedDirections[1],
        };
      }

      setCvSummary(parsed.summary || 'Extracted your key background fields for review.');
      setState(next);
    } catch (err: unknown) {
      setCvError(err instanceof Error ? err.message : 'CV upload error');
    } finally {
      setCvLoading(false);
    }
  };

  const handleUploadCvFile = (file: File) => {
    const reader = new FileReader();
    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      reader.onload = () => {
        processCvPayload({
          fileName: file.name,
          mimeType: 'text/plain',
          textContent: String(reader.result || ''),
        });
      };
      reader.readAsText(file);
    } else {
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const base64Data = dataUrl.split(',')[1] || '';
        processCvPayload({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUseSampleCv = () => {
    const cfg = MARKET_CONFIG[state.market];
    processCvPayload({
      fileName: `${cfg.sampleCvLabel}.txt`,
      mimeType: 'text/plain',
      textContent: cfg.sampleCvText,
    });
  };

  // Start conversational workspace for a journey + tier
  const enterWorkspace = (journey: JourneyType, tier: TierNumber, customMode?: InteractionMode) => {
    const current = stateRef.current;
    const activeJanzz = getActiveJanzz(current);
    const nextKeys = getNextUnfilledFields(journey, tier, current, activeJanzz) as FieldKey[];
    const firstTarget = nextKeys[0] || null;
    const targetName = current.profile.fields.fullName?.value?.split(' ')[0];

    let openingText = '';
    let helperText = '';
    let replies: string[] = [];

    if (journey === 'profile' && tier === 1) {
      const drafts = Object.values(current.profile.fields).filter((f) => f && f.value && !f.confirmed);
      if (drafts.length > 0) {
        openingText = `Thanks${targetName ? `, ${targetName}` : ''}! I pre-filled ${drafts.length} profile details from your CV — can you confirm your city, and tap any identifier card to verify via the bottom sheet?`;
        helperText = 'Tap any card anytime to open the bottom sheet and confirm or edit manually.';
        replies = ['Confirm all profile drafts', 'Let me review them'];
      } else {
        openingText =
          "Let's set up your Profile essentials. Where are you based right now? For your full name and contact, tap those cards to fill them in the bottom sheet.";
        helperText = 'Your Profile is separate from your job searches and stays reusable.';
        replies = [`I'm based in ${MARKET_CONFIG[current.market].defaultCity}`];
      }
    } else if (journey === 'janzz' && tier === 1) {
      const drafts = Object.values(activeJanzz.fields).filter((f) => f && f.value && !f.confirmed);
      if (drafts.length > 0) {
        openingText = `${targetName ? `${targetName}, ` : ''}I drafted your ${activeJanzz.fields.occupation?.value || 'role'} details from your CV. Want to confirm them or adjust your availability and work permit?`;
        helperText = 'Unconfirmed drafts wait for your verification before matching runs.';
        replies = ['Confirm my role & skills', 'Available as soon as possible'];
      } else {
        openingText =
          'What kind of work are you looking for, where would you like to work, and what contract type fits you best?';
        helperText = 'Speak naturally — AJ captures multiple details into your cards in one turn.';
        replies = [
          current.market === 'CH'
            ? 'Forklift driver in Zurich, permanent full-time'
            : current.market === 'ID'
              ? 'Registered Nurse, permanent, willing to relocate to Switzerland'
              : 'Junior Software Developer in Ho Chi Minh City, first job',
        ];
      }
    } else {
      openingText = `Let's refine ${journey === 'profile' ? 'Profile' : 'JANZZ'} Tier ${tier}. Tell me anything you'd like to add, or tap any card to fill manually.`;
      replies = ['Skip optional items for now'];
    }

    setState((prev) => ({
      ...prev,
      mode: customMode || prev.mode,
      activeScreen: 'workspace',
      activeJourney: journey,
      activeTier: tier,
      listeningTargetKey: firstTarget,
    }));

    pushAjMessage(openingText, helperText, replies);
  };

  const buildAgentContextPayload = (currentState: OnboardingSessionState) => {
    const activeJanzz = getActiveJanzz(currentState);
    const activeFieldsMap =
      currentState.activeJourney === 'profile' ? currentState.profile.fields : activeJanzz.fields;

    const knownSummary = [
      ...Object.values(currentState.profile.fields)
        .filter((f) => f?.confirmed)
        .map((f) => `profile.${f!.key}=${f!.value}`),
      ...Object.values(activeJanzz.fields)
        .filter((f) => f?.confirmed)
        .map((f) => `janzz.${f!.key}=${f!.value}`),
    ].join('; ');

    const draftSummary = Object.values(activeFieldsMap)
      .filter((f) => f && f.value && !f.confirmed)
      .map((f) => `${f!.key}="${f!.value}" (source:${f!.source})`)
      .join('; ');

    const missingKeys = getNextUnfilledFields(
      currentState.activeJourney,
      currentState.activeTier,
      currentState,
      activeJanzz
    ) as FieldKey[];

    const recentHistory = currentState.transcript.slice(-4).map((t) => ({
      speaker: t.speaker,
      text: t.text,
    }));

    return {
      market: currentState.market,
      language: currentState.language,
      activeJourney: currentState.activeJourney,
      activeTier: currentState.activeTier,
      currentTargetKeys: currentState.listeningTargetKey
        ? [currentState.listeningTargetKey]
        : missingKeys.slice(0, 2),
      knownFieldsSummary: knownSummary,
      missingFieldsSummary: missingKeys.join(', '),
      draftFieldsToVerify: draftSummary,
      isSecondJanzz: activeJanzz.index >= 2,
      recentHistory,
    };
  };

  const applyAjTurnResponse = (ajResp: AjTurnResponse, source: 'voice' | 'typed') => {
    const syncedKeys: FieldKey[] = [];
    const currentSnapshot = stateRef.current;
    let next: OnboardingSessionState = { ...currentSnapshot };

    // Apply confirmations detected from conversation
    if (ajResp.confirmationsDetected && ajResp.confirmationsDetected.length > 0) {
      for (const rawCKey of ajResp.confirmationsDetected) {
        const cKey = normalizeFieldKey(String(rawCKey), next.activeJourney);
        const reg = cKey ? FIELD_REGISTRY.find((r) => r.key === cKey) : null;
        if (!reg) continue;
        const currentEntry =
          reg.journey === 'profile'
            ? next.profile.fields[reg.key]
            : getActiveJanzz(next).fields[reg.key];
        if (currentEntry) {
          next = applyFieldUpdate(next, reg.journey, reg.key, {
            ...currentEntry,
            status: 'confirmed',
            confirmed: true,
          });
          syncedKeys.push(reg.key);
        }
      }
    }

    // Apply extracted fields (including opportunistic capture across tiers/journeys! FR-23)
    for (const ext of ajResp.extractedFields || []) {
      const resolvedKey = normalizeFieldKey(String(ext.key), next.activeJourney);
      const reg = resolvedKey ? FIELD_REGISTRY.find((r) => r.key === resolvedKey) : null;
      if (!reg) continue;

      // FR-60: Never accept sensitive fields via voice
      if (reg.sensitivePrivate) continue;

      // FR-31: Identifiers (name, contact, URLs) are verified via manual bottom sheet
      if (reg.typedOnly && (source === 'voice' || ext.isIdentifierAttemptedByVoice)) {
        next = applyFieldUpdate(next, reg.journey, reg.key, {
          key: reg.key,
          value: ext.value,
          status: 'needs_look',
          source: 'voice',
          confidence: ext.confidence,
          confirmed: false,
          forceTypingReason: 'Tap this card to verify or edit in the bottom sheet.',
        });
        syncedKeys.push(reg.key);
        continue;
      }

      const isConfirmed =
        !ext.needsConfirmation && ext.confidence >= 0.72 && !ext.needsOntologyDisambiguation;
      const entry: FieldEntry = {
        key: reg.key,
        value: ext.value,
        items: ext.items && ext.items.length > 0 ? ext.items : undefined,
        status: isConfirmed ? 'confirmed' : 'draft',
        source: source === 'voice' ? 'voice' : 'typed',
        confidence: ext.confidence,
        confirmed: isConfirmed,
      };

      next = applyFieldUpdate(next, reg.journey, reg.key, entry);
      syncedKeys.push(reg.key);

      // FR-27: Dynamic tiers
      if (ext.indicatesFirstJob) {
        next.janzzs = next.janzzs.map((j) =>
          j.id === next.activeJanzzId ? { ...j, firstJobMode: true } : j
        );
        next.socialTagProposal = {
          tag: 'First job',
          reason: 'You mentioned this is your first job — add this optional tag?',
        };
      }
      if (ext.impliesVehicle) {
        next.janzzs = next.janzzs.map((j) =>
          j.id === next.activeJanzzId ? { ...j, vehicleMode: true } : j
        );
      }
      // FR-63: Minor check
      if (ext.impliesMinor) {
        next = applyFieldUpdate(next, reg.journey, reg.key, {
          ...entry,
          status: 'needs_look',
          confirmed: false,
          flaggedMinorReview: true,
        });
      }
      // FR-25: Ontology disambiguation chips
      if (ext.needsOntologyDisambiguation) {
        const lower = ext.value.toLowerCase();
        const fallbackTree =
          lower.includes('nurse') || lower.includes('care')
            ? ONTOLOGY_TREES.nurse
            : lower.includes('driver') || lower.includes('forklift')
              ? ONTOLOGY_TREES.driver
              : lower.includes('dev') || lower.includes('software')
                ? ONTOLOGY_TREES.developer
                : ext.ontologyCandidates || [];

        if (fallbackTree.length > 0) {
          next.ontologyPrompt = {
            fieldKey: reg.key,
            rawValue: ext.value,
            level: 1,
            candidates: fallbackTree,
          };
        }
      }
      // FR-44: Two job directions split proposal
      if (ext.twoDirectionsDetected) {
        next.splitProposal = ext.twoDirectionsDetected;
      }
    }

    const normalizedNextTargets = (ajResp.nextTargetKeys || [])
      .map((k) => normalizeFieldKey(String(k), next.activeJourney))
      .filter((k): k is FieldKey => Boolean(k));

    if (normalizedNextTargets.length > 0) {
      next.listeningTargetKey = normalizedNextTargets[0];
    }

    next = recomputeTierStatuses(next);
    setState(next);

    if (syncedKeys.length > 0) {
      markFieldsSynced(syncedKeys);
      const uniqueCount = new Set(syncedKeys).size;
      const firstLabel =
        FIELD_REGISTRY.find((r) => r.key === syncedKeys[0])?.label || 'field';
      showToast(
        uniqueCount === 1
          ? `Synced ${firstLabel} from ${source === 'voice' ? 'voice' : 'your reply'}`
          : `Synced ${uniqueCount} fields from ${source === 'voice' ? 'voice' : 'your reply'}`
      );
    }

    setAjMood('idle');
    pushAjMessage(ajResp.ajMessage, ajResp.helperText, ajResp.suggestedReplies || []);
  };

  // High-accuracy Voice Turn: Audio Blob -> Gemini Transcribe + Extract in 1 round-trip
  const handleSendVoiceAudio = async (
    audioBase64: string,
    mimeType: string,
    browserTranscript?: string
  ) => {
    stopSpeech();
    setApiError(null);
    setIsAgentBusy(true);
    setBusyStageLabel('Transcribing your voice...');
    setAjMood('thinking');

    const snapshot = stateRef.current;
    const contextPayload = buildAgentContextPayload(snapshot);

    try {
      const resp = await safeFetchJson<{ transcript: string; turn: AjTurnResponse | null }>(
        '/api/aj/voice-turn',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType,
            browserTranscript,
            inputSource: 'voice',
            userMessage: browserTranscript || '',
            ...contextPayload,
          }),
        }
      );

      if (!resp.transcript || !resp.turn) {
        setAjMood('idle');
        setApiError('No clear speech detected — tap to record again or type below.');
        return;
      }

      const userTurnId = `usr-${Date.now()}`;
      setState((prev) => ({
        ...prev,
        transcript: [
          ...prev.transcript,
          { id: userTurnId, speaker: 'user', text: resp.transcript, timestamp: Date.now() },
        ],
      }));
      // Ensure stateRef sees the appended user turn immediately before applyAjTurnResponse runs
      stateRef.current = {
        ...stateRef.current,
        transcript: [
          ...stateRef.current.transcript,
          { id: userTurnId, speaker: 'user', text: resp.transcript, timestamp: Date.now() },
        ],
      };

      applyAjTurnResponse(resp.turn, 'voice');
    } catch (err: unknown) {
      setAjMood('idle');
      setApiError(err instanceof Error ? err.message : 'Unable to transcribe audio right now.');
    } finally {
      setIsAgentBusy(false);
      setBusyStageLabel(null);
    }
  };

  // Conversational Turn to Gemini (/api/aj/converse)
  const handleSendUserTurn = async (text: string, source: 'voice' | 'typed') => {
    stopSpeech();
    setApiError(null);
    setIsAgentBusy(true);
    setBusyStageLabel('AJ is updating your cards...');
    setAjMood('thinking');

    const userTurnId = `usr-${Date.now()}`;
    const userTurn = {
      id: userTurnId,
      speaker: 'user' as const,
      text,
      timestamp: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      transcript: [...prev.transcript, userTurn],
    }));

    const snapshot = stateRef.current;
    const contextPayload = buildAgentContextPayload(snapshot);

    try {
      const ajResp = await safeFetchJson<AjTurnResponse>('/api/aj/converse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userMessage: text,
          inputSource: source,
          ...contextPayload,
        }),
      });

      stateRef.current = {
        ...stateRef.current,
        transcript: stateRef.current.transcript.some((t) => t.id === userTurnId)
          ? stateRef.current.transcript
          : [...stateRef.current.transcript, userTurn],
      };

      applyAjTurnResponse(ajResp, source);
    } catch (err: unknown) {
      setAjMood('idle');
      setApiError(err instanceof Error ? err.message : 'Unable to reach AJ service');
    } finally {
      setIsAgentBusy(false);
      setBusyStageLabel(null);
    }
  };

  // Manual edit save (Bottom Sheet)
  const handleSaveManualEdit = (
    key: FieldKey,
    value: string,
    items?: string[],
    meta?: FieldEntry['meta']
  ) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
    const journey = manualEditTarget?.journey || reg.journey;

    let flaggedMinor = false;
    let derived50Plus = false;
    if (key === 'birthdate') {
      const ageInfo = checkAgeFromBirthdate(value);
      flaggedMinor = ageInfo.isMinor;
      derived50Plus = ageInfo.is50Plus;
    }

    setState((prev) => {
      let next = applyFieldUpdate(prev, journey, key, {
        key,
        value,
        items,
        status: flaggedMinor ? 'needs_look' : 'confirmed',
        source: 'typed',
        confidence: 1,
        confirmed: !flaggedMinor,
        flaggedMinorReview: flaggedMinor,
        meta,
      });

      if (derived50Plus) {
        next.socialTagProposal = {
          tag: 'Aged 50+',
          reason: 'Based on your birthdate, would you like to include the Aged 50+ tag?',
        };
      }
      if (flaggedMinor) {
        next.socialTagProposal = {
          tag: 'Underage youth',
          reason: 'Birthdate indicates under 18. Flagged for underage review.',
        };
      }
      return next;
    });

    markFieldsSynced([key]);
    showToast(`Saved ${reg.label}`);
    setManualEditTarget(null);
  };

  // FR-26: Confirm card before EVERY removal
  const executeConfirmedRemoval = () => {
    if (!pendingRemoval) return;
    if (pendingRemoval.type === 'janzz' && pendingRemoval.janzz) {
      setState((prev) => {
        const remaining = prev.janzzs.filter((j) => j.id !== pendingRemoval.janzz!.id);
        return {
          ...prev,
          janzzs: remaining,
          activeJanzzId: remaining[0]?.id || '',
        };
      });
      showToast(`Removed ${pendingRemoval.label}`);
    } else if (pendingRemoval.type === 'field' && pendingRemoval.key) {
      const targetKey = pendingRemoval.key;
      const journey =
        pendingRemoval.journey ||
        FIELD_REGISTRY.find((r) => r.key === targetKey)?.journey ||
        state.activeJourney;

      setState((prev) => {
        if (journey === 'profile') {
          const nextFields = { ...prev.profile.fields };
          const cur = nextFields[targetKey];
          if (pendingRemoval.itemText && cur?.items) {
            const kept = cur.items.filter((x) => x !== pendingRemoval.itemText);
            if (kept.length > 0) {
              nextFields[targetKey] = { ...cur, items: kept, value: kept.join(', ') };
            } else {
              delete nextFields[targetKey];
            }
          } else {
            delete nextFields[targetKey];
          }
          return recomputeTierStatuses({
            ...prev,
            profile: { ...prev.profile, fields: nextFields },
          });
        } else {
          const nextJanzzs = prev.janzzs.map((j) => {
            if (j.id !== prev.activeJanzzId) return j;
            const nextFields = { ...j.fields };
            const cur = nextFields[targetKey];
            if (pendingRemoval.itemText && cur?.items) {
              const kept = cur.items.filter((x) => x !== pendingRemoval.itemText);
              if (kept.length > 0) {
                nextFields[targetKey] = { ...cur, items: kept, value: kept.join(', ') };
              } else {
                delete nextFields[targetKey];
              }
            } else {
              delete nextFields[targetKey];
            }
            return { ...j, fields: nextFields };
          });
          return recomputeTierStatuses({ ...prev, janzzs: nextJanzzs });
        }
      });
      markFieldsSynced([targetKey]);
      showToast(`Removed ${pendingRemoval.label}`);
    }
    setPendingRemoval(null);
  };

  // FR-34: Two failed recognitions on a field switch that field to manual entry with 1-line reason
  const handleRecordAsrFailure = () => {
    const key = state.listeningTargetKey;
    if (!key) return;
    const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
    const activeJanzz = getActiveJanzz(state);
    const cur =
      reg.journey === 'profile' ? state.profile.fields[key] : activeJanzz.fields[key];
    const failures = (cur?.failureCount || 0) + 1;

    setState((prev) =>
      applyFieldUpdate(prev, reg.journey, key, {
        key,
        value: cur?.value || '',
        items: cur?.items,
        status: failures >= 2 ? 'needs_look' : cur?.status || 'listening',
        confirmed: cur?.confirmed || false,
        failureCount: failures,
        forceTypingReason:
          failures >= 2 ? 'Tap this card to fill manually in the bottom sheet.' : undefined,
      })
    );

    if (failures >= 2) {
      setManualEditTarget({ journey: reg.journey, key });
      pushAjMessage(
        `Let’s fill ${reg.label.toLowerCase()} in the bottom sheet so we get it right on the first try.`,
        'Switched this field to manual entry after 2 speech retries.'
      );
    } else {
      pushAjMessage(
        `I didn’t catch that clearly — feel free to repeat ${reg.label.toLowerCase()} or tap its card to fill manually.`
      );
    }
  };

  // Start JANZZ #2 (or split JANZZ) with reuse support (FR-16, FR-43, FR-44)
  const handleCreateNewJanzz = (preseedOccupation?: string) => {
    stopSpeech();
    const newIndex = state.janzzs.length + 1;
    const newJanzz = createEmptyJanzz(
      newIndex,
      state.profile.fields.profileName?.value || ''
    );
    if (preseedOccupation) {
      newJanzz.fields.occupation = {
        key: 'occupation',
        value: preseedOccupation,
        status: 'confirmed',
        source: 'voice',
        confirmed: true,
      };
      newJanzz.vehicleMode = detectVehicleOccupation(preseedOccupation);
    }

    setState((prev) =>
      recomputeTierStatuses({
        ...prev,
        janzzs: [...prev.janzzs, newJanzz],
        activeJanzzId: newJanzz.id,
        activeJourney: 'janzz',
        activeTier: 1,
        activeScreen: 'workspace',
        listeningTargetKey: preseedOccupation ? 'desiredWorkPlace' : 'occupation',
        splitProposal: null,
      })
    );

    pushAjMessage(
      preseedOccupation
        ? `Opened JANZZ #${newIndex} for ${preseedOccupation}. Want to reuse your work permit, languages, and education from JANZZ #1?`
        : `Ready for JANZZ #${newIndex}! Should I reuse your work permit, oral languages, and education from JANZZ #1 so we only cover what's new?`,
      'Reusing shared fields cuts questions by more than half.',
      ['Reuse shared fields', 'Ask fresh for this role']
    );
  };

  const handleReuseFromFirstJanzz = () => {
    const first = state.janzzs[0];
    if (!first) return;
    const sharedKeys: FieldKey[] = [
      'workPermit',
      'oralLanguage',
      'writtenLanguage',
      'educationQualification',
      'educationDetails',
    ];
    const copiedKeys: FieldKey[] = [];
    setState((prev) => {
      const nextJanzzs = prev.janzzs.map((j) => {
        if (j.id !== prev.activeJanzzId) return j;
        const copied = { ...j.fields };
        for (const k of sharedKeys) {
          if (first.fields[k]?.value) {
            copied[k] = {
              ...first.fields[k]!,
              source: 'reused',
              status: 'confirmed',
              confirmed: true,
            };
            copiedKeys.push(k);
          }
        }
        return { ...j, reusedFromJanzzId: first.id, fields: copied };
      });
      return recomputeTierStatuses({ ...prev, janzzs: nextJanzzs });
    });

    markFieldsSynced(copiedKeys);
    showToast('Reused shared fields from JANZZ #1');
    pushAjMessage(
      'Done — I carried over your work permit, languages, and education. What role and contract type are you targeting for this JANZZ?',
      undefined,
      ['Part-time role', 'Different city']
    );
  };

  // Ontology chip click handler (FR-25: up to 2 levels)
  const handleSelectOntologyChip = (opt: OntologyChipOption | { id: string; label: string }) => {
    const prompt = state.ontologyPrompt;
    if (!prompt) return;

    if (prompt.level === 1 && 'children' in opt && opt.children && opt.children.length > 0) {
      setState((prev) => ({
        ...prev,
        ontologyPrompt: {
          ...prompt,
          level: 2,
          selectedParent: opt,
        },
      }));
      return;
    }

    setState((prev) => {
      const next = applyFieldUpdate(prev, 'janzz', prompt.fieldKey, {
        key: prompt.fieldKey,
        value: opt.label,
        status: 'confirmed',
        source: 'chip',
        confirmed: true,
      });
      return { ...next, ontologyPrompt: null };
    });

    markFieldsSynced([prompt.fieldKey]);
    showToast(`Confirmed ${opt.label}`);
    pushAjMessage(
      `Locked in "${opt.label}". Where would you like to work, and when can you start?`,
      undefined,
      [state.profile.fields.residence?.value || MARKET_CONFIG[state.market].defaultCity, 'As soon as possible']
    );
  };

  const copy = UI_COPY[state.language] || UI_COPY.en;

  // Screen Routing
  return (
    <>
      {state.activeScreen === 'lobby' && (
        <LobbyScreen
          market={state.market}
          language={state.language}
          mode={state.mode}
          micPermission={state.micPermission}
          savedSession={savedSession}
          cvLoading={cvLoading}
          cvError={cvError}
          onSelectMarket={(m: MarketCode) => {
            const validLang = MARKET_CONFIG[m].languages.some((l) => l.code === state.language)
              ? state.language
              : MARKET_CONFIG[m].languages[0].code;
            setState((prev) => ({ ...prev, market: m, language: validLang }));
          }}
          onSelectLanguage={(l) => setState((prev) => ({ ...prev, language: l }))}
          onSelectMode={(mode) => setState((prev) => ({ ...prev, mode }))}
          onMicStatusChange={(micPermission) =>
            setState((prev) => ({ ...prev, micPermission }))
          }
          onStartFresh={handleStartFresh}
          onUploadCvFile={handleUploadCvFile}
          onUseSampleCv={handleUseSampleCv}
          onResumeSaved={(simulate8h) => {
            if (!savedSession) return;
            const restored: OnboardingSessionState = {
              ...savedSession,
              mode:
                savedSession.mode === 'talk' || savedSession.mode === 'fill_myself'
                  ? savedSession.mode
                  : 'talk',
              simulatedHoursElapsed: simulate8h ? 9 : savedSession.simulatedHoursElapsed,
              activeScreen: 'workspace',
            };
            // Re-surface parked questions if 8+ hours simulated (FR-53)
            if (simulate8h) {
              const j = getActiveJanzz(restored);
              const parkedKeys = Object.values(j.fields)
                .filter((f) => f?.status === 'parked' && (f.deferredCount ?? 0) < 1)
                .map((f) => f!.key);
              if (parkedKeys.length > 0) {
                restored.listeningTargetKey = parkedKeys[0];
              }
            }
            setState(restored);
            pushAjMessage(
              simulate8h
                ? 'Welcome back! Since it’s been over 8 hours, I brought back any skipped items once in case you want to add them now.'
                : 'Welcome back — everything you shared is saved right where we paused.'
            );
          }}
          onDiscardSaved={() => {
            clearSavedSession();
            setSavedSession(null);
          }}
        />
      )}

      {state.activeScreen === 'cv_reading' && (
        <CvVerificationView
          state={state}
          summary={cvSummary}
          onConfirmField={(journey, key) => {
            setState((prev) => {
              const cur =
                journey === 'profile'
                  ? prev.profile.fields[key]
                  : getActiveJanzz(prev).fields[key];
              if (!cur) return prev;
              return applyFieldUpdate(prev, journey, key, {
                ...cur,
                status: 'confirmed',
                confirmed: true,
              });
            });
          }}
          onConfirmAll={() => {
            setState((prev) => {
              let next = { ...prev };
              for (const f of Object.values(prev.profile.fields)) {
                if (f && f.value) {
                  next = applyFieldUpdate(next, 'profile', f.key, {
                    ...f,
                    status: 'confirmed',
                    confirmed: true,
                  });
                }
              }
              const j = getActiveJanzz(prev);
              for (const f of Object.values(j.fields)) {
                if (f && f.value) {
                  next = applyFieldUpdate(next, 'janzz', f.key, {
                    ...f,
                    status: 'confirmed',
                    confirmed: true,
                  });
                }
              }
              return next;
            });
          }}
          onEditField={(journey, key) => setManualEditTarget({ journey, key })}
          onProceedWithAj={() => {
            const pDone = isTierComplete('profile', 1, state);
            if (pDone) {
              setState((prev) => ({
                ...prev,
                activeScreen: 'chapter_janzz_key',
                activeJourney: 'janzz',
                activeTier: 1,
              }));
            } else {
              setState((prev) => ({
                ...prev,
                activeScreen: 'chapter_profile',
                activeJourney: 'profile',
                activeTier: 1,
              }));
            }
          }}
        />
      )}

      {state.activeScreen === 'chapter_profile' && (
        <ChapterScreen
          headerTitle="Profile"
          headline={copy.profileChapterTitle}
          subtitle={copy.profileChapterSub}
          ctaLabel={copy.letsGo}
          theme="profile"
          onStart={() => enterWorkspace('profile', 1)}
          onFillMyself={() => enterWorkspace('profile', 1, 'fill_myself')}
          onBack={() => setState((prev) => ({ ...prev, activeScreen: 'lobby' }))}
          onOpenOverview={() => setState((prev) => ({ ...prev, activeScreen: 'dashboard' }))}
          onOpenHelp={() => enterWorkspace('profile', 1)}
        />
      )}

      {state.activeScreen === 'chapter_janzz_key' && (
        <ChapterScreen
          headerTitle="Key details"
          headline={copy.keyDetailsTitle}
          subtitle={copy.keyDetailsSub}
          ctaLabel={copy.letsGo}
          theme="key_details"
          onStart={() => enterWorkspace('janzz', 1)}
          onFillMyself={() => enterWorkspace('janzz', 1, 'fill_myself')}
          onBack={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'profile',
              activeTier: 1,
            }))
          }
          onOpenOverview={() => setState((prev) => ({ ...prev, activeScreen: 'dashboard' }))}
          onOpenHelp={() => enterWorkspace('janzz', 1)}
        />
      )}

      {state.activeScreen === 'chapter_janzz_contract' && (
        <ChapterScreen
          headerTitle="Contractual formalities"
          headline={copy.contractChapterTitle}
          subtitle={copy.contractChapterSub}
          ctaLabel={copy.letsGo}
          theme="contract"
          onStart={() => enterWorkspace('janzz', 2)}
          onFillMyself={() => enterWorkspace('janzz', 2, 'fill_myself')}
          onBack={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: 1,
            }))
          }
          onOpenOverview={() => setState((prev) => ({ ...prev, activeScreen: 'dashboard' }))}
          onOpenHelp={() => enterWorkspace('janzz', 2)}
        />
      )}

      {state.activeScreen === 'workspace' && (
        <OnboardingWorkspace
          state={state}
          ajMood={ajMood}
          isSpeaking={isSpeaking}
          isAgentBusy={isAgentBusy}
          busyStageLabel={busyStageLabel}
          ttsEnabled={ttsEnabled}
          apiError={apiError}
          actionToast={actionToast}
          justUpdatedKeys={justUpdatedKeys}
          suggestedReplies={suggestedReplies}
          onToggleTts={() => {
            if (ttsEnabled) stopSpeech();
            setTtsEnabled((v) => !v);
          }}
          onBargeIn={stopSpeech}
          onSendUserTurn={handleSendUserTurn}
          onSendVoiceAudio={handleSendVoiceAudio}
          onChangeMode={(mode) => {
            if (mode === 'fill_myself') stopSpeech();
            setState((prev) => ({ ...prev, mode }));
            showToast(
              mode === 'fill_myself'
                ? 'Manual mode active — click any field card to fill it.'
                : 'Talk with AJ mode active.'
            );
          }}
          onSwitchJourneyTier={(journey, tier) => {
            setState((prev) => {
              const activeJ = getActiveJanzz(prev);
              const nextUnfilled = getNextUnfilledFields(journey, tier, prev, activeJ) as FieldKey[];
              return recomputeTierStatuses({
                ...prev,
                activeJourney: journey,
                activeTier: tier,
                listeningTargetKey: nextUnfilled[0] || null,
              });
            });
          }}
          onFocusTarget={(key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            if (reg.typedOnly || reg.sensitivePrivate) {
              setManualEditTarget({ journey: reg.journey, key });
              return;
            }
            setState((prev) => ({ ...prev, listeningTargetKey: key }));
            pushAjMessage(reg.purposePrompt);
          }}
          onConfirmDraft={(key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            const cur =
              reg.journey === 'profile'
                ? state.profile.fields[key]
                : getActiveJanzz(state).fields[key];
            if (!cur) return;
            setState((prev) =>
              applyFieldUpdate(prev, reg.journey, key, {
                ...cur,
                status: 'confirmed',
                confirmed: true,
                forceTypingReason: undefined,
              })
            );
            markFieldsSynced([key]);
            showToast(`Confirmed ${reg.label}`);
          }}
          onQuickSaveTyped={(key, val) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setState((prev) =>
              applyFieldUpdate(prev, reg.journey, key, {
                key,
                value: val,
                status: 'confirmed',
                source: 'typed',
                confidence: 1,
                confirmed: true,
              })
            );
            markFieldsSynced([key]);
            showToast(`Saved ${reg.label}`);
          }}
          onParkField={(key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setState((prev) =>
              applyFieldUpdate(prev, reg.journey, key, {
                key,
                value: '',
                status: 'parked',
                confirmed: false,
                parkedAt: Date.now(),
              })
            );
            showToast(`Saved ${reg.label} for later`);
          }}
          onOpenManualEdit={(key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setManualEditTarget({ journey: reg.journey, key });
          }}
          onRequestRemoveValue={(key, itemText) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setPendingRemoval({
              type: 'field',
              journey: reg.journey,
              key,
              itemText,
              label: itemText || reg.label,
            });
          }}
          onAttachMockFile={(key, label) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            const cur =
              reg.journey === 'profile'
                ? state.profile.fields[key]
                : getActiveJanzz(state).fields[key];
            const prevAtt = cur?.meta?.attachments || [];
            setState((prev) =>
              applyFieldUpdate(prev, reg.journey, key, {
                key,
                value: cur?.value || label,
                items: cur?.items,
                status: 'confirmed',
                source: 'typed',
                confirmed: true,
                meta: {
                  ...cur?.meta,
                  attachments: [...prevAtt, label],
                },
              })
            );
            markFieldsSynced([key]);
            showToast(`Attached ${label}`);
          }}
          onChooseSensitivePreferNot={(key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setState((prev) =>
              applyFieldUpdate(prev, reg.journey, key, {
                key,
                value: 'Prefer not to say',
                status: 'confirmed',
                source: 'typed',
                confirmed: true,
              })
            );
            markFieldsSynced([key]);
            showToast(`Saved ${reg.label}`);
          }}
          onSelectOntologyChip={handleSelectOntologyChip}
          onKeepRawOntology={() => {
            const prompt = state.ontologyPrompt;
            if (!prompt) return;
            setState((prev) => {
              const next = applyFieldUpdate(prev, 'janzz', prompt.fieldKey, {
                key: prompt.fieldKey,
                value: prompt.rawValue,
                status: 'confirmed',
                source: 'voice',
                confirmed: true,
              });
              return { ...next, ontologyPrompt: null };
            });
            markFieldsSynced([prompt.fieldKey]);
            showToast(`Saved ${prompt.rawValue}`);
          }}
          onRejectOntology={() => {
            setState((prev) => ({ ...prev, ontologyPrompt: null }));
            pushAjMessage('No problem — type or describe the exact role title you prefer.');
          }}
          onAcceptSplitJanzz={() => {
            const split = state.splitProposal;
            if (!split) return;
            setState((prev) =>
              applyFieldUpdate(prev, 'janzz', 'occupation', {
                key: 'occupation',
                value: split.roleA,
                status: 'confirmed',
                source: 'voice',
                confirmed: true,
              })
            );
            handleCreateNewJanzz(split.roleB);
          }}
          onDismissSplitJanzz={() =>
            setState((prev) => ({ ...prev, splitProposal: null }))
          }
          onRespondSocialTag={(accept) => {
            const prop = state.socialTagProposal;
            if (!prop) return;
            setState((prev) => {
              const next = applyFieldUpdate(prev, 'janzz', 'socialTag', {
                key: 'socialTag',
                value: accept ? prop.tag : 'Prefer not to say',
                status: 'confirmed',
                source: 'typed',
                confirmed: true,
              });
              return { ...next, socialTagProposal: null };
            });
            markFieldsSynced(['socialTag']);
            showToast(accept ? `Applied tag "${prop.tag}"` : 'Tag skipped');
          }}
          onAnswerDp1={(choice) => {
            stopSpeech();
            if (choice === 'detail') {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, decisionPoint1: 'detail' },
                activeJourney: 'profile',
                activeTier: 2,
              }));
              pushAjMessage(
                'Great — let’s add a few Tier 2 details like your nationality, education level, or portfolio links.'
              );
            } else if (choice === 'continue') {
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, decisionPoint1: 'continue' },
                activeJourney: 'janzz',
                activeTier: 1,
                activeScreen: 'chapter_janzz_key',
              }));
            } else {
              // Later leaves DP1 pending (FR-14, FR-52)
              setState((prev) => ({
                ...prev,
                profile: { ...prev.profile, decisionPoint1: 'pending' },
                activeScreen: 'paused',
              }));
            }
          }}
          onAnswerDp2={(choice) => {
            stopSpeech();
            if (choice === 'detail') {
              setState((prev) => ({
                ...prev,
                janzzs: prev.janzzs.map((j) =>
                  j.id === prev.activeJanzzId ? { ...j, decisionPoint2: 'detail' } : j
                ),
                activeScreen: 'chapter_janzz_contract',
                activeTier: 2,
              }));
            } else if (choice === 'matches') {
              setState((prev) => ({
                ...prev,
                janzzs: prev.janzzs.map((j) =>
                  j.id === prev.activeJanzzId ? { ...j, decisionPoint2: 'matches' } : j
                ),
                activeScreen: 'matches',
              }));
            } else {
              setState((prev) => ({
                ...prev,
                janzzs: prev.janzzs.map((j) =>
                  j.id === prev.activeJanzzId ? { ...j, decisionPoint2: 'pending' } : j
                ),
                activeScreen: 'paused',
              }));
            }
          }}
          onAnswerExtrasGate={(choice) => {
            if (choice === 'accepted') {
              setState((prev) => ({ ...prev, activeTier: 3 }));
              pushAjMessage(
                'Tier 3 is open — add achievements, earlier jobs, or browse at your own pace.'
              );
            } else {
              setState((prev) => ({
                ...prev,
                activeScreen: prev.activeJourney === 'profile' ? 'chapter_janzz_key' : 'matches',
              }));
            }
          }}
          onReuseFromFirstJanzz={handleReuseFromFirstJanzz}
          onDismissReusePrompt={() => {}}
          onAddJanzz={() => handleCreateNewJanzz()}
          onPauseAndSave={() => {
            stopSpeech();
            saveSession(state);
            setSavedSession(state);
            setState((prev) => ({ ...prev, activeScreen: 'paused' }));
          }}
          onOpenDashboard={() => {
            stopSpeech();
            setState((prev) => ({ ...prev, activeScreen: 'dashboard' }));
          }}
          onRecordAsrFailure={handleRecordAsrFailure}
        />
      )}

      {state.activeScreen === 'matches' && (
        <MatchesView
          state={state}
          onBackToJanzz={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: 2,
            }))
          }
          onCreateSecondJanzz={() => handleCreateNewJanzz()}
          onOpenDashboard={() => setState((prev) => ({ ...prev, activeScreen: 'dashboard' }))}
          onAnswerDp3Later={() =>
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId ? { ...j, decisionPoint3: 'later' } : j
              ),
            }))
          }
        />
      )}

      {state.activeScreen === 'dashboard' && (
        <DashboardView
          state={state}
          onEditProfile={(tier) =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'profile',
              activeTier: tier,
            }))
          }
          onEditJanzz={(janzzId, tier) =>
            setState((prev) => ({
              ...prev,
              activeJanzzId: janzzId,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: tier,
            }))
          }
          onViewMatches={(janzzId) =>
            setState((prev) => ({
              ...prev,
              activeJanzzId: janzzId,
              activeScreen: 'matches',
            }))
          }
          onAddJanzz={() => handleCreateNewJanzz()}
          onRequestDeleteJanzz={(janzz) =>
            setPendingRemoval({
              type: 'janzz',
              janzz,
              label: generateJanzzTitle(janzz),
            })
          }
          onPauseSession={() => {
            saveSession(state);
            setSavedSession(state);
            setState((prev) => ({ ...prev, activeScreen: 'paused' }));
          }}
          onReturnLobby={() => {
            saveSession(state);
            setSavedSession(state);
            setState((prev) => ({ ...prev, activeScreen: 'lobby' }));
          }}
        />
      )}

      {state.activeScreen === 'paused' && (
        <div className="janzz-stage-gradient flex min-h-screen flex-col items-center justify-center px-6 text-center text-white">
          <AjMascot variant="stage" mood="happy" />
          <h1 className="mt-4 font-display text-3xl font-bold text-white">
            Progress saved safely
          </h1>
          <p className="mt-2 max-w-md text-sm text-white/90">
            You can close anytime and pick up right where you paused. Any unanswered decision point or parked item will be waiting cleanly.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setState((prev) => ({ ...prev, activeScreen: 'workspace' }))}
              className="min-h-[46px] cursor-pointer rounded-lg bg-white px-6 text-sm font-bold text-[#0C587C] hover:bg-slate-100"
            >
              Resume right now
            </button>
            <button
              type="button"
              onClick={() => {
                saveSession(state);
                setSavedSession(state);
                setState((prev) => ({ ...prev, activeScreen: 'lobby' }));
              }}
              className="min-h-[46px] cursor-pointer rounded-lg border border-white/35 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Return to Lobby (test resume)
            </button>
          </div>
        </div>
      )}

      {/* Manual Edit Bottom Sheet (FR-36) */}
      {manualEditTarget && (
        <ManualEditModal
          fieldKey={manualEditTarget.key}
          entry={
            manualEditTarget.journey === 'profile'
              ? state.profile.fields[manualEditTarget.key]
              : getActiveJanzz(state).fields[manualEditTarget.key]
          }
          market={state.market}
          residenceValue={state.profile.fields.residence?.value}
          onSave={handleSaveManualEdit}
          onClose={() => setManualEditTarget(null)}
        />
      )}

      {/* Confirm Card for EVERY Removal (FR-26) */}
      {pendingRemoval && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-remove-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="confirm-remove-title" className="font-display text-lg font-bold text-slate-900">
              Remove “{pendingRemoval.label}”?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              This will clear it from your {pendingRemoval.type === 'janzz' ? 'saved job searches' : 'field card'}. You can always add it again later.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRemoval(null)}
                className="min-h-[42px] cursor-pointer rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep it
              </button>
              <button
                type="button"
                onClick={executeConfirmedRemoval}
                className="min-h-[42px] cursor-pointer rounded-lg bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Confirm removal
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
