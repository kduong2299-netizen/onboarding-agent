import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  Globe,
  LayoutGrid,
  Mic,
  MicOff,
  ShieldCheck,
  Upload,
  Volume2,
} from 'lucide-react';
import { MARKET_CONFIG, UI_COPY } from '../data/fieldRegistry';
import {
  AppLanguage,
  InteractionMode,
  MarketCode,
  OnboardingSessionState,
} from '../types/onboarding';
import { buildResumeGreeting } from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';

interface LobbyScreenProps {
  market: MarketCode;
  language: AppLanguage;
  mode: InteractionMode;
  micPermission: 'unknown' | 'granted' | 'denied' | 'unavailable';
  savedSession: OnboardingSessionState | null;
  cvLoading: boolean;
  cvError: string | null;
  onSelectMarket: (m: MarketCode) => void;
  onSelectLanguage: (l: AppLanguage) => void;
  onSelectMode: (mode: InteractionMode) => void;
  onMicStatusChange: (status: 'unknown' | 'granted' | 'denied' | 'unavailable') => void;
  onStartFresh: () => void;
  onUploadCvFile: (file: File) => void;
  onUseSampleCv: () => void;
  onResumeSaved: (simulateEightHours: boolean) => void;
  onDiscardSaved: () => void;
}

export const LobbyScreen: React.FC<LobbyScreenProps> = ({
  market,
  language,
  mode,
  micPermission,
  savedSession,
  cvLoading,
  cvError,
  onSelectMarket,
  onSelectLanguage,
  onSelectMode,
  onMicStatusChange,
  onStartFresh,
  onUploadCvFile,
  onUseSampleCv,
  onResumeSaved,
  onDiscardSaved,
}) => {
  const copy = UI_COPY[language] || UI_COPY.en;
  const marketCfg = MARKET_CONFIG[market];
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [micLevel, setMicLevel] = useState(0);
  const [checkingMic, setCheckingMic] = useState(false);
  const [simulate8h, setSimulate8h] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const runMicCheck = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onMicStatusChange('unavailable');
      return;
    }
    setCheckingMic(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      onMicStatusChange('granted');

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      setTimeout(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        stream.getTracks().forEach((t) => t.stop());
        ctx.close().catch(() => {});
        setMicLevel(0);
        setCheckingMic(false);
      }, 3500);
    } catch {
      // FR-03: If mic access is denied, stay calm and usable with text bar or Fill manually
      setCheckingMic(false);
      onMicStatusChange('denied');
    }
  };

  const resumeInfo = savedSession ? buildResumeGreeting(savedSession) : null;

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      {/* Clean 3-zone Top Bar Contract */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-8">
          <span className="font-display text-lg font-bold tracking-tight text-[#0C587C] whitespace-nowrap shrink-0">
            JANZZ
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <span className="text-slate-900 whitespace-nowrap shrink-0">Lobby</span>
            <span className="text-slate-400 whitespace-nowrap shrink-0">Profile Tier 1</span>
            <span className="text-slate-400 whitespace-nowrap shrink-0">JANZZ Tier 1</span>
            <span className="text-slate-400 whitespace-nowrap shrink-0">Job Matches</span>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartFresh}
              className="min-h-[40px] cursor-pointer rounded-lg bg-[#177F9B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#116880] whitespace-nowrap shrink-0"
            >
              {copy.startJourney}
            </button>
          </div>
        </div>
      </header>

      {/* Main 1440px-balanced 2-column Lobby */}
      <main className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-8 px-4 py-8 sm:px-8 lg:grid-cols-12 lg:py-12">
        {/* Left Stage Column: AJ Welcome & Privacy Promise */}
        <section className="janzz-stage-gradient flex flex-col justify-between rounded-2xl p-8 text-white shadow-sm lg:col-span-5">
          <div>
            <p className="text-xs font-medium tracking-wide text-white/80">
              Guided Career Onboarding · {marketCfg.name}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold leading-tight text-white text-balance sm:text-4xl">
              {copy.lobbyTitle}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-white/90">{copy.lobbySubtitle}</p>
          </div>

          <div className="my-8 flex justify-center">
            <AjMascot variant="hero" mood="happy" heroTheme="key_details" />
          </div>

          <div className="space-y-3 rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-cyan-200" />
              <div className="text-sm text-white/90">
                <p className="font-semibold text-white">Private & calm by design</p>
                <p className="mt-0.5 text-xs leading-relaxed text-white/80">{copy.privacyNotice}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/15 pt-2.5 text-xs text-white/80">
              <span>2 journeys: Profile + JANZZ</span>
              <span aria-hidden="true">·</span>
              <span>3 progressive tiers</span>
              <span aria-hidden="true">·</span>
              <span>Pause & resume anytime</span>
            </div>
          </div>
        </section>

        {/* Right Setup Column */}
        <section className="flex flex-col justify-between gap-6 lg:col-span-7">
          {/* Resume Saved Session Card (FR-51, FR-52, FR-53) */}
          {savedSession && resumeInfo && (
            <div className="rounded-2xl border border-[#177F9B]/30 bg-white p-6 shadow-sm">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-[#177F9B]">
                    <Clock className="h-4 w-4" />
                    <span>Saved session available</span>
                    <span aria-hidden="true">·</span>
                    <span>{MARKET_CONFIG[savedSession.market].name}</span>
                  </div>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                    {resumeInfo.headline}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">{resumeInfo.subline}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={onDiscardSaved}
                    className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Start new
                  </button>
                  <button
                    type="button"
                    onClick={() => onResumeSaved(simulate8h)}
                    className="min-h-[40px] cursor-pointer rounded-lg bg-[#177F9B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#116880]"
                  >
                    {resumeInfo.ctaLabel}
                  </button>
                </div>
              </div>

              <label className="mt-3 flex cursor-pointer items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={simulate8h}
                  onChange={(e) => setSimulate8h(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#177F9B]"
                />
                <span>Simulate 8+ hours elapsed on resume (re-surfaces parked questions once)</span>
              </label>
            </div>
          )}

          {/* Setup Controls Card */}
          <div className="flex-1 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            {/* 1. Market & Language */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Globe className="h-4 w-4 text-[#177F9B]" />
                  <span>Market</span>
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Configures field tiers (e.g. oral language in Tier 1 for CH)
                </p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {(['CH', 'ID', 'VN'] as MarketCode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onSelectMarket(m)}
                      className={`min-h-[44px] cursor-pointer rounded-lg border px-3 py-2 text-left transition-colors ${
                        market === m
                          ? 'border-[#177F9B] bg-[#177F9B]/8 text-[#0C587C]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="font-display text-sm font-bold">{m}</div>
                      <div className="truncate text-[11px] text-slate-500">
                        {MARKET_CONFIG[m].name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Volume2 className="h-4 w-4 text-[#177F9B]" />
                  <span>Conversation language</span>
                </label>
                <p className="mt-0.5 text-xs text-slate-500">
                  Localized prompts & live captions
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {marketCfg.languages.map((lang) => (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => onSelectLanguage(lang.code)}
                      className={`min-h-[44px] cursor-pointer rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                        language === lang.code
                          ? 'border-[#177F9B] bg-[#177F9B] text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* 2. Mic Check & Mode Choice */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">Microphone check</span>
                  {micPermission === 'granted' && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Ready
                    </span>
                  )}
                  {(micPermission === 'denied' || micPermission === 'unavailable') && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                      <MicOff className="h-3.5 w-3.5" /> Switched to Type
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  If mic access isn’t available, AJ calmly defaults to Type.
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={runMicCheck}
                    disabled={checkingMic}
                    className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <Mic className="h-4 w-4 text-[#177F9B]" />
                    <span>{checkingMic ? 'Listening...' : 'Test microphone'}</span>
                  </button>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#4ABAB9] transition-all duration-75"
                      style={{ width: `${micLevel}%` }}
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="text-sm font-semibold text-slate-900">Preferred mode</span>
                <p className="mt-0.5 text-xs text-slate-500">
                  Switch anytime between talking with AJ or filling cards manually.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'talk', label: 'Talk with AJ', Icon: Mic },
                      { id: 'fill_myself', label: 'Fill manually', Icon: LayoutGrid },
                    ] as const
                  ).map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectMode(id)}
                      className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-all active:scale-[0.98] whitespace-nowrap shrink-0 ${
                        mode === id
                          ? 'border-[#177F9B] bg-[#177F9B] text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <hr className="border-slate-100" />

            {/* 3. Optional CV Upload (FR-02) */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-semibold text-slate-900">
                    Optional CV upload (pre-fills & verifies)
                  </span>
                  <p className="mt-0.5 text-xs text-slate-500">
                    AJ extracts your background before starting and verifies every field with you.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onUseSampleCv}
                  disabled={cvLoading}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#177F9B]/35 bg-[#177F9B]/5 px-3 py-1.5 text-xs font-semibold text-[#0C587C] transition-all hover:bg-[#177F9B]/10 active:scale-[0.98] disabled:opacity-60"
                >
                  {cvLoading ? 'Reading CV...' : `Try ${marketCfg.sampleCvLabel}`}
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onUploadCvFile(file);
                }}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={cvLoading}
                className="mt-3 flex min-h-[56px] w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-[#36A8B8] bg-[#F4F8FA] px-4 py-3 text-sm font-medium text-[#0C587C] transition-all hover:bg-[#EAF3F6] active:scale-[0.99] disabled:opacity-60"
              >
                {cvLoading ? (
                  <>
                    <FileText className="h-4 w-4 animate-pulse" />
                    <span>AJ is reading your CV...</span>
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    <span>Upload PDF, image, or text CV</span>
                  </>
                )}
              </button>

              {cvError && (
                <p className="mt-2 text-xs font-medium text-amber-700" role="alert">
                  {cvError}
                </p>
              )}
            </div>

            {/* Bottom Primary CTA */}
            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-500">
                Mode: <strong className="text-slate-800">{mode === 'fill_myself' ? 'Fill manually' : 'Talk with AJ'}</strong>
              </p>
              <button
                type="button"
                onClick={onStartFresh}
                className="min-h-[48px] cursor-pointer rounded-lg bg-[#177F9B] px-7 py-3 font-display text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#116880]"
              >
                {copy.startJourney}
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
