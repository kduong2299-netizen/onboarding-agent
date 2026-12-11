import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  FileText,
  Loader2,
  Menu,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { FIELD_REGISTRY, MARKET_CONFIG } from '../data/fieldRegistry';
import {
  CvExtractionResponse,
  FieldKey,
  MarketCode,
  OnboardingSessionState,
} from '../types/onboarding';

interface CvImportViewProps {
  state: OnboardingSessionState;
  loading: boolean;
  error: string | null;
  lastResult: CvExtractionResponse | null;
  lastFileName: string | null;
  onOpenNavMenu: () => void;
  onResetToNew: () => void;
  onBack: () => void;
  onParseCvPayload: (payload: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    textContent?: string;
  }) => void;
  onApplyToWorkspace: (result: CvExtractionResponse, fileName: string) => void;
  onClearResult: () => void;
}

export const CvImportView: React.FC<CvImportViewProps> = ({
  state,
  loading,
  error,
  lastResult,
  lastFileName,
  onOpenNavMenu,
  onResetToNew,
  onBack,
  onParseCvPayload,
  onApplyToWorkspace,
  onClearResult,
}) => {
  const [pastedText, setPastedText] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFilePick = (file: File) => {
    const reader = new FileReader();
    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      reader.onload = () => {
        onParseCvPayload({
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
        onParseCvPayload({
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const profileItems = (lastResult?.extracted || []).filter((item) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === (item.key as FieldKey));
    return reg?.journey === 'profile' && !reg.sensitivePrivate;
  });

  const janzzItems = (lastResult?.extracted || []).filter((item) => {
    const reg = FIELD_REGISTRY.find((r) => r.key === (item.key as FieldKey));
    return reg?.journey === 'janzz' && !reg.sensitivePrivate;
  });

  return (
    <div className="min-h-screen bg-[#F4F8FA]">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-8">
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
              onClick={onBack}
              className="flex min-h-[40px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100"
              aria-label="Back to Talk with AJ"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0 truncate">
              <span className="font-display text-base font-bold text-[#0C587C]">JANZZ</span>
              <span className="ml-2 text-xs text-slate-500">CV Import Tool (Standalone)</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onResetToNew}
            className="flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#177F9B]" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-8">
        <section className="janzz-stage-gradient rounded-2xl p-6 text-white shadow-sm">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <FileText className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-xs font-medium text-cyan-100">Standalone Feature</p>
              <h1 className="mt-1 font-display text-2xl font-bold text-white text-balance">
                CV Import & Structured Extraction
              </h1>
              <p className="mt-1 text-sm text-white/90">
                Upload a PDF, image, or text CV — or test with a sample CV — to extract Profile and JANZZ fields separately from the voice onboarding flow.
              </p>
            </div>
          </div>
        </section>

        {/* Upload & Paste Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Upload file or paste CV text
              </h2>
              <p className="text-xs text-slate-500">
                Supports PDF, PNG/JPG screenshots, TXT, or Markdown resumes.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFilePick(file);
              }}
            />
            <button
              type="button"
              disabled={loading}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#177F9B] px-4 text-xs font-semibold text-white hover:bg-[#116880] disabled:opacity-50"
            >
              <Upload className="h-4 w-4" />
              <span>Upload CV file</span>
            </button>
          </div>

          <div className="space-y-2.5">
            <textarea
              rows={5}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              disabled={loading}
              placeholder="Or paste plain resume text here..."
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#177F9B] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Try sample:</span>
                {(['CH', 'ID', 'VN'] as MarketCode[]).map((m) => {
                  const cfg = MARKET_CONFIG[m];
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={loading}
                      onClick={() => {
                        setPastedText(cfg.sampleCvText);
                        onParseCvPayload({
                          fileName: `${m}_Sample_CV.txt`,
                          mimeType: 'text/plain',
                          textContent: cfg.sampleCvText,
                        });
                      }}
                      className="min-h-[34px] cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                    >
                      {cfg.name} Sample
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!pastedText.trim() || loading}
                onClick={() =>
                  onParseCvPayload({
                    fileName: 'Pasted_CV.txt',
                    mimeType: 'text/plain',
                    textContent: pastedText.trim(),
                  })
                }
                className="flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl border border-[#177F9B] bg-white px-4 text-xs font-semibold text-[#0C587C] hover:bg-[#EFFAFD] disabled:opacity-45"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Parsing CV...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Extract fields from text</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Extracted Preview Result */}
        {lastResult && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Extracted from {lastFileName || 'CV'}</span>
                </div>
                <p className="mt-1 text-sm text-slate-700">{lastResult.summary}</p>
              </div>
              <button
                type="button"
                onClick={onClearResult}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:underline"
              >
                Clear output
              </button>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  Profile Fields ({profileItems.length})
                </h3>
                {profileItems.length === 0 ? (
                  <p className="text-xs text-slate-500">No Profile fields detected.</p>
                ) : (
                  profileItems.map((item) => {
                    const label =
                      FIELD_REGISTRY.find((r) => r.key === item.key)?.label || item.key;
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-slate-200 bg-[#F8FBFC] p-3"
                      >
                        <p className="text-xs font-semibold text-slate-500">{label}</p>
                        <p className="mt-0.5 text-sm font-medium text-slate-900">{item.value}</p>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-sm font-bold text-slate-900">
                  JANZZ #{state.janzzs.length > 0 ? 1 : 1} Fields ({janzzItems.length})
                </h3>
                {janzzItems.length === 0 ? (
                  <p className="text-xs text-slate-500">No JANZZ role fields detected.</p>
                ) : (
                  janzzItems.map((item) => {
                    const label =
                      FIELD_REGISTRY.find((r) => r.key === item.key)?.label || item.key;
                    return (
                      <div
                        key={item.key}
                        className="rounded-xl border border-slate-200 bg-[#F8FBFC] p-3"
                      >
                        <p className="text-xs font-semibold text-slate-500">{label}</p>
                        <p className="mt-0.5 text-sm font-medium text-slate-900">{item.value}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onBack}
                className="min-h-[44px] cursor-pointer rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Back to workspace
              </button>
              <button
                type="button"
                onClick={() => onApplyToWorkspace(lastResult, lastFileName || 'Uploaded_CV')}
                className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#177F9B] px-5 text-xs font-semibold text-white hover:bg-[#116880]"
              >
                <span>Apply extracted fields to Profile & JANZZ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
