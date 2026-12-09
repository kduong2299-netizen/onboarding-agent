import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Clock,
  FileText,
  Globe,
  HelpCircle,
  Keyboard,
  Layers,
  List,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Monitor,
  PauseCircle,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  SkipBack,
  Smartphone,
  Smile,
  Square,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FIELD_REGISTRY,
  MARKET_CONFIG,
  UI_COPY,
} from '../data/fieldRegistry';
import {
  AppLanguage,
  FieldEntry,
  FieldKey,
  InteractionMode,
  JourneyType,
  MarketCode,
  OnboardingSessionState,
  OntologyChipOption,
  PrototypeScenarioId,
  TierNumber,
} from '../types/onboarding';
import {
  PROTOTYPE_SCENARIOS,
  generateJanzzTitle,
  getActiveJanzz,
  getFieldsForJourneyTier,
  getImportedReviewCounts,
  isTierComplete,
} from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';
import { FieldCard } from './FieldCard';
import { DecisionPointCard, TierCheckmarks } from './MatchesAndDashboard';

const ALL_LANGUAGES: Array<{ code: AppLanguage; label: string; short: string }> = [
  { code: 'en', label: 'English', short: 'EN' },
  { code: 'id', label: 'Bahasa Indonesia', short: 'ID' },
  { code: 'vi', label: 'Tiếng Việt', short: 'VI' },
  { code: 'de', label: 'Deutsch', short: 'DE' },
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'it', label: 'Italiano', short: 'IT' },
];

interface OnboardingWorkspaceProps {
  state: OnboardingSessionState;
  ajMood: 'idle' | 'listening' | 'thinking' | 'speaking' | 'happy';
  isSpeaking: boolean;
  isAgentBusy: boolean;
  busyStageLabel: string | null;
  ttsEnabled: boolean;
  apiError: string | null;
  cvLoading: boolean;
  cvError: string | null;
  actionToast: string | null;
  justUpdatedKeys: FieldKey[];
  suggestedReplies: string[];
  hasSavedResume: boolean;
  activeScenarioId: PrototypeScenarioId;
  onSelectScenario: (id: PrototypeScenarioId) => void;
  onResumeSavedSession: (simulate8h?: boolean) => void;
  onDismissSavedResume: () => void;
  onSelectMarket: (market: MarketCode) => void;
  onSelectLanguage: (lang: AppLanguage) => void;
  onDismissLanguageAutoNotice: () => void;
  onChangeInputPanelMode: (panel: 'voice' | 'type') => void;
  onOpenMicExplainer: () => void;
  onDismissMicExplainer: (fallbackToType: boolean) => void;
  onMicPermissionChange: (perm: OnboardingSessionState['micPermission']) => void;
  onUploadCvFile: (file: File) => void;
  onPasteCvText: (text: string) => void;
  onUseSampleCv: () => void;
  onToggleTts: () => void;
  onBargeIn: () => void;
  onSendUserTurn: (text: string, source: 'voice' | 'typed') => void;
  onSendVoiceAudio: (audioBase64: string, mimeType: string, browserTranscript?: string) => void;
  onChangeMode: (mode: InteractionMode) => void;
  onSwitchJourneyTier: (journey: JourneyType, tier: TierNumber) => void;
  onFocusTarget: (key: FieldKey) => void;
  onConfirmDraft: (key: FieldKey) => void;
  onQuickSaveTyped: (key: FieldKey, val: string) => void;
  onParkField: (key: FieldKey) => void;
  onOpenManualEdit: (key: FieldKey) => void;
  onRequestRemoveValue: (key: FieldKey, itemText?: string) => void;
  onAttachMockFile: (key: FieldKey, label: string) => void;
  onChooseSensitivePreferNot: (key: FieldKey) => void;
  onSelectOntologyChip: (opt: OntologyChipOption | { id: string; label: string }) => void;
  onKeepRawOntology: () => void;
  onRejectOntology: () => void;
  onAcceptSplitJanzz: () => void;
  onDismissSplitJanzz: () => void;
  onRespondSocialTag: (accept: boolean) => void;
  onAnswerDp1: (choice: 'detail' | 'continue' | 'later') => void;
  onAnswerDp2: (choice: 'detail' | 'matches' | 'later') => void;
  onAnswerExtrasGate: (choice: 'accepted' | 'later') => void;
  onOpenFinishStep: () => void;
  onReuseFromFirstJanzz: () => void;
  onDismissReusePrompt: () => void;
  onAddJanzz: () => void;
  onPauseAndSave: () => void;
  onOpenDashboard: () => void;
  onRecordAsrFailure: () => void;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev?: unknown) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const OnboardingWorkspace: React.FC<OnboardingWorkspaceProps> = ({
  state,
  ajMood,
  isSpeaking,
  isAgentBusy,
  busyStageLabel,
  ttsEnabled,
  apiError,
  cvLoading,
  cvError,
  actionToast,
  justUpdatedKeys,
  suggestedReplies,
  hasSavedResume,
  activeScenarioId,
  onSelectScenario,
  onResumeSavedSession,
  onDismissSavedResume,
  onSelectMarket,
  onSelectLanguage,
  onDismissLanguageAutoNotice,
  onChangeInputPanelMode,
  onOpenMicExplainer,
  onDismissMicExplainer,
  onMicPermissionChange,
  onUploadCvFile,
  onPasteCvText,
  onUseSampleCv,
  onToggleTts,
  onBargeIn,
  onSendUserTurn,
  onSendVoiceAudio,
  onChangeMode,
  onSwitchJourneyTier,
  onFocusTarget,
  onConfirmDraft,
  onQuickSaveTyped,
  onParkField,
  onOpenManualEdit,
  onRequestRemoveValue,
  onAttachMockFile,
  onChooseSensitivePreferNot,
  onSelectOntologyChip,
  onKeepRawOntology,
  onRejectOntology,
  onAcceptSplitJanzz,
  onDismissSplitJanzz,
  onRespondSocialTag,
  onAnswerDp1,
  onAnswerDp2,
  onAnswerExtrasGate,
  onOpenFinishStep,
  onReuseFromFirstJanzz,
  onDismissReusePrompt,
  onAddJanzz,
  onPauseAndSave,
  onOpenDashboard,
  onRecordAsrFailure,
}) => {
  const [textInput, setTextInput] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [micNote, setMicNote] = useState<string | null>(null);
  const [mobilePreview, setMobilePreview] = useState(false);
  const [mobileCanvasOpen, setMobileCanvasOpen] = useState(false);
  const [showOverviewDrawer, setShowOverviewDrawer] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showLanguageMenu, setShowLanguageMenu] = useState(false);
  const [showScenarioMenu, setShowScenarioMenu] = useState(false);
  const [showPasteCv, setShowPasteCv] = useState(false);
  const [pastedCvText, setPastedCvText] = useState('');
  const [cvCardExpanded, setCvCardExpanded] = useState(true);
  const [reuseBannerDismissed, setReuseBannerDismissed] = useState(false);

  const isRecordingRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const committedTranscriptRef = useRef('');
  const sessionTranscriptRef = useRef('');
  const manualStopRef = useRef(false);
  const cvFileInputRef = useRef<HTMLInputElement>(null);
  const typeInputRef = useRef<HTMLInputElement>(null);

  const copy = UI_COPY[state.language] || UI_COPY.en;
  const activeJanzz = getActiveJanzz(state);
  const lastAjTurn = [...state.transcript].reverse().find((t) => t.speaker === 'aj');
  const lastUserTurn = [...state.transcript].reverse().find((t) => t.speaker === 'user');
  const reviewCounts = getImportedReviewCounts(state, activeJanzz);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    if (state.cvStatus === 'imported') {
      setCvCardExpanded(false);
    } else if (state.cvStatus === 'idle') {
      setCvCardExpanded(true);
    }
  }, [state.cvStatus]);

  useEffect(() => {
    if (state.inputPanelMode === 'type') {
      const t = window.setTimeout(() => typeInputRef.current?.focus(), 80);
      return () => window.clearTimeout(t);
    }
  }, [state.inputPanelMode]);

  const cleanupAudioHardware = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicLevel(0);
  };

  const stopOptionalSpeechHint = () => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
  };

  useEffect(() => {
    return () => {
      isRecordingRef.current = false;
      stopOptionalSpeechHint();
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      cleanupAudioHardware();
    };
  }, []);

  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((prev) => {
        const next = prev + 1;
        if (next >= 60) {
          stopAndSendRecording();
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording]);

  const getCombinedHintTranscript = () =>
    [committedTranscriptRef.current, sessionTranscriptRef.current]
      .filter((s) => s.trim().length > 0)
      .join(' ')
      .trim();

  const startOptionalSpeechHint = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) return;

    manualStopRef.current = false;
    sessionTranscriptRef.current = '';

    try {
      const rec = new SR();
      const langMap: Record<string, string> = {
        en: 'en-US',
        id: 'id-ID',
        vi: 'vi-VN',
        de: 'de-CH',
        fr: 'fr-CH',
        it: 'it-CH',
      };
      rec.lang = langMap[state.language] || 'en-US';
      rec.interimResults = true;
      rec.continuous = true;

      rec.onresult = (event) => {
        let combined = '';
        const results = event.results as unknown as ArrayLike<{ 0?: { transcript?: string } }>;
        for (let i = 0; i < results.length; i++) {
          combined += results[i]?.[0]?.transcript || '';
        }
        sessionTranscriptRef.current = combined.trim();
        setLiveTranscript(getCombinedHintTranscript());
      };

      rec.onerror = () => {
        // MediaRecorder + Gemini voice-turn is primary
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (!manualStopRef.current && isRecordingRef.current) {
          if (sessionTranscriptRef.current.trim()) {
            committedTranscriptRef.current = getCombinedHintTranscript();
            sessionTranscriptRef.current = '';
          }
          startOptionalSpeechHint();
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      // ignore if unsupported
    }
  };

  const stopAndSendRecording = () => {
    if (!isRecordingRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);
    stopOptionalSpeechHint();

    const browserHint = getCombinedHintTranscript();
    committedTranscriptRef.current = '';
    sessionTranscriptRef.current = '';
    setLiveTranscript('');

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];
        cleanupAudioHardware();
        mediaRecorderRef.current = null;

        if (blob.size < 300 && !browserHint) {
          setMicNote('No clear audio detected — tap to record again or use Type instead.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.split(',')[1] || '';
          if (base64 || browserHint) {
            onSendVoiceAudio(base64, mimeType, browserHint);
          } else {
            setMicNote('Could not read audio clip — please try again or use Type instead.');
          }
        };
        reader.readAsDataURL(blob);
      };
      recorder.stop();
    } else {
      cleanupAudioHardware();
      if (browserHint) {
        onSendUserTurn(browserHint, 'voice');
      }
    }
  };

  const beginLiveRecording = async () => {
    if (isSpeaking) {
      onBargeIn();
    }

    setMicNote(null);
    committedTranscriptRef.current = '';
    sessionTranscriptRef.current = '';
    setLiveTranscript('');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onMicPermissionChange('unavailable');
      onChangeInputPanelMode('type');
      setMicNote('Microphone is unavailable in this browser — switched smoothly to Type instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      onMicPermissionChange('granted');
      streamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          const avg = data.reduce((a, b) => a + b, 0) / data.length;
          setMicLevel(Math.min(100, Math.round((avg / 110) * 100)));
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const chosenMime = preferredTypes.find(
        (t) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(t)
      );
      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);

      isRecordingRef.current = true;
      setIsRecording(true);
      startOptionalSpeechHint();
    } catch {
      cleanupAudioHardware();
      onMicPermissionChange('denied');
      onChangeInputPanelMode('type');
      setMicNote('Microphone access was blocked — you can type right here without losing progress.');
    }
  };

  // v4 Mic button: shows explainer ONLY on first press when micPermission === 'unknown'
  const handleMicPress = async () => {
    if (isAgentBusy) return;

    if (isRecordingRef.current) {
      stopAndSendRecording();
      return;
    }

    if (state.micPermission === 'unknown' && !state.showMicExplainer) {
      onOpenMicExplainer();
      return;
    }

    await beginLiveRecording();
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim() || isAgentBusy) return;
    if (isSpeaking) onBargeIn();
    onSendUserTurn(textInput.trim(), 'typed');
    setTextInput('');
  };

  const handleFocusNextUnconfirmed = () => {
    // Prioritize Check this / Tier 1 unconfirmed items
    const checkProfile = Object.values(state.profile.fields).find(
      (f) => f && f.value && !f.confirmed
    );
    const checkJanzz = Object.values(activeJanzz.fields).find(
      (f) => f && f.value && !f.confirmed
    );
    const target =
      state.activeJourney === 'profile'
        ? checkProfile || checkJanzz
        : checkJanzz || checkProfile;

    if (target) {
      const reg = FIELD_REGISTRY.find((r) => r.key === target.key);
      if (reg) {
        onSwitchJourneyTier(reg.journey, reg.defaultTier);
        onFocusTarget(reg.key);
      }
    }
    if (mobilePreview || window.innerWidth < 1024) {
      setMobileCanvasOpen(true);
    }
  };

  const currentFields = getFieldsForJourneyTier(
    state.activeJourney,
    state.activeTier,
    state.market,
    activeJanzz
  );
  const regularFields = currentFields.filter((f) => !f.sensitivePrivate);
  const privateFields = currentFields.filter((f) => f.sensitivePrivate);

  const fieldsStore: Partial<Record<FieldKey, FieldEntry>> =
    state.activeJourney === 'profile' ? state.profile.fields : activeJanzz.fields;

  const profileT1Ready = isTierComplete('profile', 1, state);
  const janzzT1Ready = isTierComplete('janzz', 1, state, activeJanzz);

  const showReuseQuestion =
    state.activeJourney === 'janzz' &&
    activeJanzz.index >= 2 &&
    !activeJanzz.reusedFromJanzzId &&
    !reuseBannerDismissed;

  const residenceVal = state.profile.fields.residence?.value;

  const effectiveMood = isRecording
    ? 'listening'
    : isAgentBusy
      ? 'thinking'
      : isSpeaking
        ? 'speaking'
        : ajMood;

  const formatDuration = (s: number) => `0:${String(s).padStart(2, '0')}`;
  const currentLangMeta = ALL_LANGUAGES.find((l) => l.code === state.language) || ALL_LANGUAGES[0];

  const groupedScenarios = PROTOTYPE_SCENARIOS.reduce<Record<string, typeof PROTOTYPE_SCENARIOS>>(
    (acc, item) => {
      if (!acc[item.group]) acc[item.group] = [];
      acc[item.group].push(item);
      return acc;
    },
    {}
  );

  // Shared structured Field Canvas body for Desktop column & Mobile Bottom-Sheet
  const renderCanvasBody = () => (
    <div className="flex-1 space-y-5 p-4 sm:p-6 lg:p-8">
      {actionToast && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#36A8B8]/40 bg-[#EFFAFD] px-4 py-2.5 text-xs font-semibold text-[#0C587C]"
        >
          <Check className="h-4 w-4 shrink-0 text-[#177F9B]" />
          <span>{actionToast}</span>
        </div>
      )}

      {/* Tier 1 CV Verification Guidance Banner */}
      {reviewCounts.tier1UnconfirmedCvCount > 0 && state.activeTier === 1 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">
                Tier 1 review needed ({reviewCounts.tier1UnconfirmedCvCount}{' '}
                {reviewCounts.tier1UnconfirmedCvCount === 1 ? 'card' : 'cards'} unconfirmed)
              </p>
              <p className="mt-0.5 text-amber-900/90">
                Imported and sensitive details are never confirmed automatically. Confirm or edit each Tier 1 card before proceeding.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleFocusNextUnconfirmed}
            className="min-h-[34px] shrink-0 cursor-pointer rounded-lg border border-amber-400/70 bg-white px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            Jump to next card
          </button>
        </div>
      )}

      {/* Journey & Tier Segmented Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => onSwitchJourneyTier('profile', 1)}
            className={`min-h-[36px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 ${
              state.activeJourney === 'profile'
                ? 'bg-white text-[#0C587C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            1. Profile {profileT1Ready ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => onSwitchJourneyTier('janzz', 1)}
            className={`min-h-[36px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 ${
              state.activeJourney === 'janzz'
                ? 'bg-white text-[#0C587C] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            2. JANZZ #{activeJanzz.index} {janzzT1Ready ? '✓' : ''}
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {([1, 2, 3] as TierNumber[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onSwitchJourneyTier(state.activeJourney, t)}
              className={`min-h-[36px] cursor-pointer rounded-md px-3 text-xs font-semibold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 ${
                state.activeTier === t
                  ? 'bg-[#177F9B] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tier {t}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Tier Context Line + Review Count */}
      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span>Market: {MARKET_CONFIG[state.market].name}</span>
        <span aria-hidden="true">·</span>
        <span>
          {state.market === 'CH' ? 'Oral language in Tier 1' : 'Oral language in Tier 2'}
        </span>
        {reviewCounts.totalImported > 0 && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0C587C]">
              {reviewCounts.totalImported} From CV
              {reviewCounts.unconfirmedCount > 0
                ? ` (${reviewCounts.unconfirmedCount} to review)`
                : ' (all confirmed)'}
            </span>
          </>
        )}
        {activeJanzz.firstJobMode && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0C587C]">
              First-job mode active (Education in Tier 1)
            </span>
          </>
        )}
        {activeJanzz.vehicleMode && (
          <>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-[#0C587C]">
              Vehicle/machine field promoted to Tier 1
            </span>
          </>
        )}
      </div>

      {/* JANZZ #2 Reuse Question */}
      {showReuseQuestion && (
        <div className="rounded-2xl border border-[#177F9B]/35 bg-white p-5 shadow-xs">
          <p className="text-xs font-semibold text-[#177F9B]">
            Fast start for JANZZ #{activeJanzz.index}
          </p>
          <h3 className="mt-1 font-display text-base font-bold text-slate-900">
            Reuse your work permit, oral languages, and education from JANZZ #1?
          </h3>
          <p className="mt-1 text-xs text-slate-600">
            So AJ only asks what’s different for this job search.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onReuseFromFirstJanzz}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880] active:scale-[0.98]"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Yes, reuse shared fields</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setReuseBannerDismissed(true);
                onDismissReusePrompt();
              }}
              className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.98]"
            >
              Ask fresh
            </button>
          </div>
        </div>
      )}

      {/* Decision Point 1 */}
      {state.activeJourney === 'profile' &&
        state.activeTier === 1 &&
        profileT1Ready &&
        state.profile.decisionPoint1 !== 'continue' && (
          <DecisionPointCard
            title="Profile essentials are ready — add more detail, or continue to your JANZZ?"
            description="Your core Profile is saved. Tier 2 adds street/canton, nationality, education level, links, and a photo."
            effortText="~2 min for Tier 2"
            primaryLabel="Continue to your JANZZ"
            secondaryLabel="Add more detail (Tier 2)"
            onPrimary={() => onAnswerDp1('continue')}
            onSecondary={() => onAnswerDp1('detail')}
            onLater={() => onAnswerDp1('later')}
          />
        )}

      {/* Decision Point 2 */}
      {state.activeJourney === 'janzz' &&
        state.activeTier === 1 &&
        janzzT1Ready && (
          <DecisionPointCard
            title="Core search is complete — add more detail, or see your job matches?"
            description="You have enough confirmed details for matching. Adding Tier 2 sharpens ranking or lets you wrap up your Finish & About me step."
            effortText="~3 min for Tier 2"
            primaryLabel="See your job matches"
            secondaryLabel="Add more detail (Tier 2)"
            onPrimary={() => onAnswerDp2('matches')}
            onSecondary={() => onAnswerDp2('detail')}
            onLater={() => onAnswerDp2('later')}
          />
        )}

      {/* Softer Extras Gate after Tier 2 */}
      {state.activeTier === 2 &&
        isTierComplete(state.activeJourney, 2, state, activeJanzz) && (
          <DecisionPointCard
            title="Tier 2 details look great — want to explore optional Tier 3 extras?"
            description="Tier 3 covers achievements, earlier jobs, and optional personal items — or jump straight to Finish & About me."
            effortText="Optional · ~2 min"
            primaryLabel={
              state.activeJourney === 'profile'
                ? 'Continue to JANZZ'
                : 'Finish & About me'
            }
            secondaryLabel="Open Tier 3 extras"
            onPrimary={() =>
              state.activeJourney === 'profile'
                ? onAnswerDp1('continue')
                : onOpenFinishStep()
            }
            onSecondary={() => onAnswerExtrasGate('accepted')}
            onLater={() => onAnswerExtrasGate('later')}
          />
        )}

      {/* JANZZ Finish & About me CTA after Tier 3 */}
      {state.activeJourney === 'janzz' && state.activeTier === 3 && (
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#177F9B]/35 bg-[#EFFAFD] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-[#0C587C]">Next step · JANZZ Finish</p>
            <h3 className="mt-0.5 font-display text-base font-bold text-slate-900">
              Generate your About me & optional cover photo
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Uses confirmed facts only. Review and accept before publishing your JANZZ.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenFinishStep}
            className="flex min-h-[42px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880]"
          >
            <span>Open Finish step</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Regular Field Cards */}
      <div className="space-y-3.5">
        {regularFields.map((reg) => (
          <FieldCard
            key={reg.key}
            registry={reg}
            entry={fieldsStore[reg.key]}
            isListeningTarget={state.listeningTargetKey === reg.key}
            isJustUpdated={justUpdatedKeys.includes(reg.key)}
            residenceSuggestion={residenceVal}
            onFocusTarget={onFocusTarget}
            onConfirmDraft={onConfirmDraft}
            onQuickSaveTyped={onQuickSaveTyped}
            onParkField={onParkField}
            onOpenManualEdit={onOpenManualEdit}
            onRequestRemoveValue={onRequestRemoveValue}
            onAttachMockFile={onAttachMockFile}
            onChooseSensitivePreferNot={onChooseSensitivePreferNot}
          />
        ))}
      </div>

      {/* Dedicated Optional · Private Zone in Tier 3 */}
      {privateFields.length > 0 && (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-100/80 p-5">
          <div className="flex items-start gap-2.5">
            <Lock className="mt-0.5 h-4 w-4 text-slate-600" />
            <div>
              <h3 className="font-display text-sm font-bold text-slate-900">
                Optional · private
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                AJ never asks these by voice. “Prefer not to say” is always an equal choice.
              </p>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {privateFields.map((reg) => (
              <FieldCard
                key={reg.key}
                registry={reg}
                entry={fieldsStore[reg.key]}
                isListeningTarget={false}
                isJustUpdated={justUpdatedKeys.includes(reg.key)}
                onFocusTarget={onFocusTarget}
                onConfirmDraft={onConfirmDraft}
                onQuickSaveTyped={onQuickSaveTyped}
                onParkField={onParkField}
                onOpenManualEdit={onOpenManualEdit}
                onRequestRemoveValue={onRequestRemoveValue}
                onAttachMockFile={onAttachMockFile}
                onChooseSensitivePreferNot={onChooseSensitivePreferNot}
              />
            ))}
          </div>
        </div>
      )}

      {/* Primary Canvas Continue Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <Clock className="h-3.5 w-3.5" />
          <span>Confirmed details autosave automatically</span>
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {state.activeJourney === 'janzz' && janzzT1Ready && (
            <button
              type="button"
              onClick={onOpenFinishStep}
              className="flex min-h-[46px] cursor-pointer items-center gap-2 rounded-lg border border-[#177F9B] bg-white px-4 text-xs font-semibold text-[#0C587C] hover:bg-[#EFFAFD]"
            >
              <span>Finish & About me</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (state.activeJourney === 'profile') {
                onAnswerDp1('continue');
              } else if (state.activeTier === 3) {
                onOpenFinishStep();
              } else {
                onAnswerDp2('matches');
              }
            }}
            className="flex min-h-[46px] cursor-pointer items-center gap-2 rounded-lg bg-[#36A8B8] px-6 text-sm font-semibold text-white shadow-xs transition-all hover:bg-[#2B93A3] active:scale-[0.98]"
          >
            <span>
              {state.activeJourney === 'profile'
                ? 'Continue to JANZZ'
                : state.activeTier === 3
                  ? 'Continue to Finish'
                  : 'See job matches'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F4F8FA]">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Left: Brand + Context + Language Chip */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenDashboard}
              className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 active:scale-95"
              aria-label="Open Dashboard"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <span className="font-display text-base font-bold text-[#0C587C] whitespace-nowrap shrink-0">
              JANZZ
            </span>
            <span className="hidden text-xs text-slate-500 md:inline truncate">
              {state.activeJourney === 'profile'
                ? `Profile · Tier ${state.activeTier}`
                : `${generateJanzzTitle(activeJanzz)} · Tier ${state.activeTier}`}
            </span>

            {/* Visible Language Selector Chip */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowLanguageMenu((v) => !v);
                  setShowScenarioMenu(false);
                }}
                aria-expanded={showLanguageMenu}
                className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 hover:border-[#36A8B8] hover:bg-white whitespace-nowrap shrink-0"
              >
                <Globe className="h-3.5 w-3.5 text-[#177F9B]" />
                <span>{currentLangMeta.short}</span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              {showLanguageMenu && (
                <div className="absolute left-0 top-11 z-50 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Voice & UI language (one-tap switch)
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-1.5">
                    {ALL_LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => {
                          onSelectLanguage(lang.code);
                          setShowLanguageMenu(false);
                        }}
                        className={`min-h-[34px] cursor-pointer rounded-lg border px-2 text-left text-xs font-medium ${
                          state.language === lang.code
                            ? 'border-[#177F9B] bg-[#EFFAFD] font-semibold text-[#0C587C]'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang.label}
                      </button>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] font-semibold text-slate-500">
                    Market rules
                  </p>
                  <div className="mt-1.5 flex gap-1.5">
                    {(['CH', 'ID', 'VN'] as MarketCode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          onSelectMarket(m);
                          setShowLanguageMenu(false);
                        }}
                        className={`min-h-[32px] flex-1 cursor-pointer rounded-lg border text-xs font-semibold ${
                          state.market === m
                            ? 'border-[#177F9B] bg-[#177F9B] text-white'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Imported Review Counter */}
            {reviewCounts.unconfirmedCount > 0 && (
              <button
                type="button"
                onClick={handleFocusNextUnconfirmed}
                className="hidden sm:inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                <FileText className="h-3.5 w-3.5 text-amber-700" />
                <span className="font-mono tabular-nums">
                  {reviewCounts.unconfirmedCount} to review
                </span>
                {reviewCounts.checkThisCount > 0 && (
                  <span className="text-amber-700">
                    · {reviewCounts.checkThisCount} Check this
                  </span>
                )}
              </button>
            )}
          </div>

          {/* Center: Tier Checkmarks (no percentages) */}
          <div className="hidden xl:flex items-center gap-4 text-slate-700 shrink-0">
            <TierCheckmarks label="Profile" tiers={state.profile.tierStatus} />
            <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
            <TierCheckmarks label={`JANZZ #${activeJanzz.index}`} tiers={activeJanzz.tierStatus} />
          </div>

          {/* Right Controls: Prototype States Switcher, Desktop/Mobile Preview, Add JANZZ, Pause */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Prototype States Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setShowScenarioMenu((v) => !v);
                  setShowLanguageMenu(false);
                }}
                aria-expanded={showScenarioMenu}
                className="flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 hover:border-[#36A8B8] hover:bg-white whitespace-nowrap shrink-0"
              >
                <Layers className="h-3.5 w-3.5 text-[#177F9B]" />
                <span className="hidden sm:inline">Prototype States</span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>

              {showScenarioMenu && (
                <div className="absolute right-0 top-11 z-50 max-h-[75vh] w-72 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                  <p className="text-[11px] font-semibold text-slate-500">
                    Jump to any PRD v4 interactive state
                  </p>
                  <div className="mt-2 space-y-3">
                    {Object.entries(groupedScenarios).map(([group, items]) => (
                      <div key={group}>
                        <p className="text-[11px] font-bold text-[#0C587C]">{group}</p>
                        <div className="mt-1 space-y-1">
                          {items.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                onSelectScenario(item.id);
                                setShowScenarioMenu(false);
                              }}
                              className={`flex min-h-[34px] w-full cursor-pointer items-center justify-between rounded-lg px-2.5 text-left text-xs ${
                                activeScenarioId === item.id
                                  ? 'bg-[#EFFAFD] font-semibold text-[#0C587C]'
                                  : 'text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <span>{item.label}</span>
                              {activeScenarioId === item.id && (
                                <Check className="h-3.5 w-3.5 text-[#177F9B]" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden lg:flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setMobilePreview(false)}
                className={`flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                  !mobilePreview ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setMobilePreview(true)}
                className={`flex h-8 cursor-pointer items-center gap-1 rounded-md px-2 text-xs font-medium transition-colors ${
                  mobilePreview ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onAddJanzz}
              className="hidden md:flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-[#177F9B]/30 bg-[#177F9B]/8 px-2.5 text-xs font-semibold text-[#0C587C] transition-all hover:bg-[#177F9B]/15 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add JANZZ</span>
            </button>

            <button
              type="button"
              onClick={onPauseAndSave}
              className="flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-medium text-slate-700 transition-all hover:bg-slate-50 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Pause</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Workspace */}
      <div
        className={`relative mx-auto flex w-full flex-1 flex-col ${
          mobilePreview
            ? 'my-4 max-w-[420px] overflow-hidden rounded-[32px] border-4 border-slate-900 bg-white shadow-2xl'
            : 'max-w-7xl lg:grid lg:grid-cols-12'
        }`}
      >
        {/* CONVERSATION-FIRST STAGE COLUMN */}
        <section
          className={`janzz-stage-gradient flex flex-col justify-between text-white ${
            mobilePreview
              ? 'min-h-[760px] p-4'
              : 'min-h-[calc(100vh-3.5rem)] p-4 sm:p-6 lg:col-span-5 lg:sticky lg:top-14 lg:max-h-[calc(100vh-3.5rem)]'
          }`}
        >
          {/* Top Stage Controls: Talk / Edit manually + Voice toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-black/20 p-1">
              <button
                type="button"
                onClick={() => onChangeMode('talk')}
                className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  state.mode === 'talk'
                    ? 'bg-white text-[#0C587C] shadow-xs'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <Mic className="h-3.5 w-3.5" />
                <span>Talk with AJ</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeMode('fill_myself');
                  if (mobilePreview || window.innerWidth < 1024) {
                    setMobileCanvasOpen(true);
                  }
                }}
                className={`flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-all whitespace-nowrap shrink-0 ${
                  state.mode === 'fill_myself'
                    ? 'bg-white text-[#0C587C] shadow-xs'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>{copy.editManually}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleTts}
              className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white transition-all hover:bg-white/20"
              title="Toggle voice readout"
            >
              {ttsEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>{ttsEnabled ? 'Voice on' : 'Muted'}</span>
            </button>
          </div>

          {/* Scrollable Conversation & CV Stage Body */}
          <div className="my-3 flex-1 overflow-y-auto janzz-scroll space-y-3.5 pr-1">
            {/* Optional Saved Session Resume Banner */}
            {hasSavedResume && (
              <div className="rounded-xl border border-white/30 bg-[#0A4A6B]/85 p-3.5 text-xs text-white">
                <p className="font-semibold">Saved progress found on this device</p>
                <p className="mt-0.5 text-white/80">
                  Pick up right where you left off or keep starting fresh here.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onResumeSavedSession(false)}
                    className="min-h-[34px] cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#0C587C]"
                  >
                    Resume session
                  </button>
                  <button
                    type="button"
                    onClick={() => onResumeSavedSession(true)}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-white/30 px-2.5 text-xs font-medium text-white"
                  >
                    Simulate 8h return
                  </button>
                  <button
                    type="button"
                    onClick={onDismissSavedResume}
                    className="min-h-[34px] cursor-pointer px-2 text-xs text-white/75 underline"
                  >
                    Start fresh
                  </button>
                </div>
              </div>
            )}

            {/* Mascot (compact on mobile/mobilePreview) */}
            {!mobilePreview && (
              <div className="flex justify-center py-1">
                <AjMascot
                  variant="stage"
                  mood={effectiveMood}
                  onClick={() => {
                    if (isSpeaking) onBargeIn();
                  }}
                />
              </div>
            )}

            {/* Speech Auto-Detected Language Switch Banner */}
            {state.languageAutoNotice && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-200/45 bg-[#0A4A6B]/90 px-3.5 py-2.5 text-xs text-white">
                <span>
                  Detected{' '}
                  <strong>
                    {ALL_LANGUAGES.find((l) => l.code === state.languageAutoNotice?.to)?.label ||
                      state.languageAutoNotice.to}
                  </strong>{' '}
                  · switched automatically
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (state.languageAutoNotice) {
                        onSelectLanguage(state.languageAutoNotice.from);
                      }
                      onDismissLanguageAutoNotice();
                    }}
                    className="cursor-pointer rounded bg-white/20 px-2 py-1 text-[11px] font-semibold text-white hover:bg-white/30"
                  >
                    Switch back to {state.languageAutoNotice.from.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={onDismissLanguageAutoNotice}
                    className="cursor-pointer text-white/75 hover:text-white"
                    aria-label="Dismiss language notice"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {/* AJ Greeting / Speech Card (Clean rounded border, zero thick left stripe) */}
            <div className="flex items-start gap-3">
              <AjMascot
                variant="avatar"
                mood={effectiveMood}
                onClick={() => {
                  if (isSpeaking) onBargeIn();
                }}
              />
              <div className="flex-1 rounded-xl border border-white/25 bg-white/15 p-4 backdrop-blur-sm">
                <p className="font-display text-sm font-bold leading-snug text-white sm:text-base">
                  {state.mode === 'fill_myself'
                    ? 'Manual edit mode — tap any card on the right (or open cards below on mobile) to fill fields directly.'
                    : lastAjTurn?.text ||
                      "Hi, I'm AJ! Tell me where you're based and what role you're looking for — or drop your CV below."}
                </p>
                {state.mode !== 'fill_myself' && lastAjTurn?.helperText && (
                  <p className="mt-2 text-xs leading-relaxed text-white/85">
                    {lastAjTurn.helperText}
                  </p>
                )}
                {isSpeaking && (
                  <button
                    type="button"
                    onClick={onBargeIn}
                    className="mt-2.5 cursor-pointer rounded bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/30"
                  >
                    Tap to interrupt AJ
                  </button>
                )}
              </div>
            </div>

            {/* "Here's what I found" Summary Card after CV import */}
            {state.cvStatus === 'imported' && (
              <div className="rounded-xl border border-white/30 bg-white p-4 text-slate-900 shadow-sm">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#0C587C]">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>Here’s what I found · {state.cvUploadedName || 'Your CV'}</span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded border border-[#177F9B]/25 bg-[#EFFAFD] px-2 py-0.5 text-[11px] font-semibold text-[#0C587C]">
                    <FileText className="h-3 w-3" />
                    <span>From CV</span>
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-700">
                  {state.cvSummary ||
                    'I drafted your Profile and JANZZ cards marked From CV. Nothing is confirmed automatically — review Tier 1 items before continuing.'}
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs">
                  <span className="font-medium text-slate-600">
                    {reviewCounts.totalImported} imported ·{' '}
                    <span className="text-amber-800 font-semibold">
                      {reviewCounts.unconfirmedCount} awaiting confirmation
                    </span>
                    {reviewCounts.checkThisCount > 0
                      ? ` (${reviewCounts.checkThisCount} Check this)`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={handleFocusNextUnconfirmed}
                    className="cursor-pointer font-semibold text-[#177F9B] hover:underline"
                  >
                    Review Tier 1 cards
                  </button>
                </div>
              </div>
            )}

            {/* Pinned CV Upload & Paste Card (Inline in conversation) */}
            <div className="rounded-xl border border-white/25 bg-[#0A4A6B]/65 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-white">
                  <FileText className="h-4 w-4 text-cyan-200 shrink-0" />
                  <span>
                    {state.cvStatus === 'parsing' || cvLoading
                      ? `Reading ${state.cvUploadedName || 'your CV'}...`
                      : state.cvStatus === 'imported'
                        ? `CV imported (${state.cvUploadedName || 'file'})`
                        : 'Skip typing — upload or paste your CV'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCvCardExpanded((v) => !v)}
                  className="flex items-center gap-1 cursor-pointer text-[11px] font-medium text-cyan-100 hover:text-white"
                >
                  <span>{cvCardExpanded ? 'Hide' : 'Replace / paste'}</span>
                  {cvCardExpanded ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {(state.cvStatus === 'parsing' || cvLoading) && (
                <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-white/20 bg-black/20 p-3 text-xs text-white">
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-200 shrink-0" />
                  <span>
                    Extracting Profile essentials and JANZZ search details into draft cards...
                  </span>
                </div>
              )}

              {cvError && (
                <div className="mt-2.5 rounded-lg border border-amber-300/60 bg-amber-950/60 p-2.5 text-xs text-amber-100">
                  {cvError}
                </div>
              )}

              {cvCardExpanded && state.cvStatus !== 'parsing' && !cvLoading && (
                <div className="mt-3 space-y-2.5">
                  <input
                    ref={cvFileInputRef}
                    type="file"
                    accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) onUploadCvFile(f);
                    }}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => cvFileInputRef.current?.click()}
                      className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload CV</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowPasteCv((v) => !v)}
                      className="flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 text-xs font-semibold text-white hover:bg-white/25"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>{showPasteCv ? 'Cancel paste' : 'Paste CV text'}</span>
                    </button>
                  </div>

                  {showPasteCv && (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={pastedCvText}
                        onChange={(e) => setPastedCvText(e.target.value)}
                        placeholder="Paste plain text from your CV or resume here..."
                        className="w-full rounded-lg border border-white/30 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={!pastedCvText.trim()}
                        onClick={() => {
                          onPasteCvText(pastedCvText.trim());
                          setShowPasteCv(false);
                        }}
                        className="min-h-[36px] w-full cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#0C587C] hover:bg-slate-100 disabled:opacity-45"
                      >
                        Parse pasted CV
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onUseSampleCv}
                    className="w-full cursor-pointer text-left text-[11px] font-medium text-cyan-100 underline-offset-2 hover:text-white hover:underline"
                  >
                    Try realistic {MARKET_CONFIG[state.market].name} sample CV ({MARKET_CONFIG[state.market].sampleCvLabel})
                  </button>
                </div>
              )}
            </div>

            {/* Last User Turn & Busy Indicator */}
            {(lastUserTurn || isAgentBusy) && state.mode === 'talk' && (
              <div className="space-y-2">
                {lastUserTurn && (
                  <div className="ml-auto max-w-[88%] rounded-xl bg-black/20 px-3.5 py-2 text-xs text-white/95">
                    <span className="font-semibold text-cyan-200">You: </span>
                    <span>{lastUserTurn.text}</span>
                  </div>
                )}
                {isAgentBusy && (
                  <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2.5 text-xs font-medium text-white">
                    <Loader2 className="h-4 w-4 animate-spin text-cyan-200" />
                    <span>{busyStageLabel || 'AJ is updating your cards...'}</span>
                  </div>
                )}
              </div>
            )}

            {/* API Error Notification */}
            {apiError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 rounded-xl border border-amber-300/60 bg-amber-950/50 p-3 text-xs text-amber-100"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <p className="font-semibold">AJ service notice</p>
                    <p className="mt-0.5 text-amber-100/90">{apiError}</p>
                  </div>
                </div>
                {lastUserTurn && (
                  <button
                    type="button"
                    disabled={isAgentBusy}
                    onClick={() => onSendUserTurn(lastUserTurn.text, 'typed')}
                    className="shrink-0 cursor-pointer rounded-md border border-amber-200/40 bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25 disabled:opacity-50"
                  >
                    Retry
                  </button>
                )}
              </div>
            )}

            {/* Microphone Permission Explainer (ONLY shown when user first presses mic) */}
            {state.showMicExplainer && (
              <div className="rounded-xl border border-white/35 bg-white p-4 text-slate-900 shadow-lg">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFFAFD] text-[#177F9B]">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Allow microphone to speak with AJ?
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Your voice audio is used only for live transcription in your chosen language and is never saved. You can type instead anytime.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          onDismissMicExplainer(false);
                          await beginLiveRecording();
                        }}
                        className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-3.5 text-xs font-semibold text-white hover:bg-[#116880]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>Allow microphone & speak</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDismissMicExplainer(true)}
                        className="min-h-[38px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Use Type instead
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mic Denied / Unavailable Calm Fallback */}
            {(state.micPermission === 'denied' || state.micPermission === 'unavailable') && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/25 bg-black/25 px-3.5 py-2.5 text-xs text-white">
                <div className="flex items-center gap-2">
                  <MicOff className="h-4 w-4 text-cyan-200 shrink-0" />
                  <span>
                    Microphone isn’t enabled — type below or tap Edit manually anytime.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => beginLiveRecording()}
                  className="cursor-pointer font-semibold text-cyan-200 underline"
                >
                  Retry mic
                </button>
              </div>
            )}

            {/* Ontology Disambiguation Chips */}
            {state.ontologyPrompt && (
              <div className="rounded-xl border border-white/30 bg-[#0A4A6B]/85 p-3.5">
                <p className="text-xs font-semibold text-cyan-100">
                  {state.ontologyPrompt.level === 1
                    ? `Which "${state.ontologyPrompt.rawValue}" specialty fits best?`
                    : `Pick a closer match under ${state.ontologyPrompt.selectedParent?.label}:`}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {(state.ontologyPrompt.level === 1
                    ? state.ontologyPrompt.candidates
                    : state.ontologyPrompt.selectedParent?.children || []
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelectOntologyChip(opt)}
                      className="min-h-[38px] cursor-pointer rounded-lg border border-white/35 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-white hover:text-[#0C587C]"
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onKeepRawOntology}
                    className="min-h-[38px] cursor-pointer rounded-lg border border-cyan-200/40 px-3 py-1.5 text-xs font-medium text-cyan-100 hover:bg-white/15"
                  >
                    Keep “{state.ontologyPrompt.rawValue}”
                  </button>
                  <button
                    type="button"
                    onClick={onRejectOntology}
                    className="min-h-[38px] cursor-pointer rounded-lg px-2.5 py-1.5 text-xs text-white/75 underline hover:text-white"
                  >
                    None of these
                  </button>
                </div>
              </div>
            )}

            {/* Two-Directions Split Proposal */}
            {state.splitProposal && (
              <div className="rounded-xl border border-white/30 bg-[#0A4A6B]/85 p-3.5">
                <p className="text-xs font-bold text-white">Two job directions detected</p>
                <p className="mt-1 text-xs text-white/85">
                  Keep <strong>{state.splitProposal.roleA}</strong> here and open a second JANZZ for{' '}
                  <strong>{state.splitProposal.roleB}</strong>?
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onAcceptSplitJanzz}
                    className="min-h-[38px] cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#0C587C]"
                  >
                    Split into 2 JANZZs
                  </button>
                  <button
                    type="button"
                    onClick={onDismissSplitJanzz}
                    className="min-h-[38px] cursor-pointer rounded-lg border border-white/30 px-3 text-xs font-medium text-white"
                  >
                    Keep combined
                  </button>
                </div>
              </div>
            )}

            {/* Derived Social Tag Confirmation Card */}
            {state.socialTagProposal && (
              <div className="rounded-xl border border-white/30 bg-[#0A4A6B]/85 p-3.5">
                <p className="text-xs font-bold text-white">
                  Optional · private tag suggestion: {state.socialTagProposal.tag}
                </p>
                <p className="mt-1 text-xs text-white/85">{state.socialTagProposal.reason}</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onRespondSocialTag(true)}
                    className="min-h-[38px] cursor-pointer rounded-lg bg-white px-3 text-xs font-bold text-[#0C587C]"
                  >
                    Apply tag
                  </button>
                  <button
                    type="button"
                    onClick={() => onRespondSocialTag(false)}
                    className="min-h-[38px] cursor-pointer rounded-lg border border-white/30 px-3 text-xs font-medium text-white"
                  >
                    Prefer not to say
                  </button>
                </div>
              </div>
            )}

            {/* Quick Suggested Reply Chips */}
            {suggestedReplies.length > 0 && state.mode === 'talk' && (
              <div className="flex flex-wrap gap-2">
                {suggestedReplies.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    disabled={isAgentBusy || isRecording}
                    onClick={() => onSendUserTurn(reply, 'typed')}
                    className="min-h-[36px] cursor-pointer rounded-lg border border-white/35 bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-white/25 disabled:opacity-50"
                  >
                    {reply}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Primary Voice / Type Instead / Edit Manually Controls + Persistent Privacy Notice */}
          <div className="space-y-2.5 border-t border-white/15 pt-3">
            {isRecording && (
              <div className="space-y-1.5 rounded-xl border border-white/25 bg-black/20 p-3">
                <div className="flex items-center justify-between text-xs text-white">
                  <span className="font-semibold">Listening to your microphone...</span>
                  <span className="font-mono tabular-nums">{formatDuration(recordSeconds)}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#63F2EB] transition-all duration-75"
                    style={{ width: `${Math.max(8, micLevel)}%` }}
                  />
                </div>
                {liveTranscript && (
                  <p className="text-xs italic text-white/90">“{liveTranscript}”</p>
                )}
              </div>
            )}

            {micNote && (
              <div className="rounded-lg border border-white/20 bg-black/20 px-3 py-2 text-xs text-white/95">
                {micNote}
              </div>
            )}

            {state.mode === 'talk' ? (
              state.inputPanelMode === 'voice' ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleMicPress}
                      disabled={isAgentBusy}
                      aria-pressed={isRecording}
                      className={`flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold shadow-sm transition-all select-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                        isRecording
                          ? 'bg-white text-[#0C587C] ring-4 ring-cyan-200/60'
                          : 'border border-white/25 bg-[#36A8B8] text-white hover:bg-[#41B7C7]'
                      }`}
                    >
                      {isAgentBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>{busyStageLabel || 'Processing...'}</span>
                        </>
                      ) : isRecording ? (
                        <>
                          <Square className="h-4 w-4 fill-rose-600 text-rose-600" />
                          <span>Stop recording & send</span>
                        </>
                      ) : (
                        <>
                          <Mic className="h-4 w-4" />
                          <span>{isSpeaking ? 'Tap to interrupt & speak' : 'Tap to speak'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onChangeInputPanelMode('type')}
                      disabled={isAgentBusy || isRecording}
                      className="flex min-h-[48px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 text-xs font-semibold text-white hover:bg-white/25 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Keyboard className="h-4 w-4" />
                      <span>Type instead</span>
                    </button>

                    <button
                      type="button"
                      onClick={onRecordAsrFailure}
                      disabled={isAgentBusy}
                      className="min-h-[48px] cursor-pointer rounded-xl border border-white/20 bg-white/10 px-3 text-[11px] font-medium text-white/85 hover:bg-white/20 disabled:opacity-50"
                      title="Simulate speech recognition issue"
                    >
                      <MicOff className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <form onSubmit={handleSendText} className="flex items-center gap-2">
                    <input
                      ref={typeInputRef}
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      disabled={isAgentBusy || isRecording}
                      placeholder={copy.typePlaceholder}
                      className="min-h-[44px] flex-1 rounded-xl border border-white/25 bg-white/95 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white disabled:opacity-70"
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim() || isAgentBusy || isRecording}
                      className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl bg-white text-[#0C587C] transition-all hover:bg-slate-100 disabled:opacity-45"
                      aria-label="Send message to AJ"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </form>
                  <div className="flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => onChangeInputPanelMode('voice')}
                      className="inline-flex cursor-pointer items-center gap-1 font-medium text-cyan-100 hover:text-white hover:underline"
                    >
                      <Mic className="h-3.5 w-3.5" />
                      <span>Switch to voice</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onChangeMode('fill_myself');
                        if (mobilePreview || window.innerWidth < 1024) {
                          setMobileCanvasOpen(true);
                        }
                      }}
                      className="cursor-pointer font-medium text-white/80 underline-offset-2 hover:text-white hover:underline"
                    >
                      {copy.editManually}
                    </button>
                  </div>
                </div>
              )
            ) : (
              <button
                type="button"
                onClick={() => onChangeMode('talk')}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/15 text-sm font-semibold text-white transition-all hover:bg-white/25"
              >
                <Mic className="h-4 w-4" />
                <span>Switch back to Talk with AJ</span>
              </button>
            )}

            {/* Mobile / Mobile Preview Slide-up Structured Cards Trigger */}
            <div className={mobilePreview ? 'block' : 'lg:hidden'}>
              <button
                type="button"
                onClick={() => setMobileCanvasOpen(true)}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/30 bg-white px-3.5 text-xs font-semibold text-[#0C587C] shadow-xs"
              >
                <span>
                  Review structured cards ·{' '}
                  {state.activeJourney === 'profile'
                    ? `Profile T${state.activeTier}`
                    : `JANZZ T${state.activeTier}`}
                  {reviewCounts.unconfirmedCount > 0
                    ? ` (${reviewCounts.unconfirmedCount} to review)`
                    : ''}
                </span>
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>

            {/* Persistent Privacy Notice + Subtle Edit Manually Link */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/80">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3 w-3 shrink-0" />
                <span>{copy.privacyNotice}</span>
              </span>
              {state.mode === 'talk' && state.inputPanelMode === 'voice' && (
                <button
                  type="button"
                  onClick={() => {
                    onChangeMode('fill_myself');
                    if (mobilePreview || window.innerWidth < 1024) {
                      setMobileCanvasOpen(true);
                    }
                  }}
                  className="cursor-pointer font-medium text-white/90 underline underline-offset-2 hover:text-white"
                >
                  {copy.editManually}
                </button>
              )}
            </div>
          </div>
        </section>

        {/* DESKTOP STRUCTURED FIELD CANVAS */}
        {!mobilePreview && (
          <section className="hidden lg:col-span-7 lg:flex lg:flex-col lg:justify-between bg-[#F4F8FA]">
            {renderCanvasBody()}

            {/* Bottom dock */}
            <footer className="janzz-dock-bg sticky bottom-0 z-20 border-t border-white/10 px-6 py-2.5">
              <div className="mx-auto flex max-w-md items-center justify-around">
                <button
                  type="button"
                  onClick={() => {
                    if (state.activeTier > 1) {
                      onSwitchJourneyTier(state.activeJourney, (state.activeTier - 1) as TierNumber);
                    } else if (state.activeJourney === 'janzz') {
                      onSwitchJourneyTier('profile', 1);
                    } else {
                      onOpenDashboard();
                    }
                  }}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  aria-label="Previous tier or journey"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <span className="h-6 w-px bg-white/25" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowOverviewDrawer(true)}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  aria-label="Open tier & field overview"
                >
                  <List className="h-4 w-4" />
                </button>
                <span className="h-6 w-px bg-white/25" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => setShowHelpModal(true)}
                  className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
                  aria-label="AJ guide and shortcuts"
                >
                  <Smile className="h-5 w-5" />
                </button>
              </div>
            </footer>
          </section>
        )}

        {/* MOBILE / MOBILE PREVIEW SLIDE-UP BOTTOM-SHEET FIELD CANVAS */}
        {mobileCanvasOpen && (
          <div
            className="fixed inset-0 z-40 flex items-end justify-center bg-slate-900/55 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
            onClick={() => setMobileCanvasOpen(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl bg-[#F4F8FA] shadow-2xl ${
                mobilePreview ? 'max-w-[420px]' : 'max-w-2xl'
              }`}
            >
              <div className="flex flex-col items-center border-b border-slate-200 bg-white px-5 pb-3 pt-2.5">
                <div className="mb-2 h-1.5 w-12 rounded-full bg-slate-300" aria-hidden="true" />
                <div className="flex w-full items-center justify-between">
                  <div>
                    <p className="font-display text-sm font-bold text-[#0C587C]">
                      Structured Cards
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Profile & JANZZ tiers stay synced with AJ
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileCanvasOpen(false)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                    aria-label="Close structured cards sheet"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto janzz-scroll">{renderCanvasBody()}</div>
            </div>
          </div>
        )}
      </div>

      {/* Tier Overview Drawer */}
      {showOverviewDrawer && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-2xl">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Journey & Tier Progress
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Progress uses tier checkmarks per journey. Jump anywhere without losing confirmed items.
            </p>
            <div className="mt-4 space-y-4">
              <div className="rounded-xl border border-slate-200 p-4">
                <TierCheckmarks label="Profile" tiers={state.profile.tierStatus} />
                <div className="mt-3 flex gap-2">
                  {([1, 2, 3] as TierNumber[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        onSwitchJourneyTier('profile', t);
                        setShowOverviewDrawer(false);
                      }}
                      className="min-h-[36px] flex-1 cursor-pointer rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Profile T{t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4">
                <TierCheckmarks label={`JANZZ #${activeJanzz.index}`} tiers={activeJanzz.tierStatus} />
                <div className="mt-3 flex gap-2">
                  {([1, 2, 3] as TierNumber[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => {
                        onSwitchJourneyTier('janzz', t);
                        setShowOverviewDrawer(false);
                      }}
                      className="min-h-[36px] flex-1 cursor-pointer rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      JANZZ T{t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowOverviewDrawer(false);
                  onOpenDashboard();
                }}
                className="min-h-[42px] cursor-pointer rounded-lg border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Open Dashboard
              </button>
              <button
                type="button"
                onClick={() => setShowOverviewDrawer(false)}
                className="min-h-[42px] cursor-pointer rounded-lg bg-[#177F9B] px-5 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center gap-2 text-[#0C587C]">
              <HelpCircle className="h-5 w-5" />
              <h2 className="font-display text-lg font-bold">How AJ Onboarding Works</h2>
            </div>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>• Tap <strong>Tap to speak</strong> to talk, then tap again to stop and send to AJ.</li>
              <li>• Switch between voice and <strong>Type instead</strong> anytime, or upload/paste your CV.</li>
              <li>• Imported CV cards are marked <strong>From CV</strong> and <strong>Check this</strong> until you confirm them.</li>
              <li>• Click any field card to open the <strong>Bottom Sheet</strong> and edit manually.</li>
            </ul>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="min-h-[42px] cursor-pointer rounded-lg bg-[#177F9B] px-5 text-xs font-semibold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
