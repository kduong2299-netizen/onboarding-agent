import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  Crop,
  Image as ImageIcon,
  Loader2,
  Menu,
  Pencil,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { FIELD_REGISTRY } from '../data/fieldRegistry';
import {
  CoverPhotoConfig,
  FieldKey,
  JanzzRecord,
  OnboardingSessionState,
} from '../types/onboarding';
import {
  generateJanzzTitle,
  getActiveJanzz,
  getConfirmedAboutMeSources,
} from '../utils/onboardingEngine';
import { AjMascot } from './AjMascot';

const COVER_PRESETS: Array<{
  id: string;
  label: string;
  gradient: string;
  subtitle: string;
}> = [
  {
    id: 'healthcare_teal',
    label: 'Clinical & Care Horizon',
    gradient: 'linear-gradient(135deg, #0C567B 0%, #177F9B 55%, #43B6B5 100%)',
    subtitle: 'Healthcare & Patient Care',
  },
  {
    id: 'logistics_slate',
    label: 'Precision Logistics Grid',
    gradient: 'linear-gradient(135deg, #0F2430 0%, #195E7A 60%, #36A8B8 100%)',
    subtitle: 'Operations & Transport',
  },
  {
    id: 'tech_ocean',
    label: 'Digital Engineering Depth',
    gradient: 'linear-gradient(135deg, #093E5C 0%, #126A88 50%, #65C8B9 100%)',
    subtitle: 'Software & Architecture',
  },
];

interface JanzzFinishViewProps {
  state: OnboardingSessionState;
  isGenerating: boolean;
  error: string | null;
  onGenerateAboutMe: (instruction?: string) => void;
  onUpdateAboutMeText: (text: string) => void;
  onAcceptAboutMe: (accepted: boolean) => void;
  onUpdateCoverPhoto: (cover: CoverPhotoConfig) => void;
  onEditField: (journey: 'profile' | 'janzz', key: FieldKey) => void;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onBackToWorkspace: () => void;
  onContinueToReview: () => void;
  onSkipToMatches: () => void;
}

export const JanzzFinishView: React.FC<JanzzFinishViewProps> = ({
  state,
  isGenerating,
  error,
  onGenerateAboutMe,
  onUpdateAboutMeText,
  onAcceptAboutMe,
  onUpdateCoverPhoto,
  onEditField,
  onOpenNavMenu,
  onResetToNew,
  onBackToWorkspace,
  onContinueToReview,
  onSkipToMatches,
}) => {
  const janzz: JanzzRecord = getActiveJanzz(state);
  const { confirmedFields, excludedDraftCount } = getConfirmedAboutMeSources(state, janzz);
  const [isEditingInline, setIsEditingInline] = useState(false);
  const [instructionInput, setInstructionInput] = useState('');
  const [explicitChecked, setExplicitChecked] = useState(Boolean(janzz.aboutMe?.accepted));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const aboutDraft = janzz.aboutMe;
  const cover = janzz.coverPhoto || {
    zoom: 1,
    offsetX: 50,
    offsetY: 50,
    skipped: false,
  };

  const usedKeys =
    aboutDraft?.sourceKeys && aboutDraft.sourceKeys.length > 0
      ? aboutDraft.sourceKeys
      : confirmedFields.slice(0, 6).map((f) => f.key);

  const handleCoverUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateCoverPhoto({
        dataUrl: String(reader.result || ''),
        label: file.name,
        zoom: 1.05,
        offsetX: 50,
        offsetY: 50,
        skipped: false,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleInstructionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!instructionInput.trim() || isGenerating) return;
    setExplicitChecked(false);
    onAcceptAboutMe(false);
    onGenerateAboutMe(instructionInput.trim());
    setInstructionInput('');
  };

  const canContinue = Boolean(aboutDraft?.text?.trim() && aboutDraft?.accepted);

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onOpenNavMenu}
              className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Back to JANZZ form"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 truncate">
              <span className="font-display text-base font-bold text-[#0C587C]">JANZZ</span>
              <span className="ml-2 text-xs text-slate-500">
                About + Cover · {generateJanzzTitle(janzz)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onResetToNew}
              className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              aria-label="Reset to new session"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
              <span className="hidden sm:inline">Reset</span>
            </button>
            <button
              type="button"
              onClick={onSkipToMatches}
              className="min-h-[40px] cursor-pointer rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              Skip to matches
            </button>
            <button
              type="button"
              onClick={onContinueToReview}
              disabled={!canContinue}
              className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <span>Review & publish</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-8">
        {/* AJ Finish Intro Banner */}
        <section className="janzz-stage-gradient rounded-2xl p-6 text-white shadow-sm">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <AjMascot variant="avatar" mood={isGenerating ? 'thinking' : 'happy'} />
            <div className="flex-1">
              <p className="text-xs font-medium text-cyan-100">
                JANZZ Finish · About me & Cover
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-white">
                Craft your About me & optional cover photo
              </h1>
              <p className="mt-1 text-sm text-white/90">
                AJ writes your About me strictly from confirmed Profile and JANZZ facts — nothing unconfirmed or private is ever included.
              </p>
            </div>
          </div>
        </section>

        {excludedDraftCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                {excludedDraftCount} unconfirmed draft field(s) were excluded so your summary stays 100% accurate.
              </span>
            </div>
            <button
              type="button"
              onClick={onBackToWorkspace}
              className="cursor-pointer font-semibold underline"
            >
              Review drafts
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: About me generation, source chips & instruction editing */}
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  About me summary
                </h2>
                <p className="text-xs text-slate-500">
                  Grounded only in confirmed fields · Explicit acceptance required
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingInline((v) => !v)}
                  className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>{isEditingInline ? 'Done editing' : 'Edit'}</span>
                </button>
                <button
                  type="button"
                  disabled={isGenerating || confirmedFields.length === 0}
                  onClick={() => {
                    setExplicitChecked(false);
                    onAcceptAboutMe(false);
                    onGenerateAboutMe();
                  }}
                  className="flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#177F9B]/35 bg-[#177F9B]/8 px-3 text-xs font-semibold text-[#0C587C] hover:bg-[#177F9B]/15 disabled:opacity-50"
                >
                  {isGenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  <span>{aboutDraft?.text ? 'Regenerate' : 'Generate About me'}</span>
                </button>
              </div>
            </div>

            {/* Confirmed-only Source Chips */}
            <div>
              <p className="text-xs font-semibold text-slate-600">
                Confirmed sources used ({usedKeys.length})
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {confirmedFields.length === 0 ? (
                  <span className="text-xs text-slate-500">
                    No confirmed fields yet — confirm your core essentials first.
                  </span>
                ) : (
                  confirmedFields.map((src) => {
                    const isUsed = usedKeys.includes(src.key);
                    return (
                      <button
                        key={src.key}
                        type="button"
                        onClick={() => onEditField(src.journey, src.key)}
                        className={`inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors ${
                          isUsed
                            ? 'border-[#36A8B8]/40 bg-[#EFFAFD] font-medium text-[#0C587C]'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                        title="Click to inspect or edit this confirmed field"
                      >
                        <CheckCircle2 className="h-3 w-3 shrink-0 text-emerald-600" />
                        <span>{FIELD_REGISTRY.find((r) => r.key === src.key)?.label || src.label}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
              >
                {error}
              </div>
            )}

            {/* Editable Textarea / Preview */}
            {isEditingInline ? (
              <textarea
                rows={5}
                value={aboutDraft?.text || ''}
                onChange={(e) => {
                  setExplicitChecked(false);
                  onAcceptAboutMe(false);
                  onUpdateAboutMeText(e.target.value);
                }}
                placeholder="Write or refine your About me summary..."
                className="w-full rounded-xl border border-[#177F9B] bg-white p-4 text-sm leading-relaxed text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#36A8B8]"
              />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-[#F8FBFC] p-4">
                {isGenerating ? (
                  <div className="flex items-center gap-2 py-4 text-sm text-slate-600">
                    <Loader2 className="h-4 w-4 animate-spin text-[#177F9B]" />
                    <span>AJ is drafting your About me from confirmed details...</span>
                  </div>
                ) : aboutDraft?.text ? (
                  <p className="text-sm leading-relaxed text-slate-800">{aboutDraft.text}</p>
                ) : (
                  <div className="py-3 text-center">
                    <p className="text-sm text-slate-600">
                      Generate a tailored summary from your confirmed Profile and JANZZ fields.
                    </p>
                    <button
                      type="button"
                      onClick={() => onGenerateAboutMe()}
                      disabled={confirmedFields.length === 0}
                      className="mt-3 min-h-[42px] cursor-pointer rounded-lg bg-[#177F9B] px-5 text-xs font-semibold text-white hover:bg-[#116880] disabled:opacity-45"
                    >
                      Generate About me now
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Instruction-Based Editing */}
            <div className="space-y-2.5 border-t border-slate-100 pt-4">
              <p className="text-xs font-semibold text-slate-700">
                Instruction-based editing with AJ
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Make it shorter (2 sentences)',
                  'Emphasize certifications & permits',
                  'Warm & confident tone',
                  'Highlight availability & location',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={isGenerating || !aboutDraft?.text}
                    onClick={() => {
                      setExplicitChecked(false);
                      onAcceptAboutMe(false);
                      onGenerateAboutMe(preset);
                    }}
                    className="min-h-[34px] cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:border-[#36A8B8] hover:text-[#0C587C] disabled:opacity-45"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <form onSubmit={handleInstructionSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={instructionInput}
                  onChange={(e) => setInstructionInput(e.target.value)}
                  disabled={isGenerating || !aboutDraft?.text}
                  placeholder="Tell AJ how to adjust it (e.g. mention night-shift readiness)..."
                  className="min-h-[42px] flex-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none disabled:bg-slate-50"
                />
                <button
                  type="submit"
                  disabled={!instructionInput.trim() || isGenerating || !aboutDraft?.text}
                  className="flex min-h-[42px] min-w-[42px] cursor-pointer items-center justify-center rounded-lg bg-[#177F9B] text-white hover:bg-[#116880] disabled:opacity-45"
                  aria-label="Apply edit instruction"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>

            {/* Explicit Acceptance Required Before Saving */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={explicitChecked}
                  disabled={!aboutDraft?.text}
                  onChange={(e) => {
                    const nextVal = e.target.checked;
                    setExplicitChecked(nextVal);
                    if (!nextVal) onAcceptAboutMe(false);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#177F9B]"
                />
                <span>
                  I reviewed this About me text and confirm it accurately reflects my confirmed details.
                </span>
              </label>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                  {aboutDraft?.accepted ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" /> About me accepted & saved
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <ShieldCheck className="h-4 w-4" /> Waiting for explicit acceptance
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  disabled={!explicitChecked || !aboutDraft?.text?.trim()}
                  onClick={() => onAcceptAboutMe(true)}
                  className="flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>Accept & save About me</span>
                </button>
              </div>
            </div>
          </section>

          {/* RIGHT: Optional Cover Photo Upload with Crop & Preview */}
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Cover photo (optional)
                </h2>
                <p className="text-xs text-slate-500">
                  Upload & crop a 16:9 banner, pick a theme, or skip cleanly.
                </p>
              </div>
              {!cover.skipped && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCoverPhoto({
                      zoom: 1,
                      offsetX: 50,
                      offsetY: 50,
                      skipped: true,
                    })
                  }
                  className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800 hover:underline"
                >
                  Skip cover photo
                </button>
              )}
            </div>

            {cover.skipped ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
                <ImageIcon className="mx-auto h-7 w-7 text-slate-400" />
                <p className="mt-2 text-sm font-medium text-slate-800">
                  Cover photo skipped
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Your JANZZ works completely fine without a cover photo.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateCoverPhoto({
                      zoom: 1,
                      offsetX: 50,
                      offsetY: 50,
                      skipped: false,
                    })
                  }
                  className="mt-3 min-h-[38px] cursor-pointer rounded-lg border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Add a cover photo instead
                </button>
              </div>
            ) : (
              <>
                {/* Live 16:9 Crop Preview */}
                <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                  {cover.dataUrl ? (
                    <img
                      src={cover.dataUrl}
                      alt="Cover preview"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-150"
                      style={{
                        objectPosition: `${cover.offsetX}% ${cover.offsetY}%`,
                        transform: `scale(${cover.zoom})`,
                      }}
                    />
                  ) : cover.presetId ? (
                    (() => {
                      const preset =
                        COVER_PRESETS.find((p) => p.id === cover.presetId) ||
                        COVER_PRESETS[0];
                      return (
                        <div
                          className="flex h-full w-full flex-col justify-end p-4 text-white"
                          style={{
                            background: preset.gradient,
                            transform: `scale(${cover.zoom})`,
                          }}
                        >
                          <p className="text-xs font-medium text-white/80">
                            {preset.subtitle}
                          </p>
                          <p className="font-display text-base font-bold text-white">
                            {generateJanzzTitle(janzz)}
                          </p>
                        </div>
                      );
                    })()
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-slate-500">
                      <ImageIcon className="h-8 w-8 text-slate-400" />
                      <p className="mt-2 text-xs font-medium">
                        Upload a photo or select a banner below
                      </p>
                    </div>
                  )}

                  {(cover.dataUrl || cover.presetId) && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCoverPhoto({
                          zoom: 1,
                          offsetX: 50,
                          offsetY: 50,
                          skipped: false,
                        })
                      }
                      className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-900/65 text-white hover:bg-slate-900"
                      aria-label="Clear cover photo"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Upload & Presets */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleCoverUpload(file);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#36A8B8] bg-[#F4F8FA] px-4 text-xs font-semibold text-[#0C587C] hover:bg-[#EAF3F6]"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload cover image</span>
                </button>

                <div>
                  <p className="text-xs font-medium text-slate-600">Or pick a quick theme:</p>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {COVER_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onUpdateCoverPhoto({
                            presetId: p.id,
                            label: p.label,
                            zoom: 1,
                            offsetX: 50,
                            offsetY: 50,
                            skipped: false,
                          })
                        }
                        className={`cursor-pointer overflow-hidden rounded-lg border text-left transition-all ${
                          cover.presetId === p.id
                            ? 'border-[#177F9B] ring-2 ring-[#36A8B8]/40'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="h-8 w-full" style={{ background: p.gradient }} />
                        <div className="p-1.5 text-[11px] font-medium text-slate-700 truncate">
                          {p.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Crop Controls */}
                {(cover.dataUrl || cover.presetId) && (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <Crop className="h-3.5 w-3.5 text-[#177F9B]" />
                      <span>Crop & framing</span>
                    </div>
                    <label className="block text-xs text-slate-600">
                      <div className="flex justify-between">
                        <span>Zoom</span>
                        <span className="font-mono tabular-nums">{cover.zoom.toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={2}
                        step={0.05}
                        value={cover.zoom}
                        onChange={(e) =>
                          onUpdateCoverPhoto({
                            ...cover,
                            zoom: Number(e.target.value),
                            skipped: false,
                          })
                        }
                        className="mt-1 w-full accent-[#177F9B]"
                      />
                    </label>
                    {cover.dataUrl && (
                      <div className="grid grid-cols-2 gap-3">
                        <label className="block text-xs text-slate-600">
                          <span>Pan X ({cover.offsetX}%)</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={cover.offsetX}
                            onChange={(e) =>
                              onUpdateCoverPhoto({
                                ...cover,
                                offsetX: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-[#177F9B]"
                          />
                        </label>
                        <label className="block text-xs text-slate-600">
                          <span>Pan Y ({cover.offsetY}%)</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={cover.offsetY}
                            onChange={(e) =>
                              onUpdateCoverPhoto({
                                ...cover,
                                offsetY: Number(e.target.value),
                              })
                            }
                            className="mt-1 w-full accent-[#177F9B]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            <div className="border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={!canContinue}
                onClick={onContinueToReview}
                className="flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#177F9B] px-5 text-sm font-semibold text-white hover:bg-[#116880] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span>Continue to Review & Publish</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {!canContinue && (
                <p className="mt-2 text-center text-xs text-slate-500">
                  Accept & save your About me first to unlock publishing.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
