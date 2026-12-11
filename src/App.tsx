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
  AboutMeGenerationResponse,
  ActiveScreen,
  AjTurnResponse,
  AppLanguage,
  CoverPhotoConfig,
  CvExtractionResponse,
  FieldEntry,
  FieldKey,
  InteractionMode,
  JanzzRecord,
  JourneyType,
  MarketCode,
  OnboardingSessionState,
  OntologyChipOption,
  PrototypeScenarioId,
  TierNumber,
  VoiceTurnResponse,
} from './types/onboarding';
import {
  checkAgeFromBirthdate,
  clearSavedSession,
  createEmptyJanzz,
  createInitialSession,
  createScenarioSession,
  deriveHighestEducation,
  detectVehicleOccupation,
  generateJanzzTitle,
  getActiveJanzz,
  getConfirmedAboutMeSources,
  getNextUnfilledFields,
  isTierComplete,
  loadSavedSession,
  proposeProfileName,
  saveSession,
} from './utils/onboardingEngine';
import { ChapterScreen } from './components/ChapterScreen';
import { DashboardView, MatchesView } from './components/MatchesAndDashboard';
import { OnboardingWorkspace } from './components/OnboardingWorkspace';
import { JanzzFinishView } from './components/JanzzFinishView';
import { JanzzReviewView } from './components/JanzzReviewView';
import { AddJanzzReuseView } from './components/AddJanzzReuseView';
import { CvImportView } from './components/CvImportView';
import { AjMascot } from './components/AjMascot';
import { MobileFieldSheet } from './components/MobileFieldSheet';
import { NavigationDrawer } from './components/NavigationDrawer';

const SUPPORTED_LANGS: AppLanguage[] = ['en', 'id', 'vi', 'de', 'fr', 'it'];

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
  const [hasSavedResume, setHasSavedResume] = useState<boolean>(() => Boolean(loadSavedSession()));
  const [activeScenarioId, setActiveScenarioId] = useState<PrototypeScenarioId>('fresh_entry');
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
  const [cvToolLoading, setCvToolLoading] = useState(false);
  const [cvToolError, setCvToolError] = useState<string | null>(null);
  const [cvToolResult, setCvToolResult] = useState<CvExtractionResponse | null>(null);
  const [cvToolFileName, setCvToolFileName] = useState<string | null>(null);
  const [pendingAddJanzzOccupation, setPendingAddJanzzOccupation] = useState<string | undefined>(undefined);
  const [aboutMeGenerating, setAboutMeGenerating] = useState(false);
  const [aboutMeError, setAboutMeError] = useState<string | null>(null);
  const [focusedFieldKey, setFocusedFieldKey] = useState<FieldKey | null>(null);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [mobileTab, setMobileTab] = useState<'voice' | 'form'>('voice');
  const [isNarrowScreen, setIsNarrowScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [isNavMenuOpen, setIsNavMenuOpen] = useState(false);
  const [mobileSheetTarget, setMobileSheetTarget] = useState<{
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
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsObjectUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsRequestSeqRef = useRef(0);
  const audioUnlockedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setActionToast(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
    }, 3400);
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
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const onChange = () => setIsNarrowScreen(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const isMobileSheetMode = mobilePreview || isNarrowScreen;

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      if (ttsAbortRef.current) ttsAbortRef.current.abort();
      if (ttsAudioRef.current) {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.removeAttribute('src');
      }
      if (ttsObjectUrlRef.current) URL.revokeObjectURL(ttsObjectUrlRef.current);
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Autosave once user has entered or imported anything beyond fresh entry
  useEffect(() => {
    const hasProgress =
      state.transcript.length > 1 ||
      Object.keys(state.profile.fields).length > 0 ||
      state.janzzs.some((j) => Object.keys(j.fields).length > 0) ||
      state.cvStatus === 'imported';
    if (hasProgress) {
      saveSession(state);
    }
  }, [state]);

  const getOrCreateAudioElement = useCallback(() => {
    if (!ttsAudioRef.current && typeof Audio !== 'undefined') {
      ttsAudioRef.current = new Audio();
    }
    return ttsAudioRef.current;
  }, []);

  const unlockSpeechAudio = useCallback(() => {
    if (audioUnlockedRef.current || typeof Audio === 'undefined') return;
    const audio = getOrCreateAudioElement();
    if (!audio) return;
    try {
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      audio.muted = true;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            audio.pause();
            audio.muted = false;
            audioUnlockedRef.current = true;
          })
          .catch(() => {
            audio.muted = false;
          });
      }
    } catch {
      audio.muted = false;
    }
  }, [getOrCreateAudioElement]);

  const stopSpeech = useCallback(() => {
    ttsRequestSeqRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (ttsAudioRef.current) {
      const audio = ttsAudioRef.current;
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (ttsObjectUrlRef.current) {
      URL.revokeObjectURL(ttsObjectUrlRef.current);
      ttsObjectUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setAjMood((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const speakWithBrowserFallback = useCallback((text: string, lang: AppLanguage, seq: number) => {
    if (seq !== ttsRequestSeqRef.current) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setIsSpeaking(false);
      setAjMood('idle');
      return;
    }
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
        if (seq !== ttsRequestSeqRef.current) return;
        setIsSpeaking(true);
        setAjMood('speaking');
      };
      utter.onend = () => {
        if (seq !== ttsRequestSeqRef.current) return;
        setIsSpeaking(false);
        setAjMood('idle');
      };
      utter.onerror = () => {
        if (seq !== ttsRequestSeqRef.current) return;
        setIsSpeaking(false);
        setAjMood('idle');
      };
      window.speechSynthesis.speak(utter);
    } catch {
      setIsSpeaking(false);
      setAjMood('idle');
    }
  }, []);

  const speakText = useCallback(
    async (text: string, lang: AppLanguage) => {
      if (!ttsEnabled || stateRef.current.mode !== 'talk' || !text.trim()) return;

      stopSpeech();
      const seq = ++ttsRequestSeqRef.current;
      const controller = new AbortController();
      ttsAbortRef.current = controller;

      try {
        const resp = await fetch('/api/aj/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: text.trim(),
            language: lang,
          }),
          signal: controller.signal,
        });

        if (controller.signal.aborted || seq !== ttsRequestSeqRef.current) return;

        const contentType = resp.headers.get('content-type') || '';
        if (!resp.ok || !contentType.includes('audio')) {
          throw new Error(`TTS HTTP ${resp.status}`);
        }

        const audioBlob = await resp.blob();
        if (controller.signal.aborted || seq !== ttsRequestSeqRef.current) return;

        const audio = getOrCreateAudioElement();
        if (!audio) {
          speakWithBrowserFallback(text, lang, seq);
          return;
        }

        if (ttsObjectUrlRef.current) {
          URL.revokeObjectURL(ttsObjectUrlRef.current);
        }
        const blobUrl = URL.createObjectURL(audioBlob);
        ttsObjectUrlRef.current = blobUrl;

        const cleanupPlayback = () => {
          if (ttsObjectUrlRef.current === blobUrl) {
            URL.revokeObjectURL(blobUrl);
            ttsObjectUrlRef.current = null;
          }
        };

        audio.muted = false;
        audio.src = blobUrl;
        audio.onplay = () => {
          if (seq !== ttsRequestSeqRef.current) return;
          setIsSpeaking(true);
          setAjMood('speaking');
        };
        audio.onended = () => {
          cleanupPlayback();
          if (seq !== ttsRequestSeqRef.current) return;
          setIsSpeaking(false);
          setAjMood('idle');
        };
        audio.onerror = () => {
          cleanupPlayback();
          if (seq !== ttsRequestSeqRef.current) return;
          speakWithBrowserFallback(text, lang, seq);
        };

        await audio.play();
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (controller.signal.aborted || seq !== ttsRequestSeqRef.current) {
          return;
        }
        speakWithBrowserFallback(text, lang, seq);
      }
    },
    [getOrCreateAudioElement, speakWithBrowserFallback, stopSpeech, ttsEnabled]
  );

  const pushAjMessage = useCallback(
    (
      text: string,
      helperText?: string,
      _replies: string[] = [],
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
      speakText(text, langOverride || stateRef.current.language);
    },
    [speakText]
  );

  const handleResetToNew = useCallback(() => {
    stopSpeech();
    clearSavedSession();
    setSavedSession(null);
    setHasSavedResume(false);
    setApiError(null);
    setCvToolError(null);
    setCvToolResult(null);
    setCvToolFileName(null);
    setPendingAddJanzzOccupation(undefined);
    setAboutMeError(null);
    setMobileSheetTarget(null);
    setFocusedFieldKey(null);
    setActiveScenarioId('fresh_entry');
    setMobileTab('voice');
    setState(createInitialSession(stateRef.current.market));
    showToast('Started a fresh new session');
  }, [showToast, stopSpeech]);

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

  const applyFieldUpdate = (
    prev: OnboardingSessionState,
    journey: JourneyType,
    key: FieldKey,
    entry: FieldEntry
  ): OnboardingSessionState => {
    if (journey === 'profile') {
      const nextFields = { ...prev.profile.fields, [key]: entry };
      if (key === 'fullName' && entry.value && !nextFields.profileName?.value) {
        const activeJ = getActiveJanzz(prev);
        nextFields.profileName = {
          key: 'profileName',
          value: proposeProfileName(entry.value, activeJ.fields.occupation?.value),
          status: 'confirmed',
          source: 'inferred',
          confirmed: true,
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

      let nextProfileFields = prev.profile.fields;
      if (
        (key === 'educationQualification' || key === 'educationDetails') &&
        entry.value.trim() &&
        !prev.profile.fields.highestEducation?.value
      ) {
        nextProfileFields = {
          ...prev.profile.fields,
          highestEducation: {
            key: 'highestEducation',
            value: deriveHighestEducation(entry.value),
            status: 'confirmed',
            source: 'inferred',
            confirmed: true,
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

  // Prototype Scenario Switcher
  const handleSelectScenario = (scenarioId: PrototypeScenarioId) => {
    stopSpeech();
    setApiError(null);
    setCvToolError(null);
    setAboutMeError(null);
    setHasSavedResume(false);
    setMobileSheetTarget(null);
    setActiveScenarioId(scenarioId);

    const scenarioState = createScenarioSession(scenarioId);
    setState(scenarioState);
    showToast(`Loaded state: ${scenarioId.replace(/_/g, ' ')}`);
  };

  // Standalone CV Import Tool parsing (/api/aj/parse-cv) — decoupled from main voice onboarding
  const handleParseCvForTool = async (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }) => {
    stopSpeech();
    setCvToolLoading(true);
    setCvToolError(null);
    setCvToolFileName(payload.fileName);

    try {
      const parsed = await safeFetchJson<CvExtractionResponse>('/api/aj/parse-cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          market: stateRef.current.market,
          language: stateRef.current.language,
        }),
      });
      setCvToolResult(parsed);
      showToast(`Parsed ${parsed.extracted?.length || 0} details from ${payload.fileName}`);
    } catch (err: unknown) {
      setCvToolError(err instanceof Error ? err.message : 'CV parse error');
    } finally {
      setCvToolLoading(false);
    }
  };

  const handleApplyCvResultToWorkspace = (parsed: CvExtractionResponse, fileName: string) => {
    const current = stateRef.current;
    let next: OnboardingSessionState = {
      ...current,
      cvUploadedName: fileName,
      cvStatus: 'imported',
      cvSummary: parsed.summary || 'Applied details from standalone CV Import tool.',
      activeScreen: 'workspace',
      activeJourney: 'profile',
      activeTier: 1,
    };

    const syncedKeys: FieldKey[] = [];
    for (const item of parsed.extracted || []) {
      const resolvedKey = normalizeFieldKey(String(item.key), 'janzz');
      const reg = resolvedKey ? FIELD_REGISTRY.find((r) => r.key === resolvedKey) : null;
      if (!reg || reg.sensitivePrivate) continue;

      const entry: FieldEntry = {
        key: reg.key,
        value: item.value,
        items: item.items && item.items.length > 0 ? item.items : undefined,
        status: 'confirmed',
        source: 'cv',
        confidence: item.confidence,
        confirmed: true,
      };
      next = applyFieldUpdate(next, reg.journey, reg.key, entry);
      syncedKeys.push(reg.key);
    }

    if (parsed.firstJobInferred) {
      next.janzzs = next.janzzs.map((j) =>
        j.id === next.activeJanzzId ? { ...j, firstJobMode: true } : j
      );
    }
    if (parsed.vehicleInferred) {
      next.janzzs = next.janzzs.map((j) =>
        j.id === next.activeJanzzId ? { ...j, vehicleMode: true } : j
      );
    }

    next = recomputeTierStatuses(next);
    setState(next);
    markFieldsSynced(syncedKeys);
    setMobileTab('form');
    showToast(`Applied ${syncedKeys.length} extracted details to Profile & JANZZ`);
  };

  const enterWorkspace = (journey: JourneyType, tier: TierNumber, customMode?: InteractionMode) => {
    const current = stateRef.current;
    const activeJanzz = getActiveJanzz(current);
    const nextKeys = getNextUnfilledFields(journey, tier, current, activeJanzz) as FieldKey[];
    const firstTarget = nextKeys[0] || null;

    let openingText = '';
    let helperText = '';
    let replies: string[] = [];

    if (journey === 'profile' && tier === 1) {
      openingText =
        "Let's set up your Profile essentials. Where are you based right now? You can tell me by voice or fill in the Profile form anytime.";
      helperText = 'You confirm the full Profile once before starting your JANZZ search.';
      replies = [`I'm based in ${MARKET_CONFIG[current.market].defaultCity}`];
    } else if (journey === 'janzz' && tier === 1) {
      openingText =
        'What kind of work are you looking for, where would you like to work, and what contract type fits you best?';
      helperText = 'Speak naturally or fill in the JANZZ form directly — both stay in sync.';
      replies = [
        current.market === 'CH'
          ? 'Forklift driver in Zurich, permanent full-time'
          : current.market === 'ID'
            ? 'Registered Nurse, permanent, willing to relocate to Switzerland'
            : 'Junior Software Developer in Ho Chi Minh City, first job',
      ];
    } else {
      openingText = `Let's refine your ${journey === 'profile' ? 'Profile' : 'JANZZ'} details. Tell me anything you'd like to add, or edit directly in the form.`;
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

    const knownSummary = [
      ...Object.values(currentState.profile.fields)
        .filter((f) => Boolean(f?.value?.trim()))
        .map((f) => `profile.${f!.key}=${f!.value}`),
      ...Object.values(activeJanzz.fields)
        .filter((f) => Boolean(f?.value?.trim()))
        .map((f) => `janzz.${f!.key}=${f!.value}`),
    ].join('; ');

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
      draftFieldsToVerify: '',
      isSecondJanzz: activeJanzz.index >= 2,
      recentHistory,
    };
  };

  const applyAjTurnResponse = (
    ajResp: AjTurnResponse,
    source: 'voice' | 'typed',
    detectedLanguage?: AppLanguage
  ) => {
    const syncedKeys: FieldKey[] = [];
    const currentSnapshot = stateRef.current;
    let next: OnboardingSessionState = { ...currentSnapshot };

    // Auto speech-language switch with one-tap revert notice
    if (
      detectedLanguage &&
      SUPPORTED_LANGS.includes(detectedLanguage) &&
      detectedLanguage !== currentSnapshot.language
    ) {
      next.languageAutoNotice = {
        from: currentSnapshot.language,
        to: detectedLanguage,
      };
      next.language = detectedLanguage;
    }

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
            checkReason: undefined,
          });
          syncedKeys.push(reg.key);
        }
      }
    }

    for (const ext of ajResp.extractedFields || []) {
      const resolvedKey = normalizeFieldKey(String(ext.key), next.activeJourney);
      const reg = resolvedKey ? FIELD_REGISTRY.find((r) => r.key === resolvedKey) : null;
      if (!reg) continue;
      if (reg.sensitivePrivate) continue;

      if (reg.typedOnly && (source === 'voice' || ext.isIdentifierAttemptedByVoice)) {
        next = applyFieldUpdate(next, reg.journey, reg.key, {
          key: reg.key,
          value: ext.value,
          status: 'confirmed',
          source: 'voice',
          confidence: ext.confidence,
          confirmed: true,
          forceTypingReason: 'Spoken by voice — double-check spelling in the form before confirming Profile.',
        });
        syncedKeys.push(reg.key);
        continue;
      }

      const entry: FieldEntry = {
        key: reg.key,
        value: ext.value,
        items: ext.items && ext.items.length > 0 ? ext.items : undefined,
        status: 'confirmed',
        source: source === 'voice' ? 'voice' : 'typed',
        confidence: ext.confidence,
        confirmed: true,
      };

      next = applyFieldUpdate(next, reg.journey, reg.key, entry);
      syncedKeys.push(reg.key);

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
      if (ext.impliesMinor) {
        next = applyFieldUpdate(next, reg.journey, reg.key, {
          ...entry,
          status: 'needs_look',
          confirmed: false,
          flaggedMinorReview: true,
        });
      }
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
    setHasSavedResume(false);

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
    pushAjMessage(
      ajResp.ajMessage,
      ajResp.helperText,
      ajResp.suggestedReplies || [],
      next.language
    );
  };

  // Voice Turn: Audio Blob -> Gemini Transcribe + Auto Language Detection + Extract
  const handleSendVoiceAudio = async (
    audioBase64: string,
    mimeType: string,
    browserTranscript?: string
  ) => {
    stopSpeech();
    setApiError(null);
    setIsAgentBusy(true);
    setBusyStageLabel('Listening & transcribing...');
    setAjMood('thinking');

    const snapshot = stateRef.current;
    const contextPayload = buildAgentContextPayload(snapshot);

    try {
      const resp = await safeFetchJson<VoiceTurnResponse>('/api/aj/voice-turn', {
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
      });

      if (!resp.transcript || !resp.turn) {
        setAjMood('idle');
        setState((prev) => ({ ...prev, inputPanelMode: 'type' }));
        pushAjMessage(
          "I didn't catch clear speech just now — no worries, I opened Type instead so you can keep going smoothly.",
          'You can switch back to voice anytime.'
        );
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
      stateRef.current = {
        ...stateRef.current,
        transcript: [
          ...stateRef.current.transcript,
          { id: userTurnId, speaker: 'user', text: resp.transcript, timestamp: Date.now() },
        ],
      };

      applyAjTurnResponse(resp.turn, 'voice', resp.detectedLanguage);
    } catch (err: unknown) {
      setAjMood('idle');
      setState((prev) => ({ ...prev, inputPanelMode: 'type' }));
      setApiError(err instanceof Error ? err.message : 'Unable to transcribe audio right now.');
    } finally {
      setIsAgentBusy(false);
      setBusyStageLabel(null);
    }
  };

  // Conversational Turn (/api/aj/converse)
  const handleSendUserTurn = async (text: string, source: 'voice' | 'typed') => {
    stopSpeech();
    setApiError(null);
    setIsAgentBusy(true);
    setBusyStageLabel('AJ is updating your form...');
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

  // Generate / Refine About me from saved Profile & JANZZ details (/api/aj/about-me)
  const handleGenerateAboutMe = async (instruction?: string) => {
    const current = stateRef.current;
    const activeJ = getActiveJanzz(current);
    const { confirmedFields } = getConfirmedAboutMeSources(current, activeJ);

    if (confirmedFields.length === 0) {
      setAboutMeError('Fill in at least your occupation, skills, or availability first.');
      return;
    }

    setAboutMeGenerating(true);
    setAboutMeError(null);

    try {
      const resp = await safeFetchJson<AboutMeGenerationResponse>('/api/aj/about-me', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmedFields,
          existingAboutMe: activeJ.aboutMe?.text,
          instruction,
          language: current.language,
          market: current.market,
        }),
      });

      setState((prev) => ({
        ...prev,
        janzzs: prev.janzzs.map((j) =>
          j.id === prev.activeJanzzId
            ? {
                ...j,
                aboutMe: {
                  text: resp.aboutMe,
                  sourceKeys: resp.usedFieldKeys,
                  accepted: false,
                  lastInstruction: instruction,
                },
              }
            : j
        ),
      }));
      showToast(instruction ? 'Updated About me per your instruction' : 'Generated About me from your details');
    } catch (err: unknown) {
      setAboutMeError(err instanceof Error ? err.message : 'Unable to generate About me right now.');
    } finally {
      setAboutMeGenerating(false);
    }
  };

  const openFinishStepForJanzz = (janzzId?: string) => {
    stopSpeech();
    const targetId = janzzId || stateRef.current.activeJanzzId;
    const targetJ = stateRef.current.janzzs.find((j) => j.id === targetId) || getActiveJanzz(stateRef.current);

    setState((prev) => ({
      ...prev,
      activeJanzzId: targetJ.id,
      activeScreen: 'janzz_finish',
      activeJourney: 'janzz',
    }));

    if (!targetJ.aboutMe?.text) {
      const { confirmedFields } = getConfirmedAboutMeSources(stateRef.current, targetJ);
      if (confirmedFields.length > 0) {
        window.setTimeout(() => {
          handleGenerateAboutMe();
        }, 60);
      }
    }
  };

  // Direct inline Form field save
  const handleSaveField = (
    journey: JourneyType,
    key: FieldKey,
    value: string,
    items?: string[],
    meta?: FieldEntry['meta']
  ) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === key)!;

    let flaggedMinor = false;
    let derived50Plus = false;
    if (key === 'birthdate') {
      const ageInfo = checkAgeFromBirthdate(value);
      flaggedMinor = ageInfo.isMinor;
      derived50Plus = ageInfo.is50Plus;
    }

    setState((prev) => {
      const next = applyFieldUpdate(prev, journey, key, {
        key,
        value,
        items,
        status: flaggedMinor ? 'needs_look' : 'confirmed',
        source: 'typed',
        confidence: 1,
        confirmed: !flaggedMinor,
        flaggedMinorReview: flaggedMinor,
        checkReason: undefined,
        forceTypingReason: undefined,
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
  };

  const openFieldInForm = (journey: JourneyType, key: FieldKey) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === key);
    const targetTier: TierNumber = reg?.defaultTier || 1;
    setState((prev) => ({
      ...prev,
      activeScreen: 'workspace',
      activeJourney: journey,
      activeTier: targetTier,
      listeningTargetKey: key,
    }));
    if (isMobileSheetMode) {
      setMobileTab('form');
      setMobileSheetTarget({ journey, key });
    } else {
      setFocusedFieldKey(key);
    }
  };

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

  const openAddJanzzFlow = (preseedOccupation?: string) => {
    stopSpeech();
    setPendingAddJanzzOccupation(preseedOccupation);
    setState((prev) => ({
      ...prev,
      activeScreen: 'add_janzz',
      splitProposal: null,
    }));
  };

  const handleExecuteCreateJanzz = (opts: {
    targetOccupation?: string;
    sourceJanzzId?: string;
    reusedKeys: FieldKey[];
  }) => {
    stopSpeech();
    const newIndex = state.janzzs.length + 1;
    const newJanzz = createEmptyJanzz(
      newIndex,
      state.profile.fields.profileName?.value || ''
    );

    if (opts.targetOccupation) {
      newJanzz.fields.occupation = {
        key: 'occupation',
        value: opts.targetOccupation,
        status: 'confirmed',
        source: 'typed',
        confirmed: true,
      };
      newJanzz.vehicleMode = detectVehicleOccupation(opts.targetOccupation);
    }

    const copiedKeys: FieldKey[] = [];
    if (opts.sourceJanzzId && opts.reusedKeys.length > 0) {
      const sourceJ = state.janzzs.find((j) => j.id === opts.sourceJanzzId) || state.janzzs[0];
      if (sourceJ) {
        newJanzz.reusedFromJanzzId = sourceJ.id;
        for (const k of opts.reusedKeys) {
          if (sourceJ.fields[k]?.value) {
            newJanzz.fields[k] = {
              ...sourceJ.fields[k]!,
              source: 'reused',
              status: 'confirmed',
              confirmed: true,
            };
            copiedKeys.push(k);
          }
        }
      }
    }

    setPendingAddJanzzOccupation(undefined);
    setState((prev) =>
      recomputeTierStatuses({
        ...prev,
        janzzs: [...prev.janzzs, newJanzz],
        activeJanzzId: newJanzz.id,
        activeJourney: 'janzz',
        activeTier: 1,
        activeScreen: 'workspace',
        listeningTargetKey: opts.targetOccupation ? 'desiredWorkPlace' : 'occupation',
        splitProposal: null,
      })
    );

    if (copiedKeys.length > 0) {
      markFieldsSynced(copiedKeys);
      showToast(`Created JANZZ #${newIndex} (${copiedKeys.length} reused fields)`);
    } else {
      showToast(`Created JANZZ #${newIndex}`);
    }

    pushAjMessage(
      opts.targetOccupation
        ? `Ready with JANZZ #${newIndex} for ${opts.targetOccupation}${copiedKeys.length > 0 ? ` and ${copiedKeys.length} reused details` : ''}. Where would you like to work and what contract fits best?`
        : `Ready for JANZZ #${newIndex}${copiedKeys.length > 0 ? ` — carried over ${copiedKeys.length} shared details` : ''}! What role and contract type are you targeting?`
    );
  };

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
  const activeJanzz = getActiveJanzz(state);

  return (
    <>
      {state.activeScreen === 'chapter_profile' && (
        <ChapterScreen
          headerTitle="Profile"
          headline={copy.profileChapterTitle}
          subtitle={copy.profileChapterSub}
          ctaLabel={copy.letsGo}
          theme="profile"
          onStart={() => enterWorkspace('profile', 1)}
          onFillMyself={() => enterWorkspace('profile', 1, 'fill_myself')}
          onBack={() => setState((prev) => ({ ...prev, activeScreen: 'workspace' }))}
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
          focusedFieldKey={focusedFieldKey}
          mobilePreview={mobilePreview}
          isMobileSheetMode={isMobileSheetMode}
          mobileTab={mobileTab}
          hasSavedResume={hasSavedResume && Boolean(savedSession)}
          activeScenarioId={activeScenarioId}
          onSetMobilePreview={setMobilePreview}
          onSetMobileTab={setMobileTab}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onOpenMobileSheet={(journey, key) => setMobileSheetTarget({ journey, key })}
          onClearFocusedField={() => setFocusedFieldKey(null)}
          onSelectScenario={handleSelectScenario}
          onResumeSavedSession={(simulate8h) => {
            if (!savedSession) return;
            const restored: OnboardingSessionState = {
              ...savedSession,
              simulatedHoursElapsed: simulate8h ? 9 : savedSession.simulatedHoursElapsed,
              activeScreen: 'workspace',
            };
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
            setHasSavedResume(false);
            pushAjMessage(
              simulate8h
                ? 'Welcome back! Since it’s been over 8 hours, I surfaced your skipped items once in case you want to complete them.'
                : 'Welcome back — everything you shared is saved right where we paused.'
            );
          }}
          onDismissSavedResume={() => {
            clearSavedSession();
            setSavedSession(null);
            setHasSavedResume(false);
          }}
          onSelectMarket={(m: MarketCode) => {
            const validLang = MARKET_CONFIG[m].languages.some((l) => l.code === state.language)
              ? state.language
              : MARKET_CONFIG[m].languages[0].code;
            setState((prev) => recomputeTierStatuses({ ...prev, market: m, language: validLang }));
            showToast(`Market switched to ${MARKET_CONFIG[m].name}`);
          }}
          onSelectLanguage={(lang) => {
            setState((prev) => ({
              ...prev,
              language: lang,
              languageAutoNotice: null,
            }));
            showToast(`Language switched to ${lang.toUpperCase()}`);
          }}
          onDismissLanguageAutoNotice={() =>
            setState((prev) => ({ ...prev, languageAutoNotice: null }))
          }
          onChangeInputPanelMode={(panel) =>
            setState((prev) => ({ ...prev, inputPanelMode: panel }))
          }
          onOpenMicExplainer={() =>
            setState((prev) => ({ ...prev, showMicExplainer: true }))
          }
          onDismissMicExplainer={(fallbackToType) =>
            setState((prev) => ({
              ...prev,
              showMicExplainer: false,
              inputPanelMode: fallbackToType ? 'type' : prev.inputPanelMode,
            }))
          }
          onMicPermissionChange={(micPermission) =>
            setState((prev) => ({ ...prev, micPermission }))
          }
          onToggleTts={() => {
            unlockSpeechAudio();
            if (ttsEnabled) stopSpeech();
            setTtsEnabled((v) => !v);
          }}
          onUnlockAudio={unlockSpeechAudio}
          onBargeIn={stopSpeech}
          onSendUserTurn={handleSendUserTurn}
          onSendVoiceAudio={handleSendVoiceAudio}
          onChangeMode={(mode) => {
            if (mode === 'fill_myself') stopSpeech();
            setState((prev) => ({ ...prev, mode }));
            showToast(
              mode === 'fill_myself'
                ? 'Form edit focus — edit any field directly.'
                : 'Talk with AJ mode active.'
            );
          }}
          onSwitchJourney={(journey) => {
            setState((prev) => {
              const activeJ = getActiveJanzz(prev);
              const nextUnfilled = getNextUnfilledFields(journey, 1, prev, activeJ) as FieldKey[];
              return recomputeTierStatuses({
                ...prev,
                activeJourney: journey,
                activeTier: 1,
                listeningTargetKey: nextUnfilled[0] || null,
              });
            });
          }}
          onSaveField={handleSaveField}
          onRequestRemoveValue={(journey, key, itemText) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setPendingRemoval({
              type: 'field',
              journey,
              key,
              itemText,
              label: itemText || reg.label,
            });
          }}
          onAttachMockFile={(journey, key, label) => {
            const cur =
              journey === 'profile'
                ? state.profile.fields[key]
                : getActiveJanzz(state).fields[key];
            const prevAtt = cur?.meta?.attachments || [];
            setState((prev) =>
              applyFieldUpdate(prev, journey, key, {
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
          onChooseSensitivePreferNot={(journey, key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setState((prev) =>
              applyFieldUpdate(prev, journey, key, {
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
                'Great — I expanded Additional Profile details in your form so you can add your nationality, education level, or links.'
              );
            } else if (choice === 'continue') {
              const missingEssential = (
                ['profileName', 'fullName', 'residence', 'contact'] as FieldKey[]
              ).find((k) => !state.profile.fields[k]?.value?.trim());
              if (missingEssential) {
                const label =
                  FIELD_REGISTRY.find((r) => r.key === missingEssential)?.label ||
                  'Profile essential';
                openFieldInForm('profile', missingEssential);
                showToast(`Please complete ${label} before confirming Profile`);
                pushAjMessage(
                  `Let's finish filling in your Profile essentials first — complete ${label} in your form before confirming Profile.`
                );
                return;
              }
              setState((prev) => ({
                ...prev,
                profile: {
                  ...prev.profile,
                  decisionPoint1: 'continue',
                  journeyConfirmed: true,
                  confirmedAt: Date.now(),
                },
                activeJourney: 'janzz',
                activeTier: 1,
                activeScreen: 'chapter_janzz_key',
              }));
              showToast('Profile journey confirmed!');
            } else {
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
          onOpenFinishStep={() => openFinishStepForJanzz()}
          onAddJanzz={() => openAddJanzzFlow()}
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
        />
      )}

      {state.activeScreen === 'janzz_finish' && (
        <JanzzFinishView
          state={state}
          isGenerating={aboutMeGenerating}
          error={aboutMeError}
          onGenerateAboutMe={handleGenerateAboutMe}
          onUpdateAboutMeText={(text) => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId
                  ? {
                      ...j,
                      aboutMe: {
                        text,
                        sourceKeys: j.aboutMe?.sourceKeys || [],
                        accepted: false,
                        lastInstruction: j.aboutMe?.lastInstruction,
                      },
                    }
                  : j
              ),
            }));
          }}
          onAcceptAboutMe={(accepted) => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId && j.aboutMe
                  ? {
                      ...j,
                      finishSkipped: false,
                      aboutMe: {
                        ...j.aboutMe,
                        accepted,
                        acceptedAt: accepted ? Date.now() : undefined,
                      },
                    }
                  : j
              ),
            }));
            if (accepted) {
              showToast('About me accepted & saved');
            }
          }}
          onUpdateCoverPhoto={(cover: CoverPhotoConfig) => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId ? { ...j, coverPhoto: cover } : j
              ),
            }));
          }}
          onEditField={(journey, key) => openFieldInForm(journey, key)}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onBackToWorkspace={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: 3,
            }))
          }
          onContinueToReview={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'janzz_review',
            }))
          }
          onSkipToMatches={() => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId
                  ? { ...j, finishSkipped: true, publishStatus: 'draft' }
                  : j
              ),
              activeScreen: 'matches',
            }));
            showToast('Saved as Draft — Finishing touches card added to Matches');
          }}
        />
      )}

      {state.activeScreen === 'janzz_review' && (
        <JanzzReviewView
          state={state}
          onEditField={(journey, key) => openFieldInForm(journey, key)}
          onEditFinishStep={() => openFinishStepForJanzz()}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onPublishJanzz={() => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId
                  ? {
                      ...j,
                      publishStatus: 'published',
                      publishedAt: Date.now(),
                      journeyConfirmed: true,
                      confirmedAt: Date.now(),
                      finishSkipped: false,
                    }
                  : j
              ),
            }));
            showToast('JANZZ journey confirmed & published for employer matching!');
          }}
          onSaveAsDraft={() => {
            setState((prev) => ({
              ...prev,
              janzzs: prev.janzzs.map((j) =>
                j.id === prev.activeJanzzId
                  ? { ...j, publishStatus: 'draft', publishedAt: undefined }
                  : j
              ),
            }));
            showToast('Saved JANZZ as Draft');
          }}
          onBackToWorkspace={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: 1,
            }))
          }
          onViewMatches={() =>
            setState((prev) => ({ ...prev, activeScreen: 'matches' }))
          }
        />
      )}

      {state.activeScreen === 'matches' && (
        <MatchesView
          state={state}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onBackToJanzz={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
              activeJourney: 'janzz',
              activeTier: 2,
            }))
          }
          onCreateSecondJanzz={() => openAddJanzzFlow()}
          onOpenDashboard={() => setState((prev) => ({ ...prev, activeScreen: 'dashboard' }))}
          onOpenFinishStep={(janzzId) => openFinishStepForJanzz(janzzId)}
          onOpenReviewStep={(janzzId) =>
            setState((prev) => ({
              ...prev,
              activeJanzzId: janzzId,
              activeScreen: 'janzz_review',
            }))
          }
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
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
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
          onOpenFinishStep={(janzzId) => openFinishStepForJanzz(janzzId)}
          onOpenReviewStep={(janzzId) =>
            setState((prev) => ({
              ...prev,
              activeJanzzId: janzzId,
              activeScreen: 'janzz_review',
            }))
          }
          onAddJanzz={() => openAddJanzzFlow()}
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
          onReturnToConversation={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
            }))
          }
        />
      )}

      {state.activeScreen === 'add_janzz' && (
        <AddJanzzReuseView
          state={state}
          preseedOccupation={pendingAddJanzzOccupation}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onBack={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
            }))
          }
          onCreateJanzz={handleExecuteCreateJanzz}
        />
      )}

      {state.activeScreen === 'cv_import' && (
        <CvImportView
          state={state}
          loading={cvToolLoading}
          error={cvToolError}
          lastResult={cvToolResult}
          lastFileName={cvToolFileName}
          onOpenNavMenu={() => setIsNavMenuOpen(true)}
          onResetToNew={handleResetToNew}
          onBack={() =>
            setState((prev) => ({
              ...prev,
              activeScreen: 'workspace',
            }))
          }
          onParseCvPayload={handleParseCvForTool}
          onApplyToWorkspace={handleApplyCvResultToWorkspace}
          onClearResult={() => {
            setCvToolResult(null);
            setCvToolFileName(null);
            setCvToolError(null);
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
            You can close anytime and pick up right where you paused. Any unanswered decision point or draft JANZZ remains saved.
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
                setHasSavedResume(true);
                setState((prev) => ({ ...prev, activeScreen: 'workspace' }));
              }}
              className="min-h-[46px] cursor-pointer rounded-lg border border-white/35 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              Return to conversation
            </button>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet Modal */}
      {mobileSheetTarget && (
        <MobileFieldSheet
          journey={mobileSheetTarget.journey}
          fieldKey={mobileSheetTarget.key}
          entry={
            mobileSheetTarget.journey === 'profile'
              ? state.profile.fields[mobileSheetTarget.key]
              : activeJanzz.fields[mobileSheetTarget.key]
          }
          market={state.market}
          residenceValue={state.profile.fields.residence?.value}
          onSave={handleSaveField}
          onRequestRemove={(journey, key, itemText) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setPendingRemoval({
              type: 'field',
              journey,
              key,
              itemText,
              label: itemText || reg.label,
            });
          }}
          onAttachFile={(journey, key, label) => {
            const cur =
              journey === 'profile'
                ? state.profile.fields[key]
                : activeJanzz.fields[key];
            const prevAtt = cur?.meta?.attachments || [];
            setState((prev) =>
              applyFieldUpdate(prev, journey, key, {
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
          onChoosePreferNot={(journey, key) => {
            const reg = FIELD_REGISTRY.find((r) => r.key === key)!;
            setState((prev) =>
              applyFieldUpdate(prev, journey, key, {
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
          onClose={() => setMobileSheetTarget(null)}
        />
      )}

      {/* Global Hamburger Navigation Drawer */}
      <NavigationDrawer
        isOpen={isNavMenuOpen}
        state={state}
        onClose={() => setIsNavMenuOpen(false)}
        onNavigateWorkspace={(journey, tab, janzzId) => {
          stopSpeech();
          setState((prev) => ({
            ...prev,
            activeScreen: 'workspace',
            activeJourney: journey,
            activeJanzzId: janzzId || prev.activeJanzzId,
            mode: tab === 'form' ? 'fill_myself' : 'talk',
          }));
          if (tab) {
            setMobileTab(tab);
          }
        }}
        onNavigateScreen={(screen: ActiveScreen, janzzId?: string) => {
          stopSpeech();
          if (screen === 'janzz_finish') {
            openFinishStepForJanzz(janzzId);
            return;
          }
          setState((prev) => ({
            ...prev,
            activeScreen: screen,
            activeJanzzId: janzzId || prev.activeJanzzId,
          }));
        }}
        onAddJanzz={() => openAddJanzzFlow()}
        onResetToNew={handleResetToNew}
      />

      {/* Confirm Card for EVERY Removal */}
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
              This will clear it from your {pendingRemoval.type === 'janzz' ? 'saved job searches' : 'form'}. You can always add it again later.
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
